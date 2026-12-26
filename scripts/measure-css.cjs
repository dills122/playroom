// Compare authored styles independently from the cost of the shared distribution.
const { execFileSync } = require('node:child_process')
const { readFileSync } = require('node:fs')
const { gzipSync } = require('node:zlib')
const { transform } = require('lightningcss')

const baseline = process.argv[2] || 'a4400fe1bb56bc6a1140424f9d1faf083600242c'
const files = ['web/rush/index.html', 'web/isles/index.html', 'examples/quilt/index.html']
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
  return { metrics, totals, shared }
}
const before = snapshot(baseline),
  after = snapshot()
console.log(JSON.stringify({ baseline, before, after }, null, 2))
