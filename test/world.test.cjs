const test = require('node:test')
const assert = require('node:assert/strict')
const { history, timeline } = require('../dist/activities.js')

test('Undo preserves snapshots and discards a replaced redo branch', () => {
  const start = [{ x: 0 }]
  const h = history(start, { limit: 3 })
  h.push([{ x: 1 }])
  h.push([{ x: 2 }])
  h.value[0].x = 123
  assert.equal(h.value[0].x, 2)
  h.undo()
  h.push([{ x: 3 }])
  h.redo()
  assert.equal(h.value[0].x, 3)
  h.push([{ x: 4 }])
  h.undo()
  h.undo()
  h.undo()
  assert.equal(h.value[0].x, 1)
  h.reset()
  assert.deepEqual(h.value, start)
})
test('Restarting playback cannot complete a stale sequence', async () => {
  const frames = []
  let ends = 0
  const reel = timeline({
    delay: 1,
    frame(item) {
      frames.push(item)
    },
    finish() {
      ends++
    },
  })
  reel.play([1, 2])
  reel.play([3])
  await new Promise((resolve) => setTimeout(resolve, 25))
  assert.deepEqual(frames, [1, 3])
  assert.equal(ends, 1)
  reel.destroy()
})
