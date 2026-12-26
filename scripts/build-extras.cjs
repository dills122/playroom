const { buildSync } = require('esbuild')
buildSync({
  entryPoints: ['src/materials.css'],
  bundle: true,
  minify: true,
  outfile: 'dist/materials.css',
  target: 'es2020',
})
buildSync({
  outbase: 'src',
  entryPoints: [
    'src/stage.css',
    'src/composition.css',
    'src/collection.js',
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
    'src/playroom.js',
    'src/path.css',
    'src/progress.js',
  ],
  outdir: 'dist',
  minify: true,
  target: 'es2020',
  charset: 'utf8',
})

// The full build supports both script tags and require(). Keep the browser namespace shared.
buildSync({
  entryPoints: ['src/showtime/index.mjs'],
  bundle: true,
  minify: true,
  target: 'es2020',
  format: 'iife',
  globalName: 'api',
  outfile: 'dist/showtime.js',
  banner: { js: '(function(){' },
  footer: {
    js: 'if(typeof module==="object"&&module.exports)module.exports=api;else Object.assign(globalThis.Playroom ||= {},api);})();',
  },
})
// Single-purpose scripts skip the CommonJS interop wrapper.
for (const name of ['activity', 'sequence', 'viewport', 'guide', 'composition']) {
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
