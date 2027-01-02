const { buildSync } = require('esbuild')
const { readFileSync, writeFileSync } = require('node:fs')
buildSync({
  entryPoints: ['src/direction.css'],
  bundle: true,
  minify: true,
  target: 'es2020',
  outfile: 'dist/direction.css',
})
// Lab exports work with the last published CDN version too.
const screenSource = buildSync({
  entryPoints: ['src/screen.css', 'src/showtime/screen.mjs'],
  outdir: 'dist',
  write: false,
  bundle: true,
  format: 'iife',
  globalName: 'PlayroomScreen',
  minify: true,
  target: 'es2020',
}).outputFiles
writeFileSync(
  'docs/research/layout-lab/screen-source.js',
  '// Generated from screen.css and screen.mjs by scripts/build-extras.cjs\n' +
    'globalThis.LayoutScreen=' +
    JSON.stringify(
      Object.fromEntries(screenSource.map((file) => [file.path.split('.').at(-1), file.text]))
    ) +
    ';\n'
)
buildSync({
  entryPoints: ['src/materials.css'],
  bundle: true,
  minify: true,
  outfile: 'dist/materials.css',
  target: 'es2020',
})
buildSync({
  entryPoints: ['src/world.css'],
  bundle: true,
  minify: true,
  outfile: 'dist/world.css',
  target: 'es2020',
})
buildSync({
  outbase: 'src',
  entryPoints: [
    'src/stage.css',
    'src/connected.css',
    'src/art.css',
    'src/studio.css',
    'src/activities.css',
    'src/motion.css',
    'src/composition.css',
    'src/collection.css',
    ...[
      'foil',
      'plastic',
      'cork',
      'notebook',
      'wood',
      'sticker',
      'glass',
      'metal',
      'rubber',
      'velvet',
    ].map((name) => 'src/materials/' + name + '.css'),
    'src/scene.css',
    'src/reactions.css',
    'src/path.css',
  ],
  outdir: 'dist',
  minify: true,
  target: 'es2020',
  charset: 'utf8',
})

// Inline shared helpers in the standalone entry points. Keep
// explicit CommonJS names so Node ESM consumers can also use named imports.
for (const name of ['collection', 'progress', 'playroom']) {
  const source = 'src/' + name + '.js'
  const names = Object.keys(require('../' + source)).join(',')
  if (name === 'playroom') {
    buildSync({
      stdin: {
        contents: `import { ${names} } from './src/playroom.mjs'
          publish({ ${names} })`,
        resolveDir: process.cwd(),
      },
      bundle: true, minify: true, target: 'es2020', format: 'iife',
      outfile: 'dist/playroom.js',
      banner: { js: '(function(publish){' },
      footer: { js: `})(api=>{if(typeof module==="object"&&module.exports){const {${names}}=api;module.exports={${names}}}else Object.assign(globalThis.Playroom ||= {},api)});` },
    })
    continue
  }
  buildSync({
    entryPoints: [source],
    bundle: true,
    minify: true,
    target: 'es2020',
    format: 'iife',
    globalName: 'api',
    outfile: 'dist/' + name + '.js',
    banner: { js: '(function(){' },
    footer: {
      js: `if(typeof module==="object"&&module.exports){const {${names}}=api;module.exports={${names}}}else Object.assign(globalThis.Playroom ||= {},api);})();`,
    },
  })
}

