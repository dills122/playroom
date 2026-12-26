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
test('bad IDs, duplicate collections and foreign ownership are rejected', () => {
  for (const ids of [[1, 1], [''], [{}], [NaN], [null], [true], [1.5]])
    assert.throws(() => collection(ids), TypeError)
  assert.throws(() => collection(['fox'], { owned: ['owl'] }), RangeError)
  assert.throws(() => collection([1], { owned: [1, 1] }), RangeError)
})
test('imported lists restore only known IDs in acquisition order', () => {
  const ids = [0, 1, 2]
  assert.deepEqual(collection(ids, { initial: [1, 1, 4, '2', 0] }).items, [1, 0])
  assert.deepEqual(collection(ids, { initial: {} }).items, [])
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
test('collection assets stay optional and below 5 KiB gzipped including the ten bundled finishes', () => {
  const files = ['collection.css', 'collection.js', 'materials.css']
  let total = 0
  for (const name of files) total += gzipSync(readFileSync(manifest.exports['./' + name])).length
  assert.ok(total < 5120, 'gzip size ' + total)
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
