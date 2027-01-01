const { test } = require('node:test')
const assert = require('node:assert/strict')
const { gzipSync } = require('node:zlib')
const { readFileSync } = require('node:fs')
const manifest = require('../package.json')
const { collection, catalog } = require('../dist/collection.js')
const { saveSlot } = require('../dist/progress.js')

test('stable IDs survive display sorting and save slot reset without duplicate credit', () => {
  const storage = new Map()
  const slot = saveSlot(
    'demo',
    { owned: ['fox'] },
    {
      storage: {
        getItem: (k) => storage.get(k),
        setItem: (k, v) => storage.set(k, v),
        removeItem: (k) => storage.delete(k),
      },
    }
  )
  const source = ['fox', 0, 'hare']
  const events = []
  const items = collection(source, {
    owned: slot.data.owned,
    change: (id, on) => {
      events.push([id, on])
      slot.save()
    },
  })
  source.reverse()
  assert.deepEqual(items.missing, [0, 'hare'])
  assert.equal(items.add('0'), false)
  assert.equal(items.add(0), true)
  assert.equal(items.add(0), false)
  assert.equal(items.remove('hare'), false)
  assert.equal(items.toggle('fox'), true)
  assert.deepEqual(events, [
    [0, true],
    ['fox', false],
  ])
  assert.deepEqual(JSON.parse(storage.get('demo')).owned, [0])
  items.items.push('hare')
  assert.equal(items.size, 1)
  slot.reset()
  assert.deepEqual(items.items, ['fox'])
})
test('bad master IDs are rejected and strict ownership validation remains available', () => {
  for (const ids of [[1, 1], [''], [{}], [NaN], [null], [true], [1.5]])
    assert.throws(() => collection(ids), TypeError)
  assert.throws(() => collection(['fox'], { owned: ['owl'], stale: 'strict' }), RangeError)
  assert.throws(() => collection([1], { owned: [1, 1], stale: 'strict' }), RangeError)
})
test('imported lists restore only known IDs in acquisition order', () => {
  const ids = [0, 1, 2]
  assert.deepEqual(collection(ids, { initial: [1, 1, 4, '2', 0] }).items, [1, 0])
  assert.deepEqual(collection(ids, { initial: {} }).items, [])
})
test('unreadable saves stay untouched and pending changes survive a failed write and recovery', () => {
  let raw = 'bad'
  let blocked = true
  const context = { localStorage: {
    getItem: () => raw,
    setItem(key, value) {
      if (blocked) throw new Error('quota')
      raw = value
    },
  } }
  require('node:vm').runInNewContext(readFileSync('dist/collection.js', 'utf8'), context)
  const notice = { hidden: true }
  const shelf = context.Playroom.collection([1, 2, 3, 4], { key: 'slot', notice })
  assert.equal(notice.hidden, false)
  assert.ok(shelf.add(1))
  assert.equal(raw, 'bad')
  raw = '[2]'
  assert.ok(shelf.remove(2))
  assert.equal(raw, '[2]')
  assert.deepEqual([...shelf.items], [1])
  raw = '[2,3]'
  blocked = false
  assert.ok(shelf.add(4))
  assert.deepEqual(JSON.parse(raw), [3, 1, 4])
  assert.equal(notice.hidden, true)
})
test('migrate stale ownership in place by default and on refresh', () => {
  const owned = ['shell', 'sunset', 'shell']
  const shelf = collection(['shell', 'star'], { owned })
  assert.deepEqual(owned, ['shell'])
  shelf.add('star')
  assert.deepEqual(owned, ['shell', 'star'])
  owned.push('sunset', 'star')
  shelf.refresh()
  assert.deepEqual(owned, ['shell', 'star'])
})
test('collections bound to save slots merge additions and removals by stable ID', () => {
  const storage = new Map()
  const db = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, val) => storage.set(key, val),
    removeItem: (key) => storage.delete(key),
  }
  function open() {
    const slot = saveSlot('slot', { owned: [0], label: 'Club' }, { storage: db, sets: ['owned'] })
    const shelf = collection([0, 1, 2], { owned: slot.data.owned, change: slot.save })
    return { slot, shelf }
  }
  const a = open(), b = open()
  a.shelf.add(1)
  b.shelf.add(2)
  assert.deepEqual(b.shelf.items, [0, 1, 2])
  a.shelf.remove(0)
  assert.deepEqual(a.shelf.items, [1, 2])
  b.slot.data.label = 'Garden'
  assert.ok(b.slot.save())
  assert.deepEqual(b.shelf.items, [1, 2])
  assert.deepEqual(open().slot.data, { owned: [1, 2], label: 'Garden' })
  b.slot.data.owned.push(1)
  assert.equal(b.slot.save(), false)
})
test('ordered arrays report a conflict unless the field is explicitly declared a set', () => {
  let raw = null
  const db = { getItem: () => raw, setItem: (_, value) => { raw = value } }
  const a = saveSlot('route', { turns: [] }, { storage: db })
  const b = saveSlot('route', { turns: [] }, { storage: db })
  a.data.turns.push(1)
  b.data.turns.push(2)
  assert.ok(a.save())
  assert.equal(b.save(), false)
  assert.equal(b.status, 'conflict')
  assert.equal(b.data.turns[0], 2)
})
test('count rewards coexist with indexed and complete-collection rewards', () => {
  const buttons = [{ unlock: '1' }, { unlockCount: '2' }, { unlock: '*' }, { unlockCount: 'oops' }]
    .map((dataset) => ({ dataset, querySelector: () => null }))
  const shelf = collection(['a', 'b', 'c'], { rewards: { querySelectorAll: () => buttons } })
  const disabled = () => buttons.map((b) => b.disabled)
  shelf.add('a')
  shelf.add('c')
  assert.deepEqual(disabled(), [true, false, true, true])
  shelf.add('b')
  assert.deepEqual(disabled(), [false, false, false, true])
  shelf.remove('a')
  shelf.remove('c')
  assert.deepEqual(disabled(), [false, true, true, true])
})
test('numeric control values match numbers while explicit where values stay typed', () => {
  const data = [{ stars: 2 }, { stars: '2' }, { stars: [3] }, { stars: '02' }]
  const field = Object.assign(new EventTarget(), { value: '2' })
  const list = catalog(data, { filters: { stars: field } })
  assert.deepEqual(list.update(), data.slice(0, 2))
  assert.deepEqual(list.update({ where: { stars: 2 } }), [data[0]])
  assert.deepEqual(list.update({ where: { stars: '2' } }), [data[1]])
  field.value = '3'
  field.dispatchEvent(new Event('change'))
  assert.deepEqual(list.visible, [data[2]])
})
test('custom predicates support ranges and replacing rows keeps the active controls', () => {
  const price = Object.assign(new EventTarget(), { value: '2' })
  const options = {
    filters: { price },
    predicates: { price: (row, value) => row.price <= Number(value) },
  }
  const list = catalog([{ price: 3 }], options)
  assert.deepEqual(list.update(), [])
  assert.deepEqual(list.replace([{ price: 1 }, { price: 4 }]), [{ price: 1 }])
  price.value = '4'
  price.dispatchEvent(new Event('change'))
  assert.equal(list.visible.length, 2)
  list.destroy()
})
test('title ranking and English plural search are opt-in, with explicit sorting first', () => {
  const games = [
    { id: 1, title: 'Cars', tags: ['taxi'] },
    { id: 3, title: 'Red Taxi' },
    { id: 2, title: 'Taxi' },
  ]
  const list = catalog(games, { rankBy: 'title', plurals: true })
  assert.deepEqual(list.update({ query: 'taxis' }).map((r) => r.id), [2, 3, 1])
  assert.deepEqual(list.update({ query: 'taxi', order: 'id' }).map((r) => r.id), [1, 2, 3])
  assert.deepEqual(list.update(), games)
  assert.deepEqual(catalog(games).update({ query: 'taxis' }), [])
  assert.deepEqual(catalog(games).update({ query: 'taxi' }), games)
  const words = catalog([{ title: 'Story' }, { title: 'Box' }], { plurals: true })
  assert.equal(words.update({ query: 'stories' })[0].title, 'Story')
  assert.equal(words.update({ query: 'boxes' })[0].title, 'Box')
})
test('Node can import named collection helpers from the shipped browser file', async () => {
  const api = await import('playroom-theme/collection.js')
  for (const name of ['collection', 'catalog', 'inspector']) assert.equal(typeof api[name], 'function')
})
test('catalog combines search, multi-value filters, sorting and favorites without moving source records', () => {
  const data = [
    { id: 0, name: 'Zoe', tags: ['pet', 'sea'] },
    { id: 1, name: 'Ari', tags: ['sea', 'fish'] },
    { id: 2, name: 'Ace', tags: ['pet'] },
  ]
  const saved = collection([0, 1, 2], { owned: [0, 1] })
  const list = catalog(data, { saved })
  assert.deepEqual(
    list.update({ where: { tags: 'sea' }, order: 'name' }).map((d) => d.id),
    [1, 0]
  )
  assert.deepEqual(list.update({ query: '  ZO   sEA ', onlySaved: true }), [data[0]])
  assert.deepEqual(list.update({ query: 'nothing' }), [])
  assert.deepEqual(
    list.update({ order: '-id' }).map((d) => d.id),
    [2, 1, 0]
  )
  assert.deepEqual(
    list.reset().map((d) => d.id),
    [0, 1, 2]
  )
  list.destroy()
})
test('catalog search folds accents and apostrophes on both sides without stemming words', () => {
  const games = [{ name: 'Otter’s Café' }, { name: "Fox's Forest" }, { name: 'Otter' }]
  const list = catalog(games)
  assert.deepEqual(list.update({ query: " cafe  OTTER'S " }), [games[0]])
  assert.deepEqual(list.update({ query: 'otters cafe\u0301' }), [games[0]])
  assert.deepEqual(list.update({ query: 'Fóx’s' }), [games[1]])
  assert.deepEqual(list.update({ query: 'forests' }), [])
})

