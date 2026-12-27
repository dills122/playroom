// Compare site-specific styles and scripts separately from the shared distribution.
const { execFileSync } = require('node:child_process')
const { readFileSync } = require('node:fs')
const { gzipSync } = require('node:zlib')
const { transform } = require('lightningcss')

const baseline =
  process.argv.slice(2).find((arg) => !arg.startsWith('--')) ||
  (process.argv.includes('--original-three') || process.argv.includes('--v04')
    ? '30b0ec3ccfc7aff1bd9123cbca0d36f2cec0d596'
    : process.argv.includes('--v05')
    ? '39ae0c6f336dc0420225f8388f46b894fefc63a3'
    : process.argv.includes('--v06')
    ? 'ccf08b2ebd3dbc8004f143f432e73e34d3f25178'
    : process.argv.includes('--v07')
    ? '05b83a2ac7ae4d2419bf8e4e1d7f63b84283e74c'
    : process.argv.includes('--v08')
    ? '75bf459d4f52707f0ca1dd7e664dd79dda5b66d6'
    : !process.argv.includes('--v09') ? 'a33e6980ca71e2210b1ce534d018ef9dee11e956'
    : '334398f920b16332e5b70a46d6b7e940b848fe79')
const allFiles = [
  'web/rush/index.html',
  'web/isles/index.html',
  'examples/quilt/index.html',
  'web/buddy/index.html',
  'web/zap/index.html',
  'web/index.html',
]
const files = process.argv.includes('--original-three')
  ? allFiles.slice(0, 3)
  : process.argv.includes('--v04')
  ? allFiles
  : process.argv.includes('--v05')
  ? [
      'adventures/maplewood/index.html',
      'adventures/lab/index.html',
      'examples/tidepool/index.html',
      'web/rush/index.html',
      'web/buddy/index.html',
      'web/vault/index.html',
    ]
  : process.argv.includes('--v06')
  ? [
      'web/vault',
      'web/rush',
      'web/isles',
      'web/fizz',
      'examples/tidepool',
      'examples/space',
      'gallery',
    ].map((folder) => folder + '/index.html')
  : !process.argv.includes('--v07') && !process.argv.includes('--v08')
  ? [
      'capsule/stars',
      'capsule/rail',
      'capsule/blink',
      'capsule/show',
      'capsule/stick',
      'capsule/orbit',
      'gallery',
    ].map((folder) => folder + '/index.html')
  : !process.argv.includes('--v07')
  ? [
      'adventures/saturday',
      'adventures/workshop',
      'adventures/moonbeam',
      'adventures/planet',
      'adventures/maplewood',
      'web/isles',
      'gallery',
    ].map((folder) => folder + '/index.html')
  : [
      'web/rush',
      'web/zap',
      'examples/library',
      'adventures/lab',
      'adventures/planet',
      'examples/train',
      'gallery',
    ].map((folder) => folder + '/index.html')
const read = (path, rev) =>
  rev
    ? execFileSync('git', ['show', rev + ':' + path], { encoding: 'utf8' })
    : readFileSync(path, 'utf8')

const { dirname, join } = require('node:path').posix
const minJS = (code) =>
  Buffer.byteLength(
    require('esbuild').transformSync(code, {
      minify: true,
      target: 'es2020',
      legalComments: 'none',
      charset: 'utf8',
    }).code
  )

function measure(path, rev, resources) {
  const html = read(path, rev)
  const pageFiles = new Set()
  for (const [, url] of html.matchAll(
    /<(?:link|script)\b[^>]*?(?:href|src)="([^"]+\.(?:css|js))"/gi
  )) {
    const file = join(dirname(path), url)
    // Unchanged base64 illustration atlas, accounted for as media.
    if (file !== 'web/art/stickers.js') {
      resources.add(file)
      pageFiles.add(file)
    }
  }
  const scripts = [...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(
    (m) => m[1]
  )
  const sheets = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1])
  // The gallery keeps its own styles and behavior in external files.
  // Count those as custom code. Catalog data is counted in the total download.
  if (path === 'gallery/index.html') {
    scripts.push(read('gallery/gallery.js', rev))
    sheets.push(read('gallery/gallery.css', rev))
  }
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
    js: scripts.reduce((total, code) => total + minJS(code), 0),
    html: Buffer.byteLength(html),
    gzipHtml: gzipSync(html).length,
    coldGzip: [...pageFiles].reduce(
      (total, file) => total + gzipSync(read(file, rev)).length,
      gzipSync(html).length
    ),
  }
}
function snapshot(rev) {
  const resources = new Set()
  const metrics = Object.fromEntries(files.map((file) => [file, measure(file, rev, resources)]))
  const totals = Object.fromEntries(
    Object.keys(metrics[files[0]]).map((key) => [
      key,
      files.reduce((n, path) => n + metrics[path][key], 0),
    ])
  )
  delete totals.coldGzip
  const shared = {}
  for (const path of resources) {
    const contents = read(path, rev)
    shared[path] = {
      bytes: Buffer.byteLength(contents),
      gzip: gzipSync(contents).length,
      ...(path.endsWith('.js') && { js: minJS(contents) }),
    }
  }
  const gzipHtmlAndCode =
    totals.gzipHtml + Object.values(shared).reduce((sum, item) => sum + item.gzip, 0)
  const minifiedJSWithShared =
    totals.js +
    Object.entries(shared).reduce(
      (sum, [name, item]) => sum + (name === 'gallery/gallery.js' ? 0 : item.js ?? 0),
      0
    )
  return { metrics, totals, shared, minifiedJSWithShared, gzipHtmlAndCode }
}
const before = snapshot(baseline),
  after = snapshot()
if (files.includes('gallery/index.html')) {
  // A separate install budget. The demos can also link individual finishes.
  after.collectionGzip = ['collection.css', 'collection.js', 'materials.css'].reduce(
    (bytes, name) => bytes + gzipSync(read('dist/' + name)).length,
    0
  )
}
if (files.includes('web/zap/index.html') && files.includes('gallery/index.html')) {
  // Isolate the contribution of moving the two old text arrays into HTML templates.
  before.storyArraysJS = ['web/zap/index.html', 'examples/library/index.html'].reduce(
    (total, path) => {
      const script = read(path, baseline).split('<script>').at(-1).split('</script>')[0]
      return (
        total +
        minJS(script) -
        minJS(script.replace(/const (shows|stories) = \[[\s\S]*?\n      \]/, 'const $1 = []'))
      )
    },
    0
  )
  after.showtimeGzip = [
    'stage.css',
    'composition.css',
    'showtime.js',
    ...['glass', 'metal', 'rubber', 'velvet'].map((m) => 'materials/' + m + '.css'),
  ].reduce((n, f) => n + gzipSync(read('dist/' + f)).length, 0)
}
const savings = Object.fromEntries(
  ['declarations', 'css', 'js'].map((key) => {
    const saved = before.totals[key] - after.totals[key]
    return [key, { saved, percent: +((saved * 100) / before.totals[key]).toFixed(1) }]
  })
)
console.log(JSON.stringify({ baseline, before, after, savings }, null, 2))
