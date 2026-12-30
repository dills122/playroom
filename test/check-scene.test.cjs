const test = require('node:test')
const assert = require('node:assert/strict')
const { mkdtempSync, writeFileSync, rmSync } = require('node:fs')
const { join, resolve } = require('node:path')
const { tmpdir } = require('node:os')
const { spawnSync } = require('node:child_process')

const cli = resolve(__dirname, '..', require('../package.json').bin.playroom)
function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'playroom-scene-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const write = (file, text) => writeFileSync(join(cwd, file), text)
  function run(...args) {
    const result = spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' })
    assert.ifError(result.error)
    return result
  }
  const scene = project => {
    write('layout.json', JSON.stringify(project))
    return run('scene', 'layout.json')
  }
  return { write, run, scene }
}
function clean(result) {
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stdout + result.stderr, '')
}

const imports = '<script src="elements.js"></script><link href="elements.css"><link href="connected.css"><link href="playroom.css">'
test('check matches dialog and scene controls to literal HTML targets, with per-page locations', t => {
  const { write, run } = fixture(t)
  write('valid.htm', imports + [
    '<section data-pr-scope><section></section><button data-pr-open="file"></button>',
    '<pr-dialog id="file"><dialog></dialog></pr-dialog></section>',
    '<button data-pr-open="native"></button><dialog id="native"></dialog>',
    '<input type="range" data-pr-parameter="bay"><output data-pr-progress=bay></output>',
    '<pr-connected id="bay"></pr-connected>',
    '<button data-pr-discovery="reef"></button><button data-pr-discovery="reef"></button>',
    '<!-- <button data-pr-open="lost"> -->',
    '<script>const fake = \'<output data-pr-progress="missing"></output>\'</script>',
    '<textarea><input data-pr-parameter="lost"></textarea>',
    '<template><button data-pr-open="elsewhere"></button></template>',
    '<button data-pr-open="{{runtime}}"></button><output data-pr-progress={id}></output>',
  ].join('\n'))
  write('layout.astro', '<button data-pr-open="from-parent"></button>')
  clean(run('check'))
  write('wrong.html', [imports,
    '<button data-pr-open="file"></button>',
    '<input type="range" data-pr-parameter="lost">',
    '<output data-pr-progress="missing"></output>',
    '<div id="wrong"></div><button data-pr-open="wrong"></button>',
    '<input type="text" data-pr-parameter="map">',
    '<p data-pr-progress="map"></p>',
    '<section data-pr-scope><pr-connected id="map"></pr-connected></section>',
    '<output data-pr-progress="map"></output>',
    '<input data-pr-parameter="wrong" type="range">',
  ].join('\n'))
  const result = run('check')
  assert.equal(result.status, 1)
  assert.match(result.stderr, /wrong\.html:2:9 data-pr-open.*Missing target "file"/)
  assert.match(result.stderr, /wrong\.html:3:\d+ data-pr-parameter.*"lost".*<pr-connected>/)
  assert.match(result.stderr, /wrong\.html:4:\d+ data-pr-progress.*"missing"/)
  assert.match(result.stderr, /wrong\.html:5:\d+ data-pr-open.*#wrong is <div>.*<pr-dialog>/)
  assert.match(result.stderr, /wrong\.html:6:\d+ data-pr-parameter.*type="range"/)
  assert.match(result.stderr, /wrong\.html:7:\d+ data-pr-progress.*<output>/)
  assert.match(result.stderr, /wrong\.html:9:\d+ data-pr-progress.*data-pr-scope/)
  assert.match(result.stderr, /wrong\.html:10:\d+ data-pr-parameter.*<div>.*<pr-connected>/)
  assert.equal(result.stderr.trim().split('\n').length, 8)
})

const project = () => ({
  format: 'playroom-connected', version: 1, title: 'Office', parameter: 'Hour', value: 50,
  wide: { width: 800, height: 600, layers: [
    { type: 'control', key: 'a', label: 'Safe' },
    { type: 'control', key: 'b', label: 'Chart' },
  ] },
})
test('scene reads Bubble Bay, plain wireframes and distinct discoveries in a shared dialog', t => {
  const { run, scene, write } = fixture(t)
  clean(run('scene', resolve(__dirname, '../starters/bubble-bay/bubble-bay.json')))
  const p = project()
  clean(scene(p))
  p.destinations = [{ id: 'file', kind: 'dialog', title: 'Case file' }]
  for (const layer of p.wide.layers) layer.destination = 'file'
  clean(scene(p))
  p.wide.layers[0].discovery = 'safe'
  p.wide.layers[1].discovery = 'chart'
  p.tall = structuredClone(p.wide)
  p.tall.layers.reverse()
  p.tall.layers[0].label = 'Chart on the wall'
  write('package.json', '{"type":"module"}')
  write('connected.js', 'throw Error("never run the consumer")')
  clean(scene(p))
})
test('scene reports broken destination and discovery links and control drift by frame', t => {
  const { scene } = fixture(t)
  const p = project()
  p.destinations = [{ id: 'file', kind: 'dialog', title: 'Case file' }]
  p.wide.layers[0].destination = 'file'
  p.wide.layers[0].discovery = 'safe'
  p.tall = structuredClone(p.wide)
  p.tall.layers[0].discovery = 'chart'
  p.tall.layers[0].destination = 'missing'
  p.tall.layers[1].discovery = 'chart'
  p.tall.layers[1].key = 'c'
  const result = scene(p)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /layout\.json.*tall.*Duplicate discovery "chart".*a and c/)
  assert.match(result.stderr, /wide.*Control "b".*missing/)
  assert.match(result.stderr, /tall.*Control "c".*missing/)
  assert.match(result.stderr, /tall.*a.*Missing destination "missing"/)
  assert.match(result.stderr, /a.*Different destination.*wide "file".*tall "missing"/)
  assert.match(result.stderr, /a.*Different discovery.*wide "safe".*tall "chart"/)
})
test('scene rejects bad JSON, invalid shapes and unknown destination entries without executing scripts', t => {
  const { run, scene, write } = fixture(t)
  assert.match(run('scene', '--help').stdout, /playroom scene project\.json/)
  assert.equal(run('scene').status, 2)
  assert.equal(run('scene', 'missing.json').status, 2)
  write('invalid.json', '{')
  assert.equal(run('scene', 'invalid.json').status, 1)
  assert.match(scene({}).stderr, /Invalid connected project/)
  assert.match(scene({ ...project(), destinations: [{ id: 'home' }] }).stderr, /Invalid world/)
  write('project.js', 'throw Error("never executed")')
  const result = run('scene', 'project.js')
  assert.equal(result.status, 2)
  assert.doesNotMatch(result.stderr, /never executed/)
})
