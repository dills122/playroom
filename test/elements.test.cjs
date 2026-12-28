const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const catalog = require('../catalog.json')
const pkg = require('../package.json')
const elements = require('../custom-elements.json')

test('every public class has an element, a style owner and an editor definition', async () => {
  const api = await import('playroom-theme/elements')
  assert.equal(globalThis.customElements, undefined)
  api.definePlayroom()
  assert.throws(() => api.definePlayroom('pr-fake'), TypeError)
  const tags = Object.keys(catalog.elements)
  assert.deepEqual(
    elements.modules[0].declarations.map((d) => d.tagName),
    tags
  )
  assert.deepEqual(
    elements.modules[0].exports.map((e) => e.name),
    tags
  )
  for (const tag of Object.keys(catalog.classes)) assert.ok(catalog.elements[tag], tag)
  for (const [tag, spec] of Object.entries(catalog.elements)) {
    assert.ok(catalog.guides[spec.guide], tag)
    assert.ok(pkg.exports['./' + spec.style], tag)
    const fn =
      'define' +
      tag
        .slice(3)
        .split('-')
        .map((s) => s[0].toUpperCase() + s.slice(1))
        .join('')
    assert.equal(api[fn](), undefined, fn)
  }
  for (const [mod, fn] of [
    ['playroom', 'picker'],
    ['progress', 'saveSlot'],
    ['collection', 'catalog'],
  ]) {
    for (const suffix of ['', '.js'])
      assert.equal(typeof (await import('playroom-theme/' + mod + suffix))[fn], 'function')
  }
})
test('all CSS variables have a discoverable role and each theme token is used', () => {
  const properties = Object.keys(catalog.overrides)
  const runtime = Object.keys(catalog.runtimeProperties)
  const known = new Set([...catalog.tokens, ...properties, ...runtime])
  assert.equal(known.size, catalog.tokens.length + properties.length + runtime.length)
  const used = new Set()
  for (const file of fs.readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.css'))) {
    const source = fs.readFileSync('src/' + file, 'utf8')
    for (const [, name] of source.matchAll(/var\((--pr-[\w-]+)/g)) {
      assert.ok(known.has(name), file + ' ' + name)
      used.add(name)
    }
  }
  for (const name of catalog.tokens) assert.ok(used.has(name), name)
  assert.ok(catalog.utilities.includes('gap-4'))
  assert.ok(catalog.tones.includes('danger'))
  assert.ok(catalog.presets.includes('midnight'))
  assert.equal(catalog.utilities.includes('gap-8'), false)
})
test('copy imports and completions understand element and attribute syntax', () => {
  const { inspect } = require('../editor/vscode/imports.js')
  const { completion } = require('../editor/vscode/context.js')
  assert.deepEqual(inspect('<pr-toast><pr-button>Save</pr-button></pr-toast>', catalog).styles, [
    'playroom.css',
    'elements.css',
    'studio.css',
  ])
  assert.deepEqual(completion('<pr-to'), { kind: 'element', prefix: 'pr-to' })
  assert.deepEqual(completion('<pr-picture pre'), {
    kind: 'attribute',
    prefix: 'pre',
    tag: 'pr-picture',
  })
  assert.deepEqual(completion('<pr-chip tone="m'), { kind: 'tone', prefix: 'm' })
})
