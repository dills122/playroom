const test = require('node:test')
const assert = require('node:assert/strict')
const { saveSlot, indices } = require('../dist/progress.js')
const { readFileSync } = require('node:fs')
const { gzipSync } = require('node:zlib')

function storage() {
  const store = new Map()
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    removeItem: (key) => store.delete(key),
  }
}
test('progress is optional, side-effect free and exported for both builds', () => {
  const api = require('../dist/progress.js')
  assert.deepEqual(Object.keys(api).sort(), ['indices', 'pages', 'path', 'saveSlot'])
  assert.deepEqual(Object.keys(api), Object.keys(require('../src/progress.js')))
  assert.ok(!readFileSync('dist/playroom.css', 'utf8').includes('.pr-path'))
  // Validate migrations on incoming saves, including conflict reads.
  assert.ok(gzipSync(readFileSync('dist/progress.js')).length <= 3.625 * 1024)
  assert.ok(gzipSync(readFileSync('dist/path.css')).length <= 1024)
})
test('save slots accept older known fields, isolate data and reset one key', () => {
  const db = storage()
  const seed = { ids: [], level: 1 }
  const open = () => saveSlot('example', seed, { storage: db, validate: (d) => indices(d.ids, 5) })
  db.setItem('example', '{"ids":[1,2],"old":"discard"}')
  db.setItem('unrelated', 'keep')
  const slot = open()
  assert.deepEqual(slot.data, { ids: [1, 2], level: 1 })
  assert.equal(slot.restored, true)
  const list = slot.data.ids
  list.push(4)
  assert.ok(slot.save())
  assert.deepEqual(open().data.ids, [1, 2, 4])
  assert.deepEqual(seed.ids, [])
  assert.ok(slot.reset())
  assert.deepEqual(list, [])
  assert.equal(db.getItem('unrelated'), 'keep')
  assert.equal(open().status, 'empty')
})
test('malformed, duplicate or out-of-range saves never overwrite a previous record on read', () => {
  const db = storage()
  for (const raw of [
    '{',
    'null',
    '[]',
    '{"ids":null}',
    '{"ids":[1,1]}',
    '{"ids":[-1]}',
    '{"ids":[5]}',
    '{"ids":["1"]}',
  ]) {
    db.setItem('bad', raw)
    const slot = saveSlot('bad', { ids: [] }, { storage: db, validate: (d) => indices(d.ids, 5) })
    assert.equal(slot.status, 'invalid')
    assert.deepEqual(slot.data.ids, [])
    assert.equal(db.getItem('bad'), raw)
    slot.data.ids.push(3)
    assert.ok(slot.save())
    assert.equal(slot.status, 'saved')
  }
})
test('quota errors and blocked storage preserve in-memory activity', () => {
  const db = storage()
  db.setItem = () => {
    throw new Error('quota')
  }
  for (const storage of [db, null]) {
    const notice = {}
    const slot = saveSlot('a', { count: 0 }, { storage, notice })
    slot.data.count++
    assert.equal(slot.save(), false)
    assert.equal(slot.status, 'memory')
    assert.equal(slot.data.count, 1)
    assert.match(notice.textContent, /visit/)
  }
})
test('stale writers merge independent fields, preserve array references and reject a stale reset', () => {
  const db = storage()
  const open = () => saveSlot('club', { stars: [], label: '' }, { storage: db })
  const a = open()
  const b = open()
  const stars = b.data.stars
  a.data.stars.push('shell')
  assert.ok(a.save())
  b.data.label = 'Feather'
  assert.ok(b.save())
  assert.equal(stars, b.data.stars)
  assert.deepEqual(stars, ['shell'])
  assert.deepEqual(open().data, { stars: ['shell'], label: 'Feather' })
  assert.equal(a.reset(), false)
  assert.equal(a.status, 'conflict')
  assert.ok(a.refresh())
  assert.ok(a.reset())
  b.data.label = 'Moth'
  assert.equal(b.save(), false)
  assert.equal(b.status, 'conflict')
  assert.equal(db.getItem('club'), null)
  assert.ok(b.refresh())
  assert.equal(b.data.stars, stars)
  assert.deepEqual(stars, [])
})
test('conflicting edits stay recoverable and status changes fire once', () => {
  const db = storage()
  const notice = {}
  const events = []
  const a = saveSlot('name', { name: '' }, { storage: db })
  const b = saveSlot('name', { name: '' }, {
    storage: db, notice, onStatus: (status) => events.push(status),
  })
  a.data.name = 'Sky'
  b.data.name = 'Fern'
  assert.ok(a.save())
  assert.equal(b.save(), false)
  assert.equal(b.save(), false)
  assert.equal(b.data.name, 'Fern')
  assert.equal(JSON.parse(db.getItem('name')).name, 'Sky')
  assert.equal(notice.hidden, false)
  assert.match(notice.textContent, /another tab/i)
  assert.ok(b.refresh())
  assert.equal(b.data.name, 'Sky')
  assert.equal(notice.hidden, true)
  assert.deepEqual(events, ['empty', 'conflict', 'saved'])
})
test('null default fields accept JSON values and retain custom validation', () => {
  const db = storage()
  const open = () => saveSlot('map', { stop: null, path: [] }, {
    storage: db, validate: ({ stop }) => stop === null || typeof stop === 'string',
  })
  const a = open()
  a.data.stop = 'pond'
  assert.ok(a.save())
  const b = open()
  assert.equal(b.data.stop, 'pond')
  b.data.stop = 3
  assert.equal(b.save(), false)
  assert.equal(b.status, 'invalid')
  b.data.stop = null
  assert.ok(b.save())
  assert.equal(open().data.stop, null)
  b.data.path = null
  assert.equal(b.save(), false)
  const score = saveSlot('score', { points: 0 }, { storage: db })
  score.data.points = Infinity
  assert.equal(score.save(), false)
  assert.equal(db.getItem('score'), null)
})
test('merging validates the entire record and leaves unexpected remote data untouched', () => {
  const db = storage()
  const open = () => saveSlot('range', { low: 1, high: 10 }, {
    storage: db, validate: ({ low, high }) => low <= high,
  })
  const a = open(), b = open()
  a.data.low = 9
  b.data.high = 7
  assert.ok(a.save())
  assert.equal(b.save(), false)
  assert.deepEqual(open().data, { low: 9, high: 10 })
  db.setItem('range', 'bad')
  assert.equal(a.refresh(), false)
  assert.equal(a.save(), false)
  assert.equal(db.getItem('range'), 'bad')
})
test('Node can import named progress helpers from the shipped browser file', async () => {
  const api = await import('playroom-theme/progress.js')
  for (const name of ['indices', 'saveSlot', 'pages', 'path']) assert.equal(typeof api[name], 'function')
})

