#!/usr/bin/env node
// Offline, read-only checks against this package's generated inventory.
// Treat markup and import paths as data. Never load project code or follow URLs.
const fs = require('node:fs')
const path = require('node:path')
const catalog = require('../catalog.json')
const browserScripts = new Set(
  Object.keys(require('../package.json').exports)
    .filter((name) => name.endsWith('.js'))
    .map((name) => path.basename(name))
)
const { axes } = require('../theme.js')
const utilities = new Set(catalog.utilities)
const materials = catalog.styles
  .filter((s) => s.startsWith('materials/'))
  .map((s) => s.slice(10, -4))
const extensions = [
  '.html',
  '.htm',
  '.astro',
  '.vue',
  '.svelte',
  '.css',
  '.tsx',
  '.jsx',
  '.ts',
  '.js',
  '.mjs',
  '.cjs',
  '.mts',
  '.cts',
]
const ignore = new Set(['node_modules', 'vendor', 'dist', 'build', 'coverage'])
const help =
  'Usage: playroom check [file or directory ...] [--base /path/]\n       playroom scene project.json\n       playroom links [site-root [subdirectory]]\n       playroom registrations [--include=pr-name] [file or directory ...]\nPrint named registrations for literal Playroom tags with registrations.\nCheck literal Playroom classes, element registration, attributes, stylesheets, HTML bindings and classic interaction helper imports. Defaults to this directory.\nUse --base to map a deployed URL path to the checked output folder.\nUse scene to check a Layout Lab JSON export for broken destinations and mismatched controls.'

// Suggestions are only useful for nearby names, including a pair of swapped letters.
function hint(name, candidates) {
  let limit = 2,
    nearest
  for (const value of candidates) {
    if (Math.abs(name.length - value.length) > limit) continue
    let row = Array.from({ length: name.length + 1 }, (_, i) => i)
    for (const ch of value) {
      const next = [row[0] + 1]
      for (let j = 0; j < name.length; j++)
        next.push(Math.min(next[j] + 1, row[j + 1] + 1, row[j] + (name[j] !== ch)))
      row = next
    }
    if (row[name.length] <= limit) {
      nearest = value
      limit = row[name.length] - 1
    }
  }
  return nearest ? ' Did you mean ' + nearest + '?' : ''
}

// Limit guesses to common utility families. Ordinary application classes are allowed.
function utility(name) {
  if (Object.hasOwn(catalog.classes, name)) return false
  const word = name
    .split(':')
    .at(-1)
    .replace(/^!?-|^!|!$/g, '')
  return (
    utilities.has(name) ||
    /^(?:[pm][xytrblse]?|gap(?:-[xy])?|(?:min-|max-)?[wh]|size|grid-cols|col-span|space-[xy])-(?:\d[\d./]*|px|auto|full|prose|screen|fit|\[.+\])$/.test(
      word
    ) ||
    /^(?:text-(?:xs|sm|base|lg|\d*xl|center|right|left)|hidden|block|flex|grid|inline-flex|(?:bg|text|border|rounded|font|shadow)-pr(?:-.+)?)$/.test(
      word
    )
  )
}

const properties = [
  ...new Set([
    ...catalog.tokens,
    ...Object.keys(catalog.overrides),
    ...Object.keys(catalog.runtimeProperties),
  ]),
]
const blank = (value) => value.replace(/[^\n]/g, ' ')
const factory = (tag) =>
  'define' + tag.slice(3).replace(/(^|-)([a-z])/g, (_, dash, ch) => ch.toUpperCase())