// Share the module namespace directly between script tags and require().
// Avoid a second interop copy in the standalone travel helper too.
for (const [source, name] of [['index', 'showtime'], ['travel', 'travel']]) {
  buildSync({
    stdin: {
      contents: `import * as api from './src/showtime/${source}.mjs'; publish(api)`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    minify: true,
    target: 'es2020',
    format: 'iife',
    outfile: 'dist/' + name + '.js',
    banner: { js: '(function(publish){' },
    footer: {
      js: '})(api=>{if(typeof module==="object"&&module.exports)module.exports=api;else Object.assign(globalThis.Playroom ||= {},api)});',
    },
  })
}
// Single-purpose scripts skip the CommonJS interop wrapper.
for (const name of [
  'activity',
  'sequence',
  'viewport',
  'guide',
  'composition',
  'atlas',
  'question',
]) {
  // These browser entry points register globals. The extensionless module
  // exports the named function with the same signature.
  writeFileSync(
    'dist/' + name + '.d.ts',
    `import type { ${name} as helper } from '../src/showtime/${name}.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const ${name}: typeof helper
  }
}
`
  )
  buildSync({
    stdin: {
      contents: `import {${name}} from './src/showtime/${name}.mjs';
     Object.assign(globalThis.Playroom ||= {}, {${name}});`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    format: 'iife',
    target: 'es2020',
    minify: true,
    outfile: 'dist/' + name + '.js',
  })
}

for (const [file, helper] of Object.entries({
  devtools: 'inspect', 'auto-links': 'autoLinks', motion: 'coordinateMotion',
  placement: 'safePlacement', travel: 'travel', dialogs: 'bindDialogs',
  discoveries: 'discoveries', 'scene-links': 'bindScene', sound: 'sound',
})) {
  writeFileSync('dist/' + file + '.d.ts', `import type { ${helper} as helper } from '../src/showtime/${file}.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const ${helper}: typeof helper
  }
}
`)
}

writeFileSync('dist/scene-actions.d.ts', `import type * as Actions from '../src/showtime/scene-actions.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const sceneAction: typeof Actions.sceneAction
    const sceneActions: typeof Actions.sceneActions
    const sceneInteractions: typeof Actions.sceneInteractions
  }
}
`)

writeFileSync('dist/effects.d.ts', `import type * as Effects from '../src/showtime/effects.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const coverEffect: typeof Effects.coverEffect
    const zoomTo: typeof Effects.zoomTo
  }
}
`)

writeFileSync('dist/links.d.ts', `import type { linkControls as link } from '../src/showtime/links.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const linkControls: typeof link
  }
}
`)

// Geometry is also used by the offline authoring lab and measurement harness.
for (const [file, name, expose] of [
  ['auto-links', 'dist/auto-links.js', 'Object.assign(globalThis.Playroom ||= {},api)'],
  ...['motion', 'placement', 'effects', 'dialogs', 'discoveries', 'scene-actions', 'scene-links', 'sound']
    .map(file => [file, 'dist/' + file + '.js', 'Object.assign(globalThis.Playroom ||= {},api)']),
  ['links', 'dist/links.js', 'Object.assign(globalThis.Playroom ||= {},api)'],
  ['studio', 'dist/studio.js', 'Object.assign(globalThis.Playroom ||= {},api)'],
  ['art', 'dist/art.js', 'Object.assign(globalThis.Playroom ||= {},api)'],
  ['viewer', 'dist/viewer.js', 'Object.assign(globalThis.Playroom ||= {},api)'],
  ['activities', 'dist/activities.js', 'Object.assign(globalThis.Playroom ||= {},api)'],
  ['worlds', 'dist/worlds.js', 'Object.assign(globalThis.Playroom ||= {},api)'],
  ['world', 'dist/world.js', 'Object.assign(globalThis.Playroom ||= {},api)'],
  ['geometry', 'docs/research/layout-lab/geometry.js', 'globalThis.LayoutGeometry=api'],
  ['connected', 'dist/connected.js', 'Object.assign(globalThis.Playroom ||= {},api)'],
  ['direction', 'dist/direction.js', 'Object.assign(globalThis.Playroom ||= {},api)'],
])
  buildSync({
    entryPoints: ['src/showtime/' + file + '.mjs'],
    bundle: true,
    minify: file !== 'geometry',
    target: 'es2020',
    format: 'iife',
    globalName: 'api',
    outfile: name,
    banner: {
      js:
        '// Generated by scripts/build-extras.cjs from src/showtime/' + file + '.mjs\n(function(){',
    },
    footer: {
      js:
        'if(typeof module==="object"&&module.exports)module.exports=api;else ' + expose + ';})();',
    },
  })

// Keep the downloadable Atlas self-contained and its native picker in sync.
const atlasFile = 'docs/research/kids-web-atlas/index.html'
const atlas = readFileSync(atlasFile, 'utf8')
const selectCSS = buildSync({
  entryPoints: ['src/components/select.css'],
  minify: true,
  write: false,
  target: 'es2020',
}).outputFiles[0].text.trim()
const nextAtlas = atlas.replace(
  /<style id="playroom-select">[\s\S]*?<\/style>/,
  '<style id="playroom-select">' + selectCSS + '</style>'
)
if (nextAtlas !== atlas) writeFileSync(atlasFile, nextAtlas)

// Accessible on file: URLs too. Ship just the files used by Lab exports.
const payload = {}
for (const asset of [
  'playroom.css',
  'composition.css',
  'direction.css',
  'world.css',
  'motion.css',
  'direction.js',
  'connected.css',
  'connected.js',
  'worlds.js',
  'discoveries.js',
  'scene-actions.js',
  'world.js',
])
  payload['dist/' + asset] = readFileSync('dist/' + asset, 'base64')
for (const font of require('node:fs')
  .readdirSync('fonts')
  .filter((f) => /\.(woff2|txt)$/.test(f)))
  payload['fonts/' + font] = readFileSync('fonts/' + font, 'base64')
payload['dist/Tailwind-LICENSE.txt'] = readFileSync('dist/Tailwind-LICENSE.txt', 'base64')
payload['LICENSE'] = readFileSync('LICENSE', 'base64')
const bay = 'starters/bubble-bay/bubble-bay.json'
payload[bay] = readFileSync(bay, 'base64')
writeFileSync(
  'docs/research/layout-lab/bundle.js',
  '// Generated for offline ZIP export\nglobalThis.LabBundle=' + JSON.stringify(payload) + '\n'
)
buildSync({
  entryPoints: ['src/native.css'],
  bundle: true,
  minify: true,
  external: ['*.woff2'],
  target: 'es2020',
  outfile: 'dist/native.css',
})
// Keep independent controls tree-shakable. The other helpers still use a CommonJS facade.
for (const name of ['collection', 'progress', 'playroom']) {
  const keys = Object.keys(require('../dist/' + name + '.js'))
  const modulePath = JSON.stringify('./' + name + '.js')
  buildSync({
    stdin: {
      contents:
        name === 'playroom' ? 'export * from "./src/playroom.mjs"' :
          'import api from "./src/' + name + '.js";export const { ' + keys.join(', ') + ' }=api',
      resolveDir: process.cwd(),
    },
    bundle: true,
    format: 'esm',
    minify: true,
    target: 'es2020',
    outfile: 'dist/' + name + '.mjs',
  })
  writeFileSync(
    'dist/' + name + '.d.mts',
    'import api from ' +
      modulePath +
      '\n' +
      keys.map((k) => 'export const ' + k + ': typeof api.' + k).join('\n') +
      '\n'
  )
}
