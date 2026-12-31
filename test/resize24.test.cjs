const { test } = require('node:test')
const assert = require('node:assert/strict')

function fixture() {
  const errors = []
  const listeners = new Set()
  const defaultView = {
    reportError: (e) => errors.push(e.message),
    addEventListener(type, callback) {
      assert.equal(type, 'resize')
      listeners.add(callback)
    },
    removeEventListener(type, callback) {
      assert.equal(type, 'resize')
      assert.ok(listeners.delete(callback))
    },
  }
  const ownerDocument = { defaultView }
  return {
    node: (parentNode = ownerDocument) => ({ parentNode, ownerDocument, isConnected: true }),
    resize: () => [...listeners].forEach((fn) => fn()),
    listeners,
    errors,
  }
}

test('a single viewport listener per window follows nested boards across moves', async () => {
  const { observeViewport } = await import('../src/showtime/resize.mjs')
  const a = fixture(),
    b = fixture()
  const one = a.node()
  const two = a.node({ host: one })
  const calls = []
  const stopTwo = observeViewport(two, () => calls.push(2))
  const stopOne = observeViewport(one, () => calls.push(1))
  const stopOther = observeViewport(b.node(), () => calls.push(3))
  assert.equal(a.listeners.size, 1)
  assert.equal(b.listeners.size, 1)
  a.resize()
  assert.deepEqual(calls, [1, 2])
  two.parentNode = two.ownerDocument
  one.parentNode = two
  a.resize()
  assert.deepEqual(calls, [1, 2, 2, 1])
  one.isConnected = false
  a.resize()
  b.resize()
  assert.deepEqual(calls, [1, 2, 2, 1, 2, 3])
  stopOne()
  stopOne()
  assert.equal(a.listeners.size, 1)
  stopTwo()
  assert.equal(a.listeners.size, 0)
  stopOther()
  assert.equal(b.listeners.size, 0)
})

test('destroying a child during refresh and a failing callback cannot block siblings', async () => {
  const { observeViewport } = await import('../src/showtime/resize.mjs')
  const view = fixture()
  const outer = view.node()
  const calls = []
  const stopChild = observeViewport(view.node(outer), () => calls.push('stale'))
  const stopOuter = observeViewport(outer, () => {
    stopChild()
    throw Error('failed board')
  })
  const stopSibling = observeViewport(view.node(), () => calls.push('sibling'))
  view.resize()
  assert.deepEqual(view.errors, ['failed board'])
  assert.deepEqual(calls, ['sibling'])
  stopOuter()
  stopSibling()
  assert.equal(view.listeners.size, 0)
})
