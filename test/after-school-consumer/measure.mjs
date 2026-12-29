// From the repo root, run node test/after-school-consumer/measure.mjs [previous-tag].
// Compare raw author files and use the same minifier on both sets as a formatting check.
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { transformSync } from 'esbuild'

const before = process.argv[2] || 'v0.17.0'
const sites = ['sector-v', 'barbie', 'kids-wb', 'nick', 'playhouse', 'fffbi']
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })
const tag = git('rev-parse', '--verify', '--end-of-options', before + '^{commit}').trim()

function measure(files, read) {
  const sizes = { pages: 0, css: 0, js: 0, html: 0, minCss: 0, minJs: 0, gridTemplates: 0 }
  for (const file of files) {
    const ext = file.split('.').pop()
    if (!['html', 'css', 'js', 'mjs'].includes(ext)) continue
    const loader = ext === 'mjs' ? 'js' : ext
    const source = read(file)
    sizes[loader] += Buffer.byteLength(source)
    if (loader === 'html') {
      sizes.pages++
    } else {
      if (loader === 'css') {
        const styles = source.replace(/\/\*[\s\S]*?\*\//g, '')
        sizes.gridTemplates += (styles.match(/\bgrid-template(?:-columns|-rows|-areas)?\s*:/gi) || []).length
      }
      const result = transformSync(source, { loader, minify: true, logLevel: 'silent' })
      sizes[loader === 'js' ? 'minJs' : 'minCss'] += Buffer.byteLength(result.code)
    }
  }
  return sizes
}

const results = {}
for (const id of sites) {
  const dir = 'after-school/' + id + '/'
  const old = git('ls-tree', '-r', '--name-only', tag, '--', dir).trim().split('\n')
  const current = readdirSync(dir, { recursive: true })
  // Keep reusable artwork separate so extracting inline SVG cannot masquerade as a library gain.
  const art = /\.(svg|avif|webp|png|jpe?g|gif|mp3|wav|woff2?)$/i
  const previousAssets = git('ls-tree', '-rl', tag, '--', dir).split('\n')
    .filter(line => art.test(line)).reduce((n, line) => n + Number(line.split(/\s+/)[3]), 0)
  const currentAssets = current.filter(file => art.test(file))
    .reduce((n, file) => n + statSync(dir + file).size, 0)
  results[id] = {
    before: { ...measure(old, (file) => git('show', tag + ':' + file)), assets: previousAssets },
    after: { ...measure(current, (file) => readFileSync(dir + file, 'utf8')), assets: currentAssets },
  }
}
console.log(JSON.stringify({ tag, results }, null, 2))
