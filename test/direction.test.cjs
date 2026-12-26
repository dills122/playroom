const { test } = require('node:test')
const assert = require('node:assert/strict')
const {
  box,
  inspect,
  settle,
  obstacles,
  plot,
  fitMode,
} = require('../docs/research/layout-lab/geometry.js')

test('a pinned sign never moves and the correction budget is an absolute limit', () => {
  const fixed = box('door', 80, 90, 54, 45, 0, true)
  const label = box('hall', 135, 90, 54, 45)
  assert.deepEqual(inspect([fixed, label], 250, 180), [['hall', 'door']])
  assert.equal(settle([fixed, label], 250, 180, 8, 6).conflicts.length, 1)
  const fit = settle([fixed, label], 250, 180, 8, 9)
  assert.deepEqual(fit.conflicts, [])
  assert.equal(fit.moves[0], 0)
  assert.ok(fit.moves[1] > 6 && fit.moves[1] <= 9)
  assert.equal(label.x, 135)
})

test('oval protection leaves usable corners and rotated signs respect the edge', () => {
  const area = { x: 50, y: 50, width: 50, height: 50 }
  const sign = box(0, 155, 155, 10, 10)
  const hits = (oval) => inspect([...obstacles([{ ...area, oval }], 200, 200), sign], 200, 200, 4)
  assert.equal(hits(true).length, 0)
  assert.equal(hits(false).length, 1)
  assert.deepEqual(inspect([box(1, 15, 50, 12, 48, 90)], 200, 200), [[1, 'edge']])
})

test('separate paths keep DOM order, including a pin and an offset', () => {
  let d
  const path = {
    setAttribute(_, value) {
      d = value
    },
    getAttribute() {
      return d
    },
  }
  const result = plot(
    {
      kind: 'free',
      groups: [{ kind: 'free' }],
      links: [
        { free: [10, 20], dx: 1, dy: 0 },
        { group: 1, free: [30, 40], pin: [32, 45] },
        { free: [50, 60], dx: 0, dy: -1 },
      ],
    },
    200,
    100,
    path
  )
  assert.deepEqual(result.positions, [
    { x: 22, y: 20 },
    { x: 64, y: 45 },
    { x: 100, y: 59 },
  ])
})

test('small widths enter compact layout immediately, then require room to return', () => {
  let compact = false
  const changes = [521, 519, 521, 540, 544].map((width) => (compact = fitMode(width, 520, compact)))
  assert.deepEqual(changes, [false, true, true, true, false])
})
