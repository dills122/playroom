const test = require('node:test')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { readFileSync } = require('node:fs')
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
  theme.apply(root, 'garden', { gold: '#fca', depth: '0px' })
  assert.equal(values.get('--pr-gold'), '#fca')
  assert.throws(() => theme.apply(root, 'shelf', { radius: '-1px' }), TypeError)
  assert.throws(() => theme.apply(root, 'shelf', { ink: 'url(x)' }), TypeError)
  assert.throws(() => theme.apply(root, 'a"]'), TypeError)
  assert.equal(root.dataset.playroom, 'garden')
  theme.apply(root, 'arcade')
  assert.deepEqual([...values], [['--custom', 'abc']])
})

test('all editable properties have a scoped default', () => {
  const css = readFileSync('src/tokens.css', 'utf8').split('}')[0]
  for (const key of [...theme.colors, ...theme.dimensions]) {
    assert.ok(css.includes('--pr-' + key + ':'), key)
  }
})

test('archive contains all entry points, fonts and notices', () => {
  const [pkg] = JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json']))
  const paths = new Set(pkg.files.map((file) => file.path))
  const entries = Object.values(require('../package.json').exports).map((p) => p.slice(2))
  const fonts = [...readFileSync('dist/playroom.css', 'utf8').matchAll(/fonts\/[\w-]+\.woff2/g)].map(
    (match) => match[0]
  )
  assert.equal(fonts.length, 3)
  for (const file of [
    ...entries,
    ...fonts,
    'fonts/fredoka-OFL.txt',
    'fonts/nunito-OFL.txt',
    'dist/Tailwind-LICENSE.txt',
    'showcase/index.html',
    'example.html',
  ]) {
    assert.ok(paths.has(file), file)
  }
  assert.ok(![...paths].some((path) => /^(examples|web|test|\.github|node_modules)\//.test(path)))
})
