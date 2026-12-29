// Keep published site facts in the static HTML as well as the shared navigation.
const { readFileSync, writeFileSync } = require('node:fs')
const { version } = require('../package.json')
const { presets, guides } = require('../catalog.json')
const demos = require('../gallery/catalog.js')

for (const path of ['index.html', 'showcase/index.html', 'docs/site.js']) {
  const previous = readFileSync(path, 'utf8')
  const current = previous
    .replace(/\d+(?= (?:working demo sites|interactive demos|working demos|demos ›))/g, demos.length)
    .replace(/\d+(?= palettes)/g, presets.length)
    .replace(/\d+(?= component guides)/g, Object.keys(guides).length)
    .replace(/(?<=Playroom v|class="pr-chip">v|const version = ')\d+\.\d+\.\d+/g, version)
  if (current !== previous) writeFileSync(path, current)
}
