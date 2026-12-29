// Keep published site facts in the static HTML as well as the shared navigation.
const { readFileSync, writeFileSync } = require('node:fs')
const { version } = require('../package.json')
const { presets, guides } = require('../catalog.json')
const demos = require('../gallery/catalog.js')

// A real table of links is available before scripts load and with scripting off.
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const staticList = [
  '<!-- catalog:start -->',
  ...[...new Set(demos.map((demo) => demo.collection))].flatMap((group) => [
    '        <h3 class="pr-heading">' + escape(group) + '</h3>',
    '        <ul>',
    ...demos.filter((demo) => demo.collection === group).map((demo) =>
      '          <li><a href="../' + escape(demo.path) + '">' + escape(demo.name) + '</a></li>'),
    '        </ul>',
  ]),
  '        <!-- catalog:end -->',
].join('\n')

for (const path of [
  'index.html', 'showcase/index.html', 'docs/site.js', 'gallery/index.html', 'sites/index.html',
  'README.md', 'docs/gallery-and-development.md', 'docs/design-recipes.md',
  'designer/index.html', 'designer/studio.js', 'docs/research/layout-lab/index.html', 'docs/research/layout-lab/studio.js',
]) {
  const previous = readFileSync(path, 'utf8')
  const current = previous
    .replace(/\d+(?= (?:working demo sites|interactive demos|working demos|demos ›))/g, demos.length)
    .replace(/(?<=Browse )\d+(?= examples)/g, demos.length)
    .replace(/\d+(?= sites and demos\b)/g, demos.length)
    .replace(/(?<=All examples <span>)\d+/g, demos.length)
    .replace(/\d+(?= palettes)/g, presets.length)
    .replace(/\d+(?= component guides)/g, Object.keys(guides).length)
    .replace(/(?<=playroom-theme@|Playroom v|class="pr-chip">v|const version = ')\d+\.\d+\.\d+/g, version)
  const output = path === 'gallery/index.html'
    ? current.replace(/<!-- catalog:start -->[\s\S]*?<!-- catalog:end -->/, staticList)
    : current
  if (output !== previous) writeFileSync(path, output)
}
