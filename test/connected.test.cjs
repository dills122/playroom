const { test } = require('node:test')
const assert = require('node:assert/strict')
const { validateConnected } = require('../dist/connected.js')
const fs = require('node:fs')
const source = fs.readFileSync('wireframes/starters.js', 'utf8')
const projects = JSON.parse(source.slice(source.indexOf('{')))
test('the six starter projects are portable data with stable keys in both layouts', () => {
  assert.equal(Object.keys(projects).length, 6)
  for (const project of Object.values(projects)) {
    const { wide, tall } = validateConnected(project)
    const keys = (frame) => frame.layers.filter((l) => l.type === 'control').map((l) => l.key)
    const a = keys(wide),
      b = keys(tall),
      n = Math.min(a.length, b.length)
    assert.deepEqual(a.slice(0, n), b.slice(0, n))
  }
})
test('reject duplicate layer keys, transform cycles, cross-group tracks and invalid dimensions', () => {
  for (const mutate of [
    (layers) => layers.push(layers[0]),
    (layers) => (layers.find((l) => l.type === 'group').parent = 'system'),
    (layers) => (layers.find((l) => l.type === 'control').parent = undefined),
    (layers) => (layers[0].bind = { scaleY: [0, 1] }),
    (layers) => (layers[0].bind = { x: [1, Infinity] }),
    (layers) => (layers[0].matrix = {}),
    (layers) => (layers[0].shape = 'path'),
  ]) {
    const p = structuredClone(projects.orbit)
    mutate(p.wide.layers)
    assert.throws(() => validateConnected(p), TypeError)
  }
})

test('picture roles, link metadata and visible frame keys', () => {
  const { compareFrames } = require('../dist/connected.js')
  const p = JSON.parse(fs.readFileSync('connected-example.json', 'utf8'))
  const star = {
    key: 'star',
    type: 'art',
    label: 'Star',
    interactive: true,
    description: 'Choose a star',
    destination: 'stars',
    badge: '↗',
  }
  p.wide.layers.push(star)
  p.tall.layers.push(
    { type: 'group', label: 'Hidden', key: 'g', hidden: true },
    { ...star, parent: 'g' },
    { type: 'art', key: 'moon', label: 'Moon', obstacle: true }
  )
  assert.deepEqual(compareFrames(p), { shared: ['root', 'leaf'], wideOnly: ['star'], tallOnly: [] })
  delete p.tall
  assert.deepEqual(compareFrames(p).wideOnly, [])
  for (const invalid of [
    { destination: 4 },
    { allowOverlap: 'all' },
    { description: {} },
    { interactive: 1 },
    { image: 'https://example.org/p.png' },
    { image: 'data:image/svg+xml;base64,QUJD' },
    { image: 'data:image/png;base64,!' },
  ]) {
    const bad = structuredClone(p)
    Object.assign(bad.wide.layers.at(-1), invalid)
    assert.throws(() => validateConnected(bad), TypeError)
  }
})
test('responsive checks report semantic differences, unavailable destinations and keyboard order separately', () => {
  const { auditFrames, copyLayerFields, compareFrames } = require('../dist/connected.js')
  const project = structuredClone(projects.orbit)
  const wide = project.wide.layers.find((l) => l.key === 'planet0')
  const tall = project.tall.layers.find((l) => l.key === 'planet0')
  wide.destination = 'club'
  Object.assign(tall, { label: 'Elsewhere', destination: 'game', action: 'show' })
  project.tall.layers.reverse()
  const audit = auditFrames(project, { destinations: ['club'] })
  assert.ok(compareFrames(project).shared.includes(wide.key))
  assert.deepEqual(audit.changes, [{ key: wide.key, fields: ['label', 'action', 'destination'] }])
  assert.equal(audit.orderChanged, true)
  assert.deepEqual(audit.missing, [{ key: wide.key, variant: 'tall', destination: 'game' }])
  const copied = copyLayerFields(project, 'wide', wide.key, ['label', 'destination'])
  const changed = copied.tall.layers.find((l) => l.key === wide.key)
  assert.deepEqual(
    [changed.label, changed.destination, changed.action, changed.x],
    [wide.label, 'club', 'show', tall.x]
  )
  assert.equal(tall.destination, 'game')
  assert.throws(() => copyLayerFields(project, 'wide', wide.key, ['x']), /copy field/)
  tall.locked = true
  assert.throws(() => copyLayerFields(project, 'wide', wide.key, ['label']), /locked/)
})
test('copying attachments is atomic and validates anchors', () => {
  const { copyLayerFields } = require('../dist/connected.js')
  const p = structuredClone(projects.gears)
  const a = { type: 'art', key: 'patch', label: 'Patch' }
  p.wide.layers.push({ ...a })
  p.tall.layers.push(a)
  p.wide.layers.push({ type: 'joint', key: 'wideAnchor', label: 'Wide anchor' })
  p.wide.layers.find((l) => l.key === 'patch').follow = 'wideAnchor'
  validateConnected(p)
  assert.throws(() => copyLayerFields(p, 'wide', a.key, ['follow']), /attachment/)
  assert.equal(a.follow, undefined)
  a.follow = a.key
  assert.throws(() => validateConnected(p), /attachment/)
})
test('world destination validation rejects missing rooms, malformed links and duplicate routes', () => {
  const { validateDestinations } = require('../dist/worlds.js')
  const room = { id: 'dock', kind: 'room', title: 'Dock', next: 'home' }
  assert.throws(() => validateDestinations([room]), /missing/)
  assert.throws(() => validateDestinations([room, room], ['home']), /duplicate/)
  for (const href of ['javascript:void(0)', 'data:text/plain,hello', ''])
    assert.throws(
      () => validateDestinations([{ id: 'link', title: 'Link', kind: 'link', href }]),
      /link/
    )
  for (const href of ['https://example.org/', '../page.html'])
    validateDestinations([{ id: 'page', title: 'Page', kind: 'link', href }])
})
