const { test } = require('node:test')
const assert = require('node:assert/strict')
const { catalog } = require('../src/collection.js')

test('searchFields restricts matching while ranking, favorites and rendering keep the original rows', () => {
  const items = [
    { id: 'bird', title: 'A Fox’s Tale', tags: ['woods'], url: 'owl.html', answer: 'peach' },
    { id: 'cat', title: 'Fox’s', tags: ['trails'], url: 'cat.html', answer: 'plum' },
    { id: 'bee', title: 'Lake', tags: ['foxs'], url: 'bee.html', answer: 'honey' },
  ]
  const all = catalog(items)
  const rendered = []
  const titles = catalog(items, {
    searchFields: ['title'], rankBy: 'title', saved: new Set(['bird']),
    list: { getRootNode: () => ({}), replaceChildren() {} },
    render(item) { rendered.push(item); return item.title },
  })
  for (const query of ['bird', 'html', 'peach', 'woods']) {
    assert.ok(all.update({ query }).length)
    assert.deepEqual(titles.update({ query }), [])
  }
  assert.deepEqual(titles.update({ query: "fox's" }), [items[1], items[0]])
  assert.equal(rendered[0], items[1])
  assert.equal(titles.update({ query: 'foxs', onlySaved: true })[0], items[0])
  const tagged = catalog(items, { searchFields: ['title', 'tags'], plurals: true })
  assert.deepEqual(tagged.update({ query: 'trail foxs' }), [items[1]])
  assert.deepEqual(catalog(items, { searchFields: [] }).update({ query: 'lake' }), [])
  assert.deepEqual(catalog(items, { searchFields: [] }).update(), items)
})

test('pageshow reconciles only changed, unmasked fields on the next task and cancels on destroy', async () => {
  const view = new EventTarget()
  const field = () => Object.assign(new EventTarget(), { ownerDocument: { defaultView: view }, value: '' })
  const search = field(), sort = field(), type = field(), phone = field()
  Object.assign(phone, { type: 'checkbox', checked: false, value: 'yes' })
  const items = [
    { title: 'Owl', type: 'bird', phone: 'yes' },
    { title: 'Crow', type: 'bird' },
    { title: 'Cat', type: 'pet' },
  ]
  let draws = 0
  const options = { search, sort, filters: { type, phone }, change() { draws++ } }
  const list = catalog(items, { ...options, restoreOnShow: true })
  const plain = catalog(items, options)
  const show = () => view.dispatchEvent(new Event('pageshow'))
  const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
  list.update()
  plain.update()
  show()
  show()
  type.value = 'bird'
  sort.value = 'title'
  await tick()
  assert.deepEqual(list.visible, [items[1], items[0]])
  assert.deepEqual(plain.visible, items)
  assert.equal(draws, 3)
  list.update({ query: 'o', where: { type: 'bird' }, order: 'title' })
  search.value = 'cat'
  type.value = 'pet'
  sort.value = ''
  show()
  await tick()
  assert.equal(draws, 4)
  phone.checked = true
  show()
  await tick()
  assert.deepEqual(list.visible, [items[0]])
  assert.equal(draws, 5)
  show()
  phone.checked = false
  type.value = search.value = ''
  list.update()
  await tick()
  assert.deepEqual(list.visible, items)
  assert.equal(draws, 6)
  show()
  search.value = 'owl'
  list.destroy()
  plain.destroy()
  show()
  search.dispatchEvent(new Event('input'))
  await tick()
  assert.equal(draws, 6)
})
