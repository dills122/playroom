const { test } = require('node:test')
const assert = require('node:assert/strict')
const plan = import('../scripts/release.mjs').then((m) => m.releasePlan)

function pack(version) {
  return {
    name: 'playroom-theme',
    version,
    filename: 'playroom-theme-' + version + '.tgz',
    integrity: 'sha512-example',
  }
}
const registry = {
  name: 'playroom-theme',
  'dist-tags': { latest: '0.4.0' },
  versions: { '0.4.0': { dist: { integrity: 'sha512-example' } } },
}
const log =
  '# Notes\n\n## 0.5.0-rc.1 · Preview\n\n- Test this.\n\n## 0.5.0 · Release\n\n- Stable.\n\n## 0.4.0\n\n- Older.'

test('stable releases get their own notes and prereleases use next', async () => {
  const prepare = await plan
  const stable = prepare(pack('0.5.0'), 'v0.5.0', log, registry)
  assert.equal(stable.channel, 'latest')
  assert.equal(stable.notes, '## 0.5.0 · Release\n\n- Stable.\n')
  assert.equal(stable.publish, true)
  assert.equal(prepare(pack('0.5.0-rc.1'), 'v0.5.0-rc.1', log, registry).channel, 'next')
})

test('only a byte-identical existing version can skip publication', async () => {
  const prepare = await plan
  const old = pack('0.4.0')
  assert.equal(prepare(old, 'v0.4.0', log, registry).publish, false)
  assert.throws(() => prepare({ ...old, integrity: 'changed' }, 'v0.4.0', log, registry), /differs/)
})

test('reject mismatched tags, missing notes, incomplete metadata and downgrades', async () => {
  const prepare = await plan
  const stable = pack('0.5.0')
  assert.throws(() => prepare(stable, 'v0.4.0', log, registry), /Tag must match/)
  assert.throws(
    () => prepare(stable, 'v0.5.0', '## 0.5.0-rc.1\n- Preview', registry),
    /Missing changelog/
  )
  assert.throws(() => prepare(stable, 'v0.5.0', log, { name: stable.name }), /Incomplete/)
  assert.throws(() => prepare(pack('0.3.1'), 'v0.3.1', '## 0.3.1\n- Old', registry), /roll back/)
  assert.throws(() => prepare({ ...stable, name: 'other' }, 'v0.5.0', log, registry))
  assert.throws(() => prepare({ ...stable, filename: '../other.tgz' }, 'v0.5.0', log, registry))
})

test('copyable CDN examples and layout exports match the release version', () => {
  const { readFileSync } = require('node:fs')
  const { version } = require('../package.json')
  for (const path of [
    'README.md',
    'docs/design-recipes.md',
    'designer/index.html',
    'designer/studio.js',
    'docs/research/layout-lab/index.html',
    'docs/research/layout-lab/studio.js',
  ]) {
    const text = readFileSync(path, 'utf8')
    const pins = [...text.matchAll(/(?:playroom-theme@|Playroom v)(\d+\.\d+\.\d+)/g)].map((match) => match[1])
    assert.deepEqual([...new Set(pins)], [version], path)
  }
})
