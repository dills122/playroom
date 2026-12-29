const fs = require('node:fs')
const path = require('node:path')
const source = path.resolve('node_modules/playroom-theme')
for (const file of ['LICENSE', 'fonts', 'dist/Tailwind-LICENSE.txt',
  'dist/playroom.css', 'dist/elements.css', 'dist/collection.css', 'dist/direction.css',
  'dist/stage.css', 'dist/elements.js', 'dist/collection.js', 'dist/progress.js']) {
  fs.cpSync(path.join(source, file), path.join('assets', file), {recursive: true})
}
