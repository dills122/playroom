const fs = require('node:fs')
const pkg = 'node_modules/playroom-theme'
fs.mkdirSync('dist', {recursive:true})
for (const filename of ['playroom.css','elements.css','studio.css','stage.css','elements.js','links.js','Tailwind-LICENSE.txt']) {
  fs.copyFileSync(pkg + '/dist/' + filename, 'dist/' + filename)
}
fs.cpSync(pkg + '/fonts', 'fonts', {recursive:true})
fs.copyFileSync(pkg + '/LICENSE', 'dist/Playroom-LICENSE.txt')
