const test = require('node:test')
const assert = require('node:assert/strict')
const { inspect, box, obstacles, settle, plot } = require('../docs/research/layout-lab/geometry.js')

// Geometry also runs independently of the DOM in the downloadable Lab.
function ruler(len = 300) {
  let value
  return {
    setAttribute(_, input) {
      value = input
    },
    getAttribute() {
      return value
    },
    getTotalLength() {
      return len
    },
    getPointAtLength(x) {
      return { x, y: 50 }
    },
  }
}
const sizes = [100, 20, 40].map((width) => ({ width, height: 20 }))
const trail = {
  kind: 'drawn',
  nodes: [
    [0, 50],
    [100, 50],
  ],
  links: [{}, {}, {}],
}

test('measured spacing leaves equal open gaps, respects reverse and leaves the authored data intact', () => {
  const points = (layout) => plot(layout, 300, 100, ruler(), sizes).positions.map((p) => p.x)
  assert.deepEqual(points(trail), [0, 150, 300])
  const layout = { ...trail, spacing: 'labels' }
  assert.deepEqual(points(layout), [0, 165, 300])
  assert.deepEqual(points({ ...layout, reverse: true }), [300, 135, 0])
  const [a, b, c] = points({ ...layout, closed: true })
  const seam = 300 - c + a - 70
  assert.ok(Math.abs(b - a - 60 - seam) < 1e-6)
  assert.ok(Math.abs(c - b - 30 - seam) < 1e-6)
  assert.deepEqual(points({ ...layout, closed: true, offset: 50 }).map(Math.round), [150, 257, 33])
  assert.deepEqual(points({ ...layout, links: [{}, { pin: [25, 25] }, {}] }), [0, 75, 300])
  assert.deepEqual(trail.links, [{}, {}, {}])
})

test('a relation chain follows the pinned target across groups and across keyboard order', () => {
  const layout = {
    kind: 'free',
    links: [
      { free: [10, 10], relative: { to: 'star', side: 'left', gap: 14 } },
      { free: [90, 10], relative: { to: 2, side: 'above', gap: 0 }, group: 1 },
      { pin: [60, 50], relative: { to: 'map', side: 'right' } },
    ],
    groups: [{ kind: 'free' }],
  }
  const { positions, diagnostics, attached } = plot(layout, 300, 200, ruler(), sizes, 8, [
    'map',
    'star',
    'moon',
  ])
  assert.deepEqual(diagnostics, [])
  assert.deepEqual(positions, [
    { x: 106, y: 72 },
    { x: 180, y: 72 },
    { x: 180, y: 100 },
  ])
  assert.deepEqual([...attached].sort(), [0, 1, 2])
})

test('malformed relations are diagnosed without recursing indefinitely', () => {
  const links = [
    { free: [20, 20], relative: { to: 'b', side: 'above' } },
    { free: [40, 40], relative: { to: 'a', side: 'below' } },
  ]
  const run = () =>
    plot({ kind: 'free', links }, 300, 200, ruler(), sizes, 8, ['a', 'b']).diagnostics[0]
  assert.deepEqual(run(), { code: 'cycle', key: 'a', to: 'b' })
  links[1].relative.to = '__proto__'
  assert.deepEqual(run(), { code: 'missing-target', key: 'b', to: '__proto__' })
  links[0].relative.gap = -1
  assert.equal(run().code, 'invalid-relative')
  links[0].relative = { to: 'b', side: 'north' }
  assert.equal(run().code, 'invalid-relative')
})

test('concave silhouettes allow notches, catch edge crossings and support exact clearances', () => {
  const points = [
    [0, 0],
    [75, 0],
    [75, 25],
    [25, 25],
    [25, 75],
    [0, 75],
  ]
  for (const outline of [points, points.slice().reverse()]) {
    const [zone] = obstacles([{ points: outline }], 200, 200)
    const check = (x, y, width = 10, height = 10, gap = 0) =>
      inspect([zone, box('sign', x, y, width, height)], 200, 200, gap)
    assert.deepEqual(check(90, 90), [])
    assert.deepEqual(check(62, 90, 10, 10, 7), [])
    assert.deepEqual(check(62, 90, 10, 10, 8), [['sign', 'zone0']])
    assert.deepEqual(check(25, 25), [['sign', 'zone0']])
    assert.deepEqual(check(90, 90, 120, 120), [['sign', 'zone0']])
  }
  const [strip] = obstacles(
    [
      {
        points: [
          [20, 49],
          [80, 49],
          [80, 51],
          [20, 51],
        ],
      },
    ],
    200,
    200
  )
  for (const size of [20, 150])
    assert.deepEqual(inspect([strip, box('sign', 100, 100, size, size)], 200, 200), [
      ['sign', 'zone0'],
    ])
})

test('polygon corrections follow a diagonal within the budget and keep pins fixed', () => {
  const [zone] = obstacles(
    [
      {
        points: [
          [10, 10],
          [90, 10],
          [10, 90],
        ],
      },
    ],
    200,
    200
  )
  const label = box('sign', 106, 106, 20, 20)
  const check = (budget, sign = label) => settle([zone, sign], 200, 200, 0, budget)
  assert.deepEqual(check(5).conflicts, [['sign', 'zone0']])
  const fit = check(7)
  assert.deepEqual(fit.conflicts, [])
  assert.equal(fit.moves[0], 0)
  assert.ok(fit.moves[1] > 5 && fit.moves[1] <= 7)
  assert.equal(fit.boxes[1].x, fit.boxes[1].y)
  assert.deepEqual(check(40, { ...label, locked: true }).conflicts, [['sign', 'zone0']])
  assert.equal(
    obstacles(
      [
        {
          points: [
            [0, 50],
            [80, 55],
          ],
        },
      ],
      200,
      200
    )[0].invalid,
    true
  )
})
