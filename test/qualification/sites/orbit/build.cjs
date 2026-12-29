const { cpSync, mkdirSync } = require('node:fs');
const source = 'node_modules/playroom-theme/';
mkdirSync('dist', { recursive: true });
for (const asset of ['playroom.css', 'elements.css', 'connected.css', 'path.css', 'progress.js', 'question.js', 'links.js', 'elements.js', 'Tailwind-LICENSE.txt']) {
  cpSync(source + 'dist/' + asset, 'dist/' + asset);
}
cpSync(source + 'fonts', 'fonts', { recursive: true });
cpSync(source + 'LICENSE', 'Playroom-LICENSE.txt');
