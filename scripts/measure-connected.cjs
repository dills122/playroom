// Count the code removed from the six sketches. Include the change in their
// shared viewer, then report drawing/project data and the optional runtime separately.
const { execFileSync } = require('node:child_process')
const { readFileSync } = require('node:fs')
const { gzipSync } = require('node:zlib')
const old = (file) =>
  execFileSync('git', ['show', 'v0.12.1:wireframes/' + file], { encoding: 'utf8' })
const current = (file) => readFileSync('wireframes/' + file, 'utf8')
const bytes = (s) => Buffer.byteLength(s)
const sum = (ns) => ns.reduce((a, b) => a + b, 0)
const change = (files) => sum(files.map((f) => bytes(old(f)) - bytes(current(f))))
const builders = ['originals.js', 'routes.js', 'creatures.js', 'machines.js']
const css = old('pages.css').split('\n')
const selected = css.filter((_, i) =>
  [
    [413, 493],
    [580, 625],
    [646, 649],
  ].some(([start, end]) => i + 1 >= start && i + 1 <= end)
)
const script = current('starters.js')
const json = script.slice(script.indexOf('{'))
if (Object.keys(JSON.parse(json)).length !== 6) throw Error('Expected six data-only projects')
const baseline = { js: change(builders), css: bytes(selected.join('\n') + '\n') }
const savings = {
  js: baseline.js + change(['viewer.js']) - bytes(script.slice(0, script.indexOf('{'))),
  css: change(['pages.css']),
}
for (const k of ['js', 'css']) {
  console.log(
    k,
    baseline[k],
    'bytes original,',
    baseline[k] - savings[k],
    'bytes net custom code remaining,',
    savings[k],
    'saved',
    Math.round((savings[k] * 1000) / baseline[k]) / 10 + '%'
  )
}
console.log('Starter data incl. SVG', bytes(json), 'raw,', gzipSync(json).length, 'gzip bytes')
const runtime = ['connected.js', 'connected.css'].map((f) => readFileSync('dist/' + f))
console.log(
  'Optional runtime',
  sum(runtime.map((b) => b.length)),
  'raw,',
  sum(runtime.map((b) => gzipSync(b).length)),
  'gzip bytes'
)
const affected = [...builders, 'viewer.js', 'pages.css']
const sizes = (read) => sum(affected.map((f) => gzipSync(read(f)).length))
console.log(
  'Affected wireframe code and styles plus data and new runtime, gzip',
  sizes(old),
  '→',
  sizes(current) + gzipSync(script).length + sum(runtime.map((b) => gzipSync(b).length))
)
