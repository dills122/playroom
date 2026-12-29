const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { completion } = require('../editor/vscode/context.js')
const { inspect, css, registration } = require('../editor/vscode/imports.js')
const catalog = require('../catalog.json')
const pkg = require('../package.json')
const library = require('../docs/components/library.js')
const { recipeFiles } = require('../showcase/recipes.js')

test('class suggestions, theme variables and real subpaths stay synchronized', () => {
  assert.equal(catalog.version, pkg.version)
  assert.deepEqual(Object.keys(catalog.guides), Object.keys(library))
  for (const [id, entry] of Object.entries(library)) {
    assert.deepEqual(
      catalog.guides[id].css,
      recipeFiles(id, entry).filter((f) => f.endsWith('.css'))
    )
  }
  for (const [name, { guide, style }] of Object.entries(catalog.classes)) {
    assert.ok(catalog.guides[guide]?.description, name)
    assert.ok(catalog.styles.includes(style), name)
    assert.match(
      readFileSync(pkg.exports['./' + style], 'utf8'),
      new RegExp('\\.' + name + '(?![\\w-])')
    )
  }
  assert.ok(catalog.tokens.includes('--pr-primary'))
  assert.ok(catalog.overrides['--pr-nav-active'].includes('playroom.css'))
  assert.ok(catalog.overrides['--pr-window-edge']?.includes('playroom.css'))
  assert.equal(catalog.classes['pr-badge'].style, 'collection.css')
  assert.equal(catalog.classes['pr-spotlight-title'].guide, 'spotlight')
  assert.equal(catalog.classes['pr-hit'], undefined)
})

test('copy the imports for a portal, without inventing imports for unknown classes', () => {
  const result = inspect(
    '<a class="pr-tile bg-pr-canvas pr-ribbon pr-ribbon"> <b className="pr-spotlight-title pr-typo">',
    catalog
  )
  assert.deepEqual(result.classes, ['pr-tile', 'pr-ribbon', 'pr-spotlight-title'])
  assert.deepEqual(result.unknown, ['pr-typo'])
  assert.equal(
    result.imports,
    '@import "playroom-theme";\n@import "playroom-theme/collection.css";\n@import "playroom-theme/scene.css";'
  )
  assert.equal(inspect('pr-button pr-button', catalog).imports, css([]))
  assert.equal(inspect('--pr-border font-pr-display pr-unknown', catalog).imports, '')
  assert.equal(inspect('pr-world pr-light-pad', catalog).imports, css(['world.css']))
})

test('only suggest components inside literal class attributes', () => {
  for (const value of [
    '<a class="pr-',
    "<div className='flex pr-",
    '<a class:list={["pr-',
    '<a className={`pr-',
  ])
    assert.deepEqual(completion(value), { kind: 'class', prefix: 'pr-' })
  for (const value of ['<a title="pr-', '<a class="bg-pr-', '<span>pr-', 'data-class="pr-'])
    assert.equal(completion(value), undefined)
  assert.equal(completion('background: var(--pr-').kind, 'token')
  assert.equal(completion('@import "playroom-theme/materials/').kind, 'style')
  assert.equal(completion('data-playroom="').kind, 'theme')
})

test('script subpaths register the same functions exposed by their declarations', () => {
  const vm = require('node:vm')
  const scope = {}
  for (const name of [
    'sequence',
    'activity',
    'guide',
    'viewport',
    'composition',
    'atlas',
    'question',
  ]) {
    const file = pkg.exports['./' + name + '.js']
    assert.ok(pkg.exports['./' + name])
    vm.runInNewContext(readFileSync(file, 'utf8'), scope)
    assert.equal(typeof scope.Playroom[name], 'function')
  }
})

test('tag lookup, editor text and the example use the same behavior and imports', () => {
  const declarations = require('../custom-elements.json').modules[0].declarations
  for (const id of ['connected', 'picker', 'sequence']) {
    const tag = 'pr-' + id
    const spec = catalog.elements[tag]
    assert.equal(spec.guide, id)
    assert.ok(library[id].render().includes('<' + tag))
    const declaration = declarations.find(item => item.tagName === tag)
    assert.ok(declaration.description.startsWith(library[id].use))
    const result = inspect(tag, catalog)
    assert.deepEqual(result, inspect('<' + tag + '>', catalog))
    assert.deepEqual(result.unknown, [])
    assert.deepEqual(result.elements, [tag])
    assert.deepEqual(new Set(result.styles), new Set(catalog.guides[id].css))
  }
  assert.deepEqual(inspect('pr-button', catalog).elements, [])
  assert.deepEqual(inspect('.pr-picker', catalog).unknown, ['pr-picker'])
  const source = '<pr-picker class="pr-picker"></pr-picker><script>' +
    'document.querySelector("pr-picker").addEventListener("pr-ready", refresh)</script>'
  assert.deepEqual(inspect(source, catalog).unknown, ['pr-picker'])
  assert.deepEqual(inspect(source.replace(' class="pr-picker"', ''), catalog).unknown, [])
})

test('every suggested registration exists in the public elements module', async () => {
  const api = await import('../dist/elements.mjs')
  for (const tag of Object.keys(catalog.elements)) {
    const source = registration([tag])
    const name = source.match(/import { (\w+) }/)[1]
    assert.equal(typeof api[name], 'function', tag)
    assert.ok(source.endsWith(name + '()'))
    const spec = catalog.elements[tag]
    if (spec.binding && tag !== 'pr-' + spec.guide) {
      assert.ok(spec.description, tag + ' needs its own editor description')
      assert.notEqual(spec.description, catalog.guides[spec.guide].description)
    }
  }
  assert.equal(registration([]), '')
})
