// The docs, editor and consumers read this same versioned catalog.
// Discover public selectors in the files that ship, including :is() and :where().
const fs = require('node:fs')
const { transform } = require('lightningcss')
const { recipeFiles } = require('../showcase/recipes.js')
const { version, exports: paths } = require('../package.json')
const { presets } = require('../theme.js')

const aliases = {
  'pr-error': 'field',
  'pr-data-scroll': 'data',
  'pr-hotspot': 'scene',
  'pr-pagination': 'data',
  'pr-ruler': 'toolbar',
  'pr-window-body': 'window',
  'pr-window-title': 'window',
  'pr-dialog-actions': 'dialog',
  'pr-dialog-header': 'dialog',
  'pr-spotlight-title': 'spotlight',
  'pr-display': 'banner',
  'pr-heading': 'section-title',
  'pr-label': 'input',
  'pr-stage-title': 'stage',
  'pr-screen': 'stage',
  'pr-grille': 'console',
  'pr-led': 'readout',
  'pr-center': 'composition',
  'pr-anchor': 'composition',
  'pr-marker': 'object',
  'pr-connection': 'object',
  'pr-plane': 'depth-scene',
}
const owners = {
  'pr-orb': 'activities.css',
  'pr-stamp': 'activities.css',
  'pr-guide': 'stage.css',
  'pr-marker': 'activities.css',
  'pr-connection': 'activities.css',
  'pr-center': 'composition.css',
  'pr-anchor': 'composition.css',
}
function selectors(file, utilities) {
  const classes = new Set()
  const visit = (part) => {
    if (part.type === 'class' && part.name.startsWith('pr-')) classes.add(part.name)
    if (part.type === 'class' && !part.name.startsWith('pr-')) utilities?.add(part.name)
    if (part.selectors) for (const selector of part.selectors) selector.forEach(visit)
  }
  transform({
    filename: file,
    code: fs.readFileSync(file),
    visitor: {
      Selector(selector) {
        selector.forEach(visit)
      },
    },
  })
  return classes
}
module.exports = function editorData(library) {
  const styles = Object.keys(paths)
    .filter((p) => p.endsWith('.css'))
    .map((p) => p.slice(2))
    .sort()
  const classes = {}
  const guides = {}
  const overrides = {}
  const tokens = [
    ...new Set(
      [...fs.readFileSync('src/tokens.css', 'utf8').matchAll(/(--pr-[\w-]+)\s*:/g)].map((m) => m[1])
    ),
  ].sort()
  const utilities = new Set()
  const tones = new Set(['info']) // The default has no selector of its own.
  const sources = new Map()
  for (const name of [
    'playroom.css',
    ...styles.filter(
      (s) => s !== 'native.css' && s !== 'playroom.css' && paths['./' + s].startsWith('./dist/')
    ),
  ]) {
    sources.set(name, selectors(paths['./' + name], name === 'playroom.css' ? utilities : null))
    const source = fs.readFileSync(paths['./' + name], 'utf8')
    for (const [, tone] of source.matchAll(/data-tone=["']?([\w-]+)/g)) tones.add(tone)
    for (const [, property] of source.matchAll(/var\((--pr-[\w-]+)\s*[,)]/g)) {
      if (!tokens.includes(property)) (overrides[property] ??= []).push(name)
    }
  }
  for (const [id, entry] of Object.entries(library)) {
    const files = recipeFiles(id, entry)
    for (const file of files)
      if (!paths['./' + file]) throw Error(id + ' missing public export ' + file)
    const css = files.filter((f) => f.endsWith('.css'))
    for (const file of css)
      if (!sources.has(file)) throw Error(id + ' uses a missing CSS export ' + file)
    guides[id] = {
      title: entry.title,
      description: entry.use,
      css,
      scripts: files.filter((f) => f.endsWith('.js')),
    }
    for (const variant of entry.variants || ['']) {
      for (const match of entry.render(variant).matchAll(/class="([^"]+)"/g)) {
        for (const c of match[1].split(/\s+/).filter((c) => c.startsWith('pr-'))) {
          if (!css.some((f) => sources.get(f).has(c))) throw Error(id + ' missing styles for ' + c)
        }
      }
    }
  }
  for (const [file, names] of sources) {
    // Connected generates its private drawing DOM at runtime.
    if (file === 'connected.css') continue
    for (const name of names) {
      if (classes[name]) continue
      const id = aliases[name] || name.slice(3)
      if (!guides[id]) throw Error('Link a guide for ' + name)
      const style = owners[name] || guides[id].css.find((f) => sources.get(f).has(name)) || file
      if (!sources.get(style)?.has(name)) throw Error('Invalid stylesheet for ' + name)
      classes[name] = { guide: id, style }
    }
  }
  for (const key of Object.keys(overrides)) overrides[key] = [...new Set(overrides[key])]
  // These variables are measurement results. Keep them out of style completions.
  const runtimeProperties = {}
  for (const name of Object.keys(overrides)) {
    if (/^--pr-(step$|place-|dock-|fit-focus$|hit-shape$)/.test(name)) {
      runtimeProperties[name] = overrides[name]
      delete overrides[name]
    }
  }
  const catalog = {
    runtimeProperties,
    schema: 1,
    version,
    styles,
    tokens,
    overrides,
    presets,
    classes,
    guides,
  }
  catalog.utilities = [...utilities].sort()
  catalog.tones = [...tones].sort()
  require('./build-elements.cjs')(catalog)
  // Keep diagnostics out of the normal runtime. The optional inspector uses
  // only the catalog fields needed to identify bindings, CSS and theme tokens.
  const hints = {
    tokens,
    styles: Object.fromEntries(Object.entries(classes).map(([name, entry]) => [name, entry.style])),
    elements: Object.fromEntries(Object.entries(catalog.elements).map(([tag, entry]) =>
      [tag, [entry.style, !!entry.binding, entry.native]])),
  }
  fs.writeFileSync('src/showtime/inspector-meta.mjs',
    '// Generated from catalog.json by scripts/editor-data.cjs\nexport default ' + JSON.stringify(hints) + '\n')
  require('esbuild').buildSync({
    entryPoints: ['src/showtime/devtools.mjs'], format: 'iife', globalName: 'inspector',
    banner: { js: '(function(){' },
    footer: { js: 'Object.assign(globalThis.Playroom ||= {},inspector)})();' },
    bundle: true, minify: true, target: 'es2020', outfile: 'dist/devtools.js',
  })
  fs.writeFileSync('catalog.json', JSON.stringify(catalog, null, 2) + '\n')
  return catalog
}