test('partial writes keep shared array identity and explicitly resolve a held field', async () => {
  const db = storage()
  const open = () => saveSlot('clock', {hour: 0, name:'', visited:[], sort:'a'}, {
    storage:db, sets:['visited'], latest:['sort'], notice:{}
  })
  const a = open(), b = open()
  const shared = b.data.visited
  Object.assign(a.data, {hour:3, visited:['gate'], sort:'b'})
  assert.equal(await a.saveAsync(),true)
  Object.assign(b.data, {hour:5, sort:'c'})
  shared.push('pond')
  assert.equal(await b.saveAsync(),false)
  assert.equal(b.status, 'partial')
  assert.deepEqual(b.conflicts, {hour:3})
  assert.equal(shared, b.data.visited)
  assert.deepEqual(shared,['gate','pond'])
  assert.equal(b.data.hour,5)
  b.data.name = 'Moss'
  assert.equal(b.save(), false)
  assert.deepEqual(open().data, {hour:3, name:'Moss', visited:['gate','pond'],sort:'c'})
  b.keep('hour')
  assert.ok(b.save())
  assert.equal(open().data.hour,5)
  assert.deepEqual(b.conflicts,{})
  a.data.hour = 7
  assert.equal(a.save(),false)
  assert.ok(a.refresh())
  assert.equal(a.data.hour,5)
  assert.deepEqual(a.conflicts,{})
  assert.ok(await a.resetAsync())
  assert.equal(await b.saveAsync(),false)
  assert.equal(db.getItem('clock'), null)
})

test('invalid combinations are never partially committed', () => {
  const db = storage()
  const open = () => saveSlot('bounds',{min:1,max:9},{ storage:db,validate:({min,max}) => min<=max })
  const a=open(), b=open()
  a.data.min=7
  assert.ok(a.save())
  Object.assign(b.data,{min:2,max:5})
  assert.equal(b.save(),false)
  assert.equal(b.status,'invalid')
  assert.deepEqual(open().data,{min:7,max:9})
})
