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
    'src/collection.js',
    'src/collection.css',
    ...['foil', 'plastic', 'cork', 'notebook', 'wood', 'sticker'].map(
      (name) => 'src/materials/' + name + '.css'
    ),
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
