const test = require('node:test')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { readFileSync } = require('node:fs')
const { gzipSync } = require('node:zlib')
const theme = require('../theme.js')

test('switching palettes clears only managed overrides', () => {
  const values = new Map([['--custom', 'abc']])
  const root = {
    dataset: {},
    style: {
      setProperty: (k, v) => values.set(k, v),
      removeProperty: (k) => values.delete(k),
    },
  }
  theme.apply(root, 'garden', { gold: '#fca', depth: '0px', primary: '#abcdef' })
  assert.equal(values.get('--pr-gold'), '#fca')
  assert.equal(values.get('--pr-primary'), '#abcdef')
  assert.throws(() => theme.apply(root, 'shelf', { radius: '-1px' }), TypeError)
  assert.throws(() => theme.apply(root, 'shelf', { ink: 'url(x)' }), TypeError)
  assert.throws(() => theme.apply(root, 'shelf', { secondary: '0px' }), TypeError)
  assert.throws(() => theme.apply(root, 'a"]'), TypeError)
  assert.equal(root.dataset.playroom, 'garden')
  theme.apply(root, 'arcade')
  assert.deepEqual([...values], [['--custom', 'abc']])
})

test('theme settings are independent, round-trip to markup and reject partial invalid changes', () => {
  const root = { dataset: { playroom: 'custom', depth: 'flat', unrelated: 'ignore' } }
  assert.equal(theme.configure(root, { shape: 'soft', density: 'comfortable' }), root)
  assert.throws(() => theme.configure(root, { shape: 'square', depth: 'glossy' }), TypeError)
  assert.throws(() => theme.configure(root, { constructor: 'pixel' }), TypeError)
  assert.throws(() => theme.attributes({ dataset: {} }), TypeError)
  assert.equal(theme.attributes(root), 'data-playroom="custom" data-shape="soft" data-depth="flat"')
  assert.equal(root.dataset.unrelated, 'ignore')
})

test('all editable properties have a scoped default', () => {
  const css = readFileSync('src/tokens.css', 'utf8').split('}')[0]
  for (const key of [...theme.colors, ...theme.roles, ...theme.dimensions]) {
    assert.ok(css.includes('--pr-' + key + ':'), key)
  }
})

// 0.21 adds scoped motion durations, easing curves and reduced-motion defaults.
test('the standalone core theme fits in 12.375 KiB gzipped', () => {
  const bytes = gzipSync(readFileSync('dist/playroom.css')).length
  assert.ok(bytes <= 12.375 * 1024, bytes + ' gzip bytes')
})

test('the eight v0.3 modules are exported individually and in the full theme', () => {
  const exports = require('../package.json').exports
  const bundle = readFileSync('dist/playroom.css', 'utf8')
  for (const name of [
    'window',
    'section-title',
    'nav',
    'tile',
    'list-item',
    'swatch',
    'notice',
    'dialog',
  ]) {
    assert.equal(exports['./' + name + '.css'], './src/components/' + name + '.css')
    assert.ok(bundle.includes('.pr-' + name), name)
  }
})

test('public archive includes code, fonts and notices and excludes the artwork', () => {
  const manifest = require('../package.json')
  assert.equal(manifest.name, 'playroom-theme')
  assert.equal(manifest.license, 'MIT')
  assert.ok(!manifest.private)
  assert.equal(manifest.publishConfig.access, 'public')
  assert.equal(manifest.publishConfig.registry, 'https://registry.npmjs.org/')
  const [pkg] = JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json']))
  const paths = new Set(pkg.files.map((file) => file.path))
  const entries = Object.values(manifest.exports).map((p) => p.slice(2))
  const fonts = [...readFileSync('dist/playroom.css', 'utf8').matchAll(/fonts\/[\w-]+\.woff2/g)].map(
    (match) => match[0]
  )
  assert.equal(fonts.length, 4)
  for (const file of [
    ...entries,
    ...fonts,
    'fonts/fredoka-OFL.txt',
    'fonts/nunito-OFL.txt',
    'fonts/pixelify-sans-OFL.txt',
    'dist/Tailwind-LICENSE.txt',
    'LICENSE',
    'README.md',
    'ASSETS.md',
    'CHANGELOG.md',
    'COMPOSING.md',
    'example.html',
  ]) {
    assert.ok(paths.has(file), file)
  }
  for (const path of paths) {
    assert.match(path, /^(?:(?:dist|src|fonts)\/|[^/]+$)/)
    assert.doesNotMatch(path, /\.(?:svg|png|jpe?g|gif|webp|avif|mp3|ogg|wav)$/i)
    if (/\.(?:css|js|html)$/.test(path)) {
      assert.doesNotMatch(readFileSync(path, 'utf8'), /data:(?:image|audio)\//i)
    }
  }
})

test('v0.4 extras stay optional and the packaged helper works without a DOM on import', () => {
  const pkg = require('../package.json')
  const core = readFileSync('dist/playroom.css', 'utf8')
  for (const [name, selector, limit] of [
    ['scene.css', '.pr-hotspot', 1800],
    ['reactions.css', 'pr-bounce', 650],
    // 0.25 has pickers count keyed buttons inside a dialog, catalog or favorite.
    // Dynamic grid entry, redraw and optional directional skipping.
    ['playroom.js', 'Playroom', 2304],
  ]) {
    const file = './dist/' + name
    assert.equal(pkg.exports['./' + name], file)
    const content = readFileSync(file, 'utf8')
    assert.ok(content.includes(selector))
    if (name.endsWith('.css')) assert.ok(!core.includes(selector))
    assert.ok(gzipSync(content).length <= limit, name)
  }
  const api = require('../dist/playroom.js')
  assert.deepEqual(Object.keys(api).sort(), [
    'buttons',
    'grid',
    'on',
    'picker',
    'react',
    'scene',
    'stamps',
  ])
  assert.deepEqual(Object.keys(api), Object.keys(require('../src/playroom.js')))
})