test('an empty category and cleared search survive a reload and reset to the authored defaults', () => {
  const games = [{ category: 'Patterns', name: 'Fin' }, { category: 'Numbers', name: 'Otter' }]
  const open = query => {
    const params = new URLSearchParams(query)
    const category = Object.assign(new EventTarget(), {
      value: 'Patterns',
      options: [{ value: 'Patterns' }, { value: '' }],
    })
    const search = Object.assign(new EventTarget(), { value: 'Fin' })
    const list = catalog(games, { filters: { category }, search, params })
    return { params, category, search, list }
  }
  const first = open('page=2')
  assert.deepEqual(first.list.update(), [games[0]])
  first.category.value = ''
  first.category.dispatchEvent(new Event('change'))
  first.search.value = ''
  first.search.dispatchEvent(new Event('input'))
  assert.deepEqual(first.list.visible, games)
  assert.equal(first.params.get('category'), '')
  assert.equal(first.params.get('search'), '')
  first.list.destroy()

  const restored = open(first.params.toString())
  assert.equal(restored.category.value, '')
  assert.equal(restored.search.value, '')
  assert.deepEqual(restored.list.update(), games)
  assert.deepEqual(restored.list.reset(), [games[0]])
  assert.equal(restored.category.value, 'Patterns')
  assert.equal(restored.search.value, 'Fin')
  assert.equal(restored.params.toString(), 'page=2')
  restored.list.destroy()
})

