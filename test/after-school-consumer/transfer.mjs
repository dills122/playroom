// Estimate a cold visit from the files linked by each home page, one gzip stream per URL.
// Run from the repository root with two site roots and two installed package paths.
import { readFileSync } from 'node:fs'
import { dirname, resolve, sep } from 'node:path'
import { gzipSync } from 'node:zlib'

const [before, oldPackage, current = '.', newPackage = '.'] = process.argv.slice(2)
if (!oldPackage) throw Error('Expected <previous site root> <previous package root> [site root] [package root]')
function measure(site, pkg, id) {
  const page = resolve(site, 'after-school', id, 'index.html')
  const html = readFileSync(page, 'utf8')
  const sizes = { html: gzipSync(html).length, library: 0, site: 0 }
  const scripts = new Set()
  for (const [, url] of html.matchAll(/<(?:link|script)\b[^>]*?\b(?:src|href)=["']([^"'?#]+\.(?:css|m?js))["']/gi)) {
    const path = resolve(dirname(page), url)
    const lib = path.startsWith(resolve(site, 'dist') + sep)
    const filename = lib ? resolve(pkg, path.slice(resolve(site).length + 1)) : path
    if (scripts.has(filename)) continue
    scripts.add(filename)
    // Each generated registration bundle consists of named package imports.
    const registrations = path.startsWith(resolve(site, 'after-school', 'registrations') + sep)
    sizes[lib || registrations ? 'library' : 'site'] += gzipSync(readFileSync(filename)).length
  }
  return { ...sizes, total: sizes.html + sizes.library + sizes.site }
}
const results = {}
for (const id of ['sector-v', 'barbie', 'kids-wb', 'nick', 'playhouse', 'fffbi']) {
  results[id] = { before: measure(before, oldPackage, id), after: measure(current, newPackage, id) }
}
console.log(JSON.stringify(results, null, 2))
