// Index authored templates, including pages reached after leaving the homepage.
// Skip generated bundles, dependency directories and preview-only runtime files.
const { readFileSync, readdirSync } = require('node:fs')
const { dirname, join } = require('node:path')
function markup(dir) {
  return readdirSync(dir, { recursive: true })
    .filter((file) => /\.(html|astro|tsx?|vue|js)$/.test(file) && !file.startsWith('playroom/'))
    .sort()
    .map((file) => readFileSync(join(dir, file), 'utf8'))
    .join('\n')
}
module.exports = function sourceFor(demo) {
  if (demo.collection === 'After School' || demo.id === 'field-notes')
    return markup(dirname(demo.path))
  if (demo.collection !== 'Complete sites') return readFileSync(demo.path, 'utf8')
  const dir = join('test/sites', demo.id)
  if (demo.id === 'sprung-floor') return markup(join(dir, 'site'))
  const pages = readdirSync(dir).filter((f) => f.endsWith('.html')).sort()
  return [...pages.map((page) => readFileSync(join(dir, page), 'utf8')), markup(join(dir, 'src'))].join('\n')
}