test('only valid URL options override a select default', () => {
  for (const [query, expected] of [
    ['', 'Patterns'],
    ['category=', 'Patterns'],
    ['category=Other', 'Patterns'],
    ['category=Numbers', 'Numbers'],
  ]) {
    const category = Object.assign(new EventTarget(), {
      value: 'Patterns',
      options: [{ value: 'Patterns' }, { value: 'Numbers' }],
    })
    const list = catalog([], { filters: { category }, params: new URLSearchParams(query) })
    assert.equal(category.value, expected, query)
    list.destroy()
  }
})

test('checkbox filters use only checked values and preserve the URL and initial state', () => {
  const games = [{ devices: ['phone', 'desktop'] }, { devices: ['desktop'] }]
  const params = new URLSearchParams('page=2')
  const box = Object.assign(new EventTarget(), { type: 'checkbox', value: 'phone', checked: false })
  const connect = () => catalog(games, { filters: { devices: box }, params })
  const list = connect()
  assert.deepEqual(list.update(), games)
  box.checked = true
  box.dispatchEvent(new Event('change'))
  assert.deepEqual(list.visible, [games[0]])
  assert.equal(params.get('devices'), 'phone')
  list.destroy()
  box.checked = false
  const restored = connect()
  assert.equal(box.checked, true)
  assert.deepEqual(restored.update(), [games[0]])
  assert.deepEqual(restored.reset(), games)
  assert.equal(box.checked, false)
  assert.equal(box.value, 'phone')
  assert.equal(params.toString(), 'page=2')
  restored.destroy()
})

test('a checkbox that starts checked can stay unchecked across a reload', () => {
  const games = [{ phone: 'yes' }, { phone: 'no' }]
  const params = new URLSearchParams()
  const box = Object.assign(new EventTarget(), { type: 'checkbox', value: 'yes', checked: true })
  const connect = () => catalog(games, { filters: { phone: box }, params })
  const list = connect()
  box.checked = false
  box.dispatchEvent(new Event('change'))
  assert.deepEqual(list.visible, games)
  assert.equal(params.get('phone'), '')
  list.destroy()
  box.checked = true
  const restored = connect()
  assert.equal(box.checked, false)
  assert.deepEqual(restored.update(), games)
  assert.deepEqual(restored.reset(), [games[0]])
  assert.equal(box.checked, true)
  assert.equal(params.has('phone'), false)
  restored.destroy()
})

test('collection assets stay optional and below 7.625 KiB gzipped including the ten bundled finishes', () => {
  const files = ['collection.css', 'collection.js', 'materials.css']
  let total = 0
  for (const name of files) total += gzipSync(readFileSync(manifest.exports['./' + name])).length
  assert.ok(total <= 7.625 * 1024, 'gzip size ' + total)
  for (const material of [
    'foil',
    'plastic',
    'notebook',
    'wood',
    'cork',
    'sticker',
    'glass',
    'metal',
    'rubber',
    'velvet',
  ]) {
    assert.match(
      readFileSync(manifest.exports['./materials/' + material + '.css'], 'utf8'),
      new RegExp('data-material=' + material)
    )
  }
  assert.doesNotMatch(
    readFileSync('dist/playroom.css', 'utf8'),
    /\.pr-collectible|\.pr-binder|\[data-material=/
  )
})
