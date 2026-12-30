const test = require('node:test')
const assert = require('node:assert/strict')
const fc = require('fast-check')
const { discoveries } = require('../dist/discoveries.js')
const { auditFrames, copyLayerFields } = require('../dist/connected.js')

test('discovery keys stay unique through arbitrary visits and resets', () => {
  const keys = ['lion', 'tiger', 'bear']
  assert.throws(() => discoveries(['lion', 'lion']), /unique/)
  fc.assert(fc.property(fc.array(fc.constantFrom(...keys, 'unknown', 'reset')), steps => {
    const abort = new AbortController()
    let changes = 0
    const result = discoveries(keys, { initial: ['tiger', 'old'], signal: abort.signal, onChange() { changes++ } })
    const expected = new Set(['tiger'])
    let expectedChanges = 0
    for (const step of steps) {
      if (step === 'reset') {
        if (expected.size) expectedChanges++
        expected.clear()
        result.reset()
      } else {
        const added = keys.includes(step) && !expected.has(step)
        if (added) { expected.add(step); expectedChanges++ }
        assert.equal(result.mark(step), added)
      }
      assert.deepEqual(result.keys, [...expected])
      assert.equal(result.count, expected.size)
      assert.equal(result.total, 3)
      assert.equal(changes, expectedChanges)
    }
    abort.abort()
    result.keys.push('fake')
    result.reset()
    assert.equal(result.mark('lion'), false)
    assert.deepEqual(result.keys, [...expected])
  }))
})

test('compare and copy a discovery key without changing either source frame', () => {
  const frame = discovery => ({ width: 200, height: 200, layers: [
    { type: 'control', key: 'one', x: 100, y: 100, width: 50, height: 50, label: 'One', discovery },
  ] })
  const project = { format:'playroom-connected', version:1, title:'Case', parameter:'Tide',
    value:0, wide:frame('safe'), tall:frame('chart') }
  assert.deepEqual(auditFrames(project).changes, [{ key:'one', fields:['discovery'] }])
  const fixed = copyLayerFields(project, 'wide', 'one', ['discovery'])
  assert.deepEqual(auditFrames(fixed).changes, [])
  assert.equal(project.tall.layers[0].discovery, 'chart')
})
