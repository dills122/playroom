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
  assert.ok(gzipSync(readFileSync('dist/progress.js')).length <= 2048)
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
