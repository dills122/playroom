const { buildSync } = require('esbuild')
buildSync({
  entryPoints: ['src/scene.css', 'src/reactions.css', 'src/playroom.js', 'src/path.css', 'src/progress.js'],
  outdir: 'dist',
  minify: true,
  target: 'es2020',
  charset: 'utf8',
})
