const test = require('node:test')
const assert = require('node:assert/strict')
const { saveSlot } = require('../dist/progress.js')
const { collection } = require('../dist/collection.js')

const legacy = '{"unlocked":[0,2,2,11]}'
function setup(raw = legacy) {
  let writes = 0
  const storage = {
    getItem: () => raw,
    setItem(_, json) { raw = json; writes++ },
    removeItem() { raw = null },
  }
  function migrate(value) {
    if (!Array.isArray(value?.unlocked) || Object.keys(value).some(k => !['unlocked','note'].includes(k)) ||
        value.unlocked.some(n => ![0,1,2,3,4,11].includes(n))) throw Error('Unknown edition')
    return { ...value, unlocked:[...new Set(value.unlocked.filter(id => id !== 11))] }
  }
  return {
    storage, writes: () => writes, read: () => raw,
    open: (transform = migrate) => saveSlot('caps', {unlocked:[],note:''}, {
      storage, sets:['unlocked'], migrate:transform, onStatus() {},
    })
  }
}

test('migration is opt-in, read only until saved and independent from validation of edits', () => {
  const db = setup()
  assert.equal(db.open(null).status,'invalid')
  const s = db.open()
  const ids = s.data.unlocked
  assert.equal(s.status, 'saved')
  assert.deepEqual(ids, [0,2])
  assert.equal(db.read(),legacy)
  assert.equal(db.writes(),0)
  assert.ok(s.save())
  assert.equal(db.writes(),1)
  assert.deepEqual(JSON.parse(db.read()).unlocked, [0,2])
  ids.push(2)
  assert.equal(s.save(),false)
  assert.equal(db.writes(),1)
  assert.ok(s.refresh())
  assert.equal(s.data.unlocked,ids)
  assert.deepEqual(ids,[0,2])
})

test('an old prize list can merge two writers and preserve mounted collections and unrelated conflicts', async () => {
  const db = setup()
  const a=db.open(), b=db.open()
  const caps=collection([0,1,2,3,4],{owned:b.data.unlocked})
  a.data.unlocked.push(1)
  a.data.note='A'
  assert.ok(await a.saveAsync())
  caps.add(3)
  b.data.note='B'
  assert.equal(b.save(),false)
  assert.equal(b.status,'partial')
  assert.equal(b.data.note,'B')
  assert.deepEqual(JSON.parse(db.read()),{unlocked:[0,2,1,3],note:'A'})
  assert.deepEqual(caps.items,[0,2,1,3])
  assert.ok(b.refresh())
  assert.ok(b.reset())
  assert.equal(a.save(),false)
  assert.equal(a.status,'conflict')
  assert.equal(db.read(),null)
  assert.deepEqual(caps.items,[])
})

test('a second legacy writer is normalized before merging, including refresh', () => {
  const db=setup()
  const a=db.open()
  a.data.unlocked.push(4)
  db.storage.setItem('caps','{"unlocked":[2,2,11,1]}')
  assert.ok(a.save())
  assert.deepEqual(a.data.unlocked,[2,1,4])
  db.storage.setItem('caps',legacy)
  assert.ok(a.refresh())
  assert.deepEqual(a.data.unlocked,[0,2])
  assert.equal(db.read(),legacy)
})

test('unreadable saves are recoverable until explicit reset or successful reload', async () => {
  for (const raw of ['{','null','{"unlocked":[90]}','{"unlocked":[],"version":2}']) {
    const db=setup(raw), s=db.open()
    assert.equal(s.status,'invalid')
    s.data.unlocked.push(3)
    assert.equal(await s.saveAsync(),false)
    assert.equal(db.read(),raw)
    assert.equal(s.status,'invalid')
    db.storage.setItem('caps',legacy)
    assert.equal(s.reset(),false, 'A new version replaced the invalid bytes')
    assert.ok(s.refresh())
    assert.ok(s.save())
  }
  const db=setup('wrong'), s=db.open()
  assert.ok(s.reset())
  assert.ok(s.save())
  assert.equal(db.read(),'{"unlocked":[],"note":""}')
})

test('failed transforms, invalid returned sets and failed reads never replace data', () => {
  for (const transform of [()=>{throw Error('no')},()=>({unlocked:[0,0]}),
      ()=>Promise.resolve({unlocked:[]}),async()=>{throw Error('async')}]) {
    const db=setup(), s=db.open(transform)
    assert.equal(s.status,'invalid')
    assert.equal(s.save(),false)
    assert.equal(db.read(),legacy)
  }
  const db=setup(), s=db.open()
  db.storage.setItem('caps','{')
  assert.equal(s.refresh(),false)
  assert.deepEqual(s.data.unlocked,[0,2])
  assert.equal(s.save(),false)
  assert.equal(db.read(),'{')
  db.storage.getItem=()=>{throw Error('denied')}
  assert.equal(s.refresh(),false)
  assert.equal(s.status,'memory')
})
