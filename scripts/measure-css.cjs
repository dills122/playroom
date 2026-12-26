// Compare authored styles independently from the cost of the shared distribution.
const { execFileSync } = require('node:child_process')
const { readFileSync } = require('node:fs')
const { gzipSync } = require('node:zlib')
const { transform } = require('lightningcss')

const baseline =
  process.argv.slice(2).find((arg) => !arg.startsWith('--')) ||
  '1322af9cb6a048c76570cd4be03741266c6b6709'
const allFiles = [
  'web/rush/index.html',
  'web/isles/index.html',
  'examples/quilt/index.html',
  'web/buddy/index.html',
  'web/zap/index.html',
  'web/index.html',
]
const files = process.argv.includes('--original-three') ? allFiles.slice(0, 3) : allFiles
const read = (path, rev) =>
  rev
    ? execFileSync('git', ['show', rev + ':' + path], { encoding: 'utf8' })
    : readFileSync(path, 'utf8')

function measure(path, rev) {
  const html = read(path, rev)
  const sheets = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1])
  const inline = [...html.matchAll(/\sstyle=(['"])(.*?)\1/gi)].map((m) => '.inline{' + m[2] + '}')
  let declarations = 0
  const { code } = transform({
    filename: path,
    code: Buffer.from([...sheets, ...inline].join('\n')),
    minify: true,
    visitor: {
      Declaration() {
        declarations++
      },
    },
  })
  return {
    declarations,
    css: code.length,
    html: Buffer.byteLength(html),
    gzipHtml: gzipSync(html).length,
  }
}
function snapshot(rev) {
  const metrics = Object.fromEntries(files.map((file) => [file, measure(file, rev)]))
  const totals = Object.fromEntries(
    Object.keys(metrics[files[0]]).map((key) => [
      key,
      files.reduce((n, path) => n + metrics[path][key], 0),
    ])
  )
  const shared = {}
  for (const path of ['dist/playroom.css', 'examples/examples.css', 'web/web.css']) {
    const contents = read(path, rev)
    shared[path] = { bytes: Buffer.byteLength(contents), gzip: gzipSync(contents).length }
  }
  const gzipHtmlAndStyles =
    totals.gzipHtml + Object.values(shared).reduce((sum, item) => sum + item.gzip, 0)
  return { metrics, totals, shared, gzipHtmlAndStyles }
}
const before = snapshot(baseline),
  after = snapshot()
const savings = Object.fromEntries(
  ['declarations', 'css'].map((key) => {
    const saved = before.totals[key] - after.totals[key]
    return [key, { saved, percent: +((saved * 100) / before.totals[key]).toFixed(1) }]
  })
)
console.log(JSON.stringify({ baseline, before, after, savings }, null, 2))