// Elements that data-pr-link can connect.
const linkable = new Set(['select', 'pr-select', 'pr-picker', 'pr-tabs', 'pr-sequence', 'pr-connected'])
const factories = new Map(Object.keys(catalog.elements).map((tag) => [factory(tag), tag]))
const astroAsset = /(?:^|\/)_astro\/[\w.-]+[.-][\w-]{6,}\.(?:css|js)$/
function parse(file) {
  const text = fs.readFileSync(file, 'utf8')
  const compiled = astroAsset.test(file.split(path.sep).join('/'))
  const refs = [],
    scripts = [],
    uses = [],
    own = new Set(),
    compiledTags = new Set(),
    registrations = new Set()
  function script(source, offset = 0) {
    // Follow a local, unminified entry declared by a static bundle. The normal
    // path and symlink boundaries still apply. Never run it or trust a tag list.
    const entry = /^\/\/ playroom-source: (\.\/[\w.-]+\.m?js)\s*$/m.exec(source)
    if (entry) refs.push(entry[1])
    const code = source.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, blank)
    for (const [, spec] of code.matchAll(
      /\b(?:import\s*(?:\(\s*)?|from\s*|require\s*\(\s*)['"]([^'"\n]+)['"]/g
    ))
      refs.push(spec)
    // A named import is inert until it is called. Inspect literal calls only.
    const imports = new Map()
    for (const match of code.matchAll(
      /\bimport\s*\{([^{}]+)\}\s*from\s*['"][^'"]*\/elements(?:\.mjs)?['"]/g
    )) {
      for (const part of match[1].split(',')) {
        const [name, alias = name] = part.trim().split(/\s+as\s+/)
        if (factories.has(name) || name === 'definePlayroom') imports.set(alias, name)
      }
    }
    const calls = code.replace(/(["'\x60])(?:\\.|(?!\1)[^\\])*\1|\/\/[^\n]*/g, blank)
    if (compiled && calls.includes('globalThis.customElements')) {
      // Minification renames factories but preserves the tag, class and native target.
      for (const call of code.matchAll(
        /\(\s*['"\x60](pr-[\w-]+)['"\x60]\s*,\s*['"\x60]([\w -]*)['"\x60]\s*,\s*['"\x60]([\w,-]*)['"\x60]/g
      )) {
        const [, tag, cls, native] = call
        const meta = catalog.elements[tag]
        if (calls[call.index] === '(' && meta && meta.class === cls && meta.native === native)
          compiledTags.add(tag)
      }
    }
    // Only count literal lists of imported factories called by the loop itself.
    for (const [, , list] of calls.matchAll(
      /\bfor\s*\(\s*const\s+([$\w]+)\s+of\s+\[([$\w,\s]+)\]\s*\)\s*\{?\s*\1\s*\(\s*\)/g
    )) {
      for (const item of list.split(',')) {
        const name = imports.get(item.trim())
        if (factories.has(name)) registrations.add(factories.get(name))
        if (name === 'definePlayroom') registrations.add('*')
      }
    }
    for (const call of calls.matchAll(/\b([$\w]+)\s*\(/g)) {
      const name = imports.get(call[1]) || call[1]
      if (factories.has(name)) registrations.add(factories.get(name))
      if (name !== 'definePlayroom') continue
      const start = call.index + call[0].length,
        end = calls.indexOf(')', start)
      if (end < 0) continue
      const args = code.slice(start, end)
      if (!args.trim()) registrations.add('*')
      else for (const [, tag] of args.matchAll(/['"](pr-[\w-]+)['"]/g)) registrations.add(tag)
    }
    // refresh() passed as a listener receives the event and rescans nothing.
    for (const [, owner] of calls.matchAll(
      /([$\w]+)\s*=\s*(?:(?:window|globalThis)\s*\.\s*)?(?:Playroom\s*\.\s*)?autoLinks\s*\(/g
    )) {
      const passed = new RegExp(
        '(?:addEventListener\\s*\\([^()]*?,|\\.on\\w+\\s*=|\\son[A-Z]\\w*\\s*=\\s*\\{)\\s*(?:[$\\w]+\\.)*' +
          owner.replaceAll('$', '\\$') + '\\.refresh(?![\\w$.]|\\s*\\()',
        'g'
      )
      for (const match of calls.matchAll(passed))
        uses.push({
          kind: 'configuration',
          name: 'PR-W4',
          pos: offset + match.index + match[0].lastIndexOf(owner),
          reason: owner + '.refresh is passed as a listener, so it refreshes nothing. Use () => ' + owner + '.refresh().',
        })
    }
    return code
  }
  function variables(source, offset = 0) {
    for (const match of source.matchAll(/--pr-[\w-]+/g)) {
      const name = match[0]
      if (!properties.includes(name) && hint(name, properties)) {
        uses.push({ kind: 'CSS property', name, values: properties, pos: offset + match.index })
      }
    }
  }
  function css(source, offset) {
    const sheet = source.replace(/\/\*[\s\S]*?\*\//g, blank)
    variables(sheet, offset)
    for (const [, spec] of sheet.matchAll(/@import\s*(?:url\(\s*)?['"]?([^'"\s;)]+)/g))
      refs.push(spec)
    if (/@tailwind\s+utilities/.test(sheet)) refs.push('tailwindcss')
    for (const [, name] of sheet.matchAll(/\.((?:\\:|[\w-])+)(?=[\s,.#:{>])/g))
      own.add(name.replaceAll('\\:', ':'))
    if (compiled) {
      // Some core hosts have no corresponding class. Keep tag selectors distinct.
      for (const [, tag] of sheet.matchAll(/(?:^|[,({}\s])(pr-[\w-]+)(?=[,\s:{)])/g)) {
        const meta = catalog.elements[tag]
        if (meta?.style === 'playroom.css' && !meta.class) own.add('<' + tag)
      }
    }
    for (const [, name] of sheet.matchAll(/\[(data-[\w-]+\s*=\s*['"]?[\w-]+)/g))
      own.add(name.replace(/[\s"']/g, ''))
  }
  function markup(source) {
    const inline = new Map()
    // Ignore examples inside comments and keep all offsets relative to the input file.
    source = source
      .replace(/<!--[\s\S]*?-->/g, blank)
      .replace(
        /<(style|script)\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi,
        (whole, tag, attrs, body, start) => {
          if (tag.toLowerCase() === 'style') css(body, start + whole.indexOf('>') + 1)
          else {
            script(body, start + whole.indexOf('>') + 1)
            if (body.includes('Playroom'))
              inline.set(start, { body, pos: start + whole.indexOf('>') + 1 })
          }
          return '<' + tag + attrs + '>' + blank(whole.slice(tag.length + attrs.length + 2))
        }
      )
    if (/\.html?$/.test(file))
      require('./check-scene.cjs').bindings(source, (pos, name, reason) =>
        uses.push({ kind: 'configuration', name, pos, reason }))
    // Allow an arrow function or an inline style before a literal JSX className.
    for (const tag of source.matchAll(
      /<([a-zA-Z][\w.:-]*)\b(?:[^'"<>{}]|"[^"]*"|'[^']*'|\{(?:[^{}]|\{[^{}]*\})*\})*>/g
    )) {
      const name = tag[1].toLowerCase()
      const attrs = new Map()
      for (const attr of tag[0].matchAll(
        /\s([:\w-]+)\s*=\s*(?:\{\s*(["'`])([^"'`{}]*)\2\s*\}|(["'])(.*?)\4|([^\s"'`<>=\{\}]+))/gs
      )) {
        const val = attr[3] ?? attr[5] ?? attr[6]
        if (/[{}]/.test(val) && !(attr[1] === 'options' && attr[4])) continue
        attrs.set(attr[1].toLowerCase(), {
          val,
          pos: tag.index + attr.index + attr[0].lastIndexOf(val),
        })
      }
      if (
        name === 'link' &&
        attrs.has('href') &&
        (!attrs.has('rel') || attrs.get('rel').val.includes('stylesheet'))
      )
        refs.push(attrs.get('href').val)
      if (name === 'script') {
        const src = attrs.get('src')?.val
        if (src) refs.push(src)
        const type = attrs.get('type')?.val.trim().toLowerCase()
        if (!type || /^(?:text|application)\/(?:java|ecma)script$/.test(type)) {
          if (src) scripts.push({ src })
          else if (inline.has(tag.index)) scripts.push(inline.get(tag.index))
        }
      }
      const link = attrs.get('data-pr-link')
      // A capitalized or custom component may hand the attribute to a control.
      const element = /\.html?$/.test(file) ? name : tag[1]
      if (link && /^(?:[a-z][a-z0-9]*|pr-[\w-]+)$/.test(element) && !linkable.has(element)) {
        const type = attrs.get('type')?.val
        uses.push({
          kind: 'configuration',
          name: 'PR-W2',
          pos: link.pos,
          reason: 'data-pr-link cannot link <' + element + (type ? ' type="' + type + '"' : '') +
            '>. Use select, pr-select, pr-picker, pr-tabs, pr-sequence or pr-connected.',
        })
      }
      let themed = name.startsWith('pr-')
      const look = attrs.get('data-look')?.val
      if (themed) {
        // Runtime snapshots can include upgraded hosts but omit their original scripts.
        const upgraded = ['wrap', 'block'].includes(attrs.get('data-pr-host')?.val)
        uses.push({ kind: 'elements', name, pos: tag.index + 1, look, upgraded })
        const meta = catalog.elements[name]
        if (meta) {
          for (const field of ['columns', 'active', 'duration']) {
            if (!meta.attributes.includes(field) || !attrs.has(field)) continue
            const { val, pos } = attrs.get(field),
              value = Number(val)
            const valid =
              val.trim() &&
              Number.isFinite(value) &&
              value >= 0 &&
              (field === 'duration' ||
                (Number.isInteger(value) && (field !== 'columns' || value > 0)))
            if (!valid)
              uses.push({
                kind: 'configuration',
                name,
                pos,
                reason:
                  field +
                  ' must be ' +
                  (field === 'columns'
                    ? 'a positive integer'
                    : field === 'duration'
                    ? 'a non-negative duration'
                    : 'a non-negative index') +
                  '.',
              })
          }
          if (attrs.has('options'))
            uses.push({
              kind: 'configuration',
              name,
              pos: attrs.get('options').pos,
              reason: 'Set .options as a JavaScript property instead of a string attribute.',
            })
        }
      }
      if (attrs.has('style')) variables(attrs.get('style').val, attrs.get('style').pos)
      // Read only standalone strings in class expressions, without evaluating the expression.
      for (const field of tag[0].matchAll(
        /\s(?:class(?:Name|:list)?)\s*=\s*\{((?:[^{}]|\{[^{}]*\})*)\}/gi
      )) {
        if (attrs.has('class') || attrs.has('classname')) break
        for (const literal of field[1].matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)) {
          const body = literal[2]
          for (const token of body.matchAll(/(?:^|\s)(pr-[\w-]+)(?=\s|$)/g)) {
            const pos =
              tag.index +
              field.index +
              field[0].indexOf('{') +
              2 +
              literal.index +
              token.index +
              token[0].length -
              token[1].length
            uses.push({
              kind: 'classes',
              name: token[1],
              pos,
              look,
              button: body.includes('pr-button'),
            })
            themed = true
          }
        }
      }
      const classes = attrs.get('class') || attrs.get('classname') || attrs.get('class:list')
      const button = classes?.val.split(/\s+/).includes('pr-button')
      if (classes)
        for (const item of classes.val.matchAll(/\S+/g)) {
          const value = item[0]
          if (!utility(value) && !value.startsWith('pr-')) continue
          if (value.startsWith('pr-')) themed = true
          uses.push({ kind: 'classes', name: value, pos: classes.pos + item.index, button, look })
        }
      if (attrs.has('data-playroom')) themed = true
      if (!themed) continue
      for (const [attr, { val, pos }] of attrs) {
        const values =
          attr === 'data-playroom'
            ? catalog.presets
            : attr === 'data-tone' || (name.startsWith('pr-') && attr === 'tone')
            ? catalog.tones
            : attr === 'data-material'
            ? materials
            : attr.startsWith('data-') && attrs.has('data-playroom') && axes[attr.slice(5)]
        if (Array.isArray(values) && val) uses.push({ kind: attr, name: val, pos, values })
      }
    }
  }
  if (file.endsWith('.css')) css(text)
  else if (/\.[jt]sx$/.test(file)) markup(script(text))
  else if (/\.[cm]?[jt]s$/.test(file)) script(text)
  else {
    if (file.endsWith('.astro') && text.startsWith('---')) script(text.split('---')[1], 3)
    markup(text)
  }
  return { file, text, refs, uses, own, registrations, scripts, compiled, compiledTags }
}

// Limit this check to direct classic scripts in a single page. An opaque bundle
// could supply the helper itself. Do not assume the same about known Playroom files.
const helpers = new Map([
  ['inspect', 'devtools.js'],
  ['autoLinks', 'auto-links.js'],
  ['bindDialogs', 'dialogs.js'],
  ['discoveries', 'discoveries.js'],
  ['bindScene', 'scene-links.js'],
  ['sound', 'sound.js'],
  ['linkControls', 'links.js'],
  ['coordinateMotion', 'motion.js'],
  ['safePlacement', 'placement.js'],
  ['travel', 'travel.js'],
  ['coverEffect', 'effects.js'],
  ['zoomTo', 'effects.js'],
])
function missingHelpers(page) {
  const loaded = new Set()
  const calls = new Map()
  for (const { src, body, pos } of page.scripts) {
    const node = src ? page.deps.get(src) : page
    if (src) {
      const name = path.basename(src.split(/[?#]/)[0])
      if (browserScripts.has(name)) {
        loaded.add(name)
        continue
      }
      if (!node) return []
    }
    const source = body ?? node.text
    if (!source.includes('Playroom')) continue
    const code = source.replace(/(["'`])(?:\\.|(?!\1)[^\\])*\1|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, blank)
    // Custom namespaces and visible global assignments are app-owned.
    if (/\b(?:const|let|var|class|function)\s+Playroom\b|\bPlayroom\s*=(?!=)|\bObject\.assign\(\s*(?:(?:window|globalThis)\.)?Playroom\b/.test(code))
      return []
    for (const assign of code.matchAll(/\bPlayroom\s*\.\s*(\w+)\s*=(?!=)/g))
      loaded.add(helpers.get(assign[1]))
    const direct = /(?<![\w$.])(?:(?:window|globalThis)\s*\.\s*)?Playroom\s*\??\.\s*(\w+)\s*(?:\?\.\s*)?\(/g
    for (const call of code.matchAll(direct)) {
      const helper = call[1]
      const file = helpers.get(helper)
      if (file && !calls.has(helper)) calls.set(helper, { node, pos: (pos ?? 0) + call.index, helper, file })
    }
  }
  return [...calls.values()].filter(({ file }) => !loaded.has(file))
}

function location(node, pos) {
  const before = node.text.slice(0, pos)
  const line = before.split('\n').length
  const column = pos - before.lastIndexOf('\n')
  return path.relative(process.cwd(), node.file) + ':' + line + ':' + column
}

function checkUse(use, styles, custom, bundled) {
  const { kind, name, values } = use
  if (kind === 'configuration') return name + ' · ' + use.reason
  if (values) {
    if (custom.has(kind + '=' + name)) return
    if (!values.includes(name)) {
      const suggestion = hint(name, values)
      // Palette names are extensible, so only report probable typos or invalid names.
      if (kind === 'data-playroom' && !suggestion && /^[a-z][a-z0-9-]*$/.test(name)) return
      return 'Unknown ' + kind + ' value ' + name + '.' + suggestion
    }
    if (
      kind === 'data-material' &&
      !styles.has('materials.css') &&
      !styles.has('materials/' + name + '.css')
    )
      return name + ' needs materials/' + name + '.css or materials.css.'
    return
  }
  if (kind === 'classes' && utility(name)) {
    if (styles.has('tailwindcss') || custom.has(name)) return
    if (styles.has('playroom.css')) {
      if (!utilities.has(name))
        return name + ' is absent from playroom.css. Build with Tailwind or supply a local rule.'
    } else if (styles.has('native.css'))
      return name + ' needs utility CSS. native.css ships without utilities.'
    return
  }
  const entry = catalog[kind][name]
  if (!entry) {
    if (kind === 'classes' && custom.has(name)) return
    return (
      name +
      ' is an unknown Playroom ' +
      (kind === 'classes' ? 'class.' : 'element.') +
      hint(name, Object.keys(catalog[kind]))
    )
  }
  // A compiled Astro stylesheet no longer has the original import names.
  if (bundled.has(entry.class || name) || (kind === 'elements' && bundled.has('<' + name))) return
  // These variants live in different optional sheets.
  let style = entry.style
  if (name === 'pr-counter' && use.look === 'led') style = 'activities.css'
  if (kind === 'classes' && name === 'pr-stamp' && !use.button) style = 'scene.css'
  if (!style || styles.has(style)) return
  if (style === 'playroom.css') {
    if (
      styles.has('playroom-theme') ||
      styles.has('native.css') ||
      styles.has(entry.guide + '.css')
    )
      return
    const layouts = [
      'pr-container',
      'pr-stack',
      'pr-cluster',
      'pr-sidebar',
      'pr-workspace',
      'pr-collection',
    ]
    if (
      name !== 'pr-picture' &&
      styles.has(layouts.includes(name) ? 'layouts.css' : 'components.css')
    )
      return
  }
  return name + ' needs ' + style + '. Import "playroom-theme/' + style + '".'
}

function recordImport(node, spec) {
  if (/(?:^|\/)elements\.js$/.test(spec)) node.registrations.add('*')
  const style = catalog.styles.find((s) => spec === s || spec.endsWith('/' + s))
  if (style) node.styles.add(style)
  if (style === 'world.css') node.styles.add('activities.css')
  if (spec === 'playroom-theme' || spec === 'tailwindcss') node.styles.add(spec)
}

function run(inputs, include, deployment) {
  const files = new Map(),
    pages = [],
    roots = []
  const issues = new Set()
  function add(file, project) {
    if (files.has(file)) return
    const node = parse(file)
    node.project = project
    files.set(file, node)
    if (/\.html?$/.test(file)) pages.push(node)
  }
  function scan(entry, explicit, project) {
    const info = fs.lstatSync(entry)
    if (info.isDirectory()) {
      // Sibling source folders can share a layout. Distinct packages cannot
      // satisfy each other's missing registrations or styles by coincidence.
      const names = fs.readdirSync(entry).sort()
      if (names.includes('package.json')) project = entry
      else if (explicit) project = path.dirname(entry)
      for (const name of names)
        if (!ignore.has(name) && !name.startsWith('.')) scan(path.join(entry, name), false, project)
    } else if (info.isFile() && extensions.includes(path.extname(entry))) add(entry, project)
    else if (explicit) throw Error('Unsupported input ' + entry)
  }
  for (const input of inputs.length ? inputs : ['.']) {
    const entry = path.resolve(input)
    roots.push(fs.statSync(entry).isDirectory() ? entry : path.dirname(entry))
    scan(entry, true)
  }
  if (!files.size) throw Error('No supported Playroom source files found.')
  const inside = (file, dir) =>
    !path
      .relative(dir, file)
      .split(path.sep)
      .some((part) => part === '..' || ignore.has(part) || (part.startsWith('.') && part !== ''))
  const suffixes = ['', ...extensions, ...extensions.map((ext) => '/index' + ext)]
  // For a single entry point also follow ordinary Vite imports inside the requested tree.
  for (const node of files.values()) {
    node.deps = new Map()
    node.styles = new Set()
    let root = roots.find((dir) => inside(node.file, dir))
    // Honor a local literal Vite root. Never evaluate the configuration.
    if (root) {
      for (const ext of ['ts', 'js', 'mts', 'mjs', 'cjs', 'cts']) {
        const config = path.join(root, 'vite.config.' + ext)
        if (!fs.lstatSync(config, { throwIfNoEntry: false })?.isFile()) continue
        const literal = /(?:^|[,{])\s*root\s*:\s*['"]([^'"]+)['"]/.exec(
          fs.readFileSync(config, 'utf8')
        )
        const base = literal && path.resolve(root, literal[1])
        if (base && inside(base, root) && inside(node.file, base)) root = base
        break
      }
    }
    for (const ref of node.refs) {
      const spec = ref.split(/[?#]/)[0]
      if (!spec) continue
      // With an explicit mount, only count root-relative assets that actually
      // resolve beneath it. Keep package imports and relative references intact.
      const mounted = deployment && spec.startsWith('/') && !spec.startsWith('//')
      if (mounted && !spec.startsWith(deployment)) continue
      if (!mounted) recordImport(node, spec)
      if (!root || /^(?:[\w+-]+:|\/\/|playroom-theme(?:\/|$))/.test(spec)) continue
      let base = spec.startsWith('/')
        ? path.join(root, mounted ? spec.slice(deployment.length) : spec)
        : path.resolve(path.dirname(node.file), spec)
      // An Astro build can mount below a prefix (e.g. /docs/demo/_astro/).
      // Resolve that prefix only to a matching ancestor in the checked tree.
      if (!deployment && /\.html?$/.test(node.file) && spec.startsWith('/') && astroAsset.test(spec)) {
        const mount = spec.slice(0, spec.lastIndexOf('/_astro/'))
        for (let dir = path.dirname(node.file); mount && inside(dir, root); dir = path.dirname(dir)) {
          if (mount.endsWith('/' + path.basename(dir))) {
            base = path.join(dir, '_astro', path.basename(spec))
            break
          }
          if (dir === root) break
        }
      }
      if (!inside(base, root)) continue
      for (const suffix of path.extname(base) ? [''] : suffixes) {
        const file = base + suffix
        if (!extensions.includes(path.extname(file))) continue
        if (!files.has(file)) {
          if (
            !fs.statSync(file, { throwIfNoEntry: false })?.isFile() ||
            !inside(fs.realpathSync(file), root)
          )
            continue
          add(file, node.project)
        }
        if (mounted) recordImport(node, spec)
        node.deps.set(ref, files.get(file))
        break
      }
    }
  }
  if (include) {
    // Print only names from the installed catalog. No project code is run.
    const tags = new Set(include)
    for (const node of files.values())
      for (const use of node.uses)
        if (use.kind === 'elements') tags.add(use.name)
    for (const tag of tags)
      if (!Object.hasOwn(catalog.elements, tag)) throw Error('Unknown Playroom tag: ' + tag)
    if (!tags.size) throw Error('No literal Playroom tags. Use --include=pr-name for dynamic markup.')
    const names = [...tags].sort().map(factory)
    console.log("import { " + names.join(', ') + " } from 'playroom-theme/elements'\n")
    for (const name of names) console.log(name + '()')
    return
  }
  const reached = new Set()
  function inspect(entries) {
    const nodes = new Set(entries)
    const styles = new Set(),
      custom = new Set(),
      bundled = new Set(),
      registered = new Set()
    const html = entries.length === 1 && /\.html?$/.test(entries[0].file)
    for (const node of nodes) {
      reached.add(node)
      for (const dep of node.deps.values()) nodes.add(dep)
      for (const style of node.styles) styles.add(style)
      for (const tag of node.registrations) registered.add(tag)
      for (const name of node.own) custom.add(name)
      if (html && node.compiled) {
        for (const name of node.own) bundled.add(name)
        for (const tag of node.compiledTags) registered.add(tag)
      }
    }
    for (const node of nodes)
      for (const use of node.uses) {
        let message = checkUse(use, styles, custom, bundled)
        if (
          !message &&
          use.kind === 'elements' &&
          !use.upgraded &&
          !registered.has('*') &&
          !registered.has(use.name)
        )
          message =
            use.name +
            ' has no visible registration. Call ' +
            factory(use.name) +
            '() from playroom-theme/elements or load elements.js.'
        if (!message) continue
        issues.add(location(node, use.pos) + ' ' + message)
      }
  }
  for (const page of pages) {
    inspect([page])
    for (const call of missingHelpers(page))
      issues.add(
        location(call.node, call.pos) + ' Playroom.' + call.helper + '() needs ' + call.file + '. Load it in ' +
          path.relative(process.cwd(), page.file) + ' before the call.'
      )
  }
  // Framework routes often inherit styles from a shared layout without importing it directly.
  const groups = new Map()
  for (const node of files.values()) {
    if (reached.has(node)) continue
    const project = node.compiled ? path.dirname(node.file) : node.project
    if (!groups.has(project)) groups.set(project, [])
    groups.get(project).push(node)
  }
  for (const group of groups.values()) inspect(group)
  for (const issue of issues) console.error(issue)
  if (issues.size) process.exitCode = 1
}

const baseOption = arg => arg === '--base' || arg.startsWith('--base=')
function check(args) {
  const paths = []
  let deployment
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (!baseOption(arg)) {
      paths.push(arg)
      continue
    }
    if (deployment) throw Error('Use --base only once.')
    const value = arg === '--base' ? args[++i] : arg.slice(7)
    if (!/^\/[\w.~/-]*$/.test(value) || value.includes('//') || value.split('/').some(s => s === '.' || s === '..'))
      throw Error('Expected a local URL path such as --base /playroom/.')
    deployment = value.endsWith('/') ? value : value + '/'
  }
  run(paths, undefined, deployment)
}

const [command, ...inputs] = process.argv.slice(2)
if (['-h', '--help'].includes(command) || inputs.includes('--help') || inputs.includes('-h'))
  console.log(help)
else if (!['check', 'scene', 'registrations', 'links'].includes(command) || (command === 'links' && inputs.length > 2) ||
  (command === 'scene' && inputs.length !== 1) ||
  inputs.some(s => s.startsWith('-') && !(command === 'registrations' && s.startsWith('--include=')) &&
    !(command === 'check' && baseOption(s)))) {
  console.error(help)
  process.exitCode = 2
} else {
  try {
    if (command === 'links') require('./check-links.cjs')(...inputs)
    else if (command === 'scene') require('./check-scene.cjs').scene(inputs[0])
    else if (command === 'registrations') {
      const include = inputs.filter(s => s.startsWith('--include=')).map(s => s.slice(10))
      run(inputs.filter(s => !s.startsWith('--include=')), include)
    } else check(inputs)
  } catch (error) {
    console.error('playroom ' + command + ': ' + error.message)
    process.exitCode = 2
  }
}
