// Build once and qualify one immutable npm archive. Every attempt owns a new evidence folder.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(new URL('.', import.meta.url))
process.chdir(resolve(here, '../..'))
const args = process.argv.slice(2)
assert.ok(
  args.every((s) => s === '--quick'),
  'Usage: npm run test:qualify [-- --quick]'
)
const quick = args.includes('--quick')
const engines = ['chromium', 'firefox', 'webkit']
const root = resolve('test-results/qualification')
mkdirSync(root, { recursive: true })
const attempt = mkdtempSync(join(root, 'run-'))
const consumer = mkdtempSync(join(tmpdir(), 'playroom-candidate-'))
const theme = join(consumer, 'node_modules/playroom-theme')
const env = {
  ...process.env,
  PLAYROOM_CONSUMER: consumer,
  PLAYROOM_QA_THEME: theme,
  PLAYROOM_THEME: theme,
  PLAYROOM_QA_OUT: attempt,
  npm_config_prefer_offline: 'true',
  ASTRO_TELEMETRY_DISABLED: '1',
}
const manifest = (file) => JSON.parse(readFileSync(file, 'utf8'))
const version = manifest('package.json').version
const record = {
  version,
  sha256: null,
  run: basename(attempt),
  started: new Date().toISOString(),
  mode: quick ? 'Quick' : 'Full',
  seed: env.PLAYROOM_QA_SEED || '18017',
  tags: [],
  jobs: [],
}
const save = (file, data) => writeFileSync(join(root, file), data)
function publishEvidence() {
  const json = JSON.stringify(record)
  save('evidence.json', json)
  save('evidence.js', 'window.playroomEvidence = ' + json + '\n')
  const candidate = JSON.stringify({ version, sha256: record.sha256 })
  save('candidate.json', candidate)
  save('candidate.js', 'window.playroomCandidate = ' + candidate + '\n')
}
const node = process.execPath
const npm = 'npm'
function run(cmd, argv, log, cwd = process.cwd()) {
  return new Promise((ok, fail) => {
    const child = spawn(cmd, argv, { cwd, env, timeout: 12 * 60 * 1000 })
    let text = ''
    child.stdout.on('data', (d) => (text += d))
    child.stderr.on('data', (d) => (text += d))
    child.on('error', fail)
    child.on('close', (code, signal) => {
      writeFileSync(join(attempt, log + '.txt'), text)
      if (code === 0) ok(text)
      else fail(Error(log + ' failed (' + (signal || code) + ')\n' + text.slice(-1800)))
    })
  })
}
const single = (title, detail, components = [], engines = []) => [
  { title, detail, components, engines },
]
const queue = []
function job(key, phase, title, task, full = false) {
  const item = { key, phase, title, status: full && quick ? 'skipped' : 'waiting', rows: [] }
  record.jobs.push(item)
  if (item.status === 'skipped') return
  queue.push(async () => {
    const start = Date.now()
    item.status = 'running'
    publishEvidence()
    console.log('Starting', key)
    try {
      const rows = await task()
      assert.ok(Array.isArray(rows) && rows.length, 'Expected at least one result')
      for (const row of rows) {
        assert.ok(
          row.title && row.detail && Array.isArray(row.components) && Array.isArray(row.engines),
          key + ' result missing metadata'
        )
        for (const file of [row.url, row.image].filter(Boolean))
          assert.ok(existsSync(join(attempt, file)), file)
      }
      item.rows = rows
      item.status = 'passed'
    } catch (error) {
      item.status = 'failed'
      item.error = error.message
      process.exitCode = 1
      console.error(error.message)
    } finally {
      item.ms = Date.now() - start
      console.log(key, item.status, Math.round(item.ms / 1000) + 's')
      publishEvidence()
    }
  })
}
function suite(key, phase, title, full = false) {
  job(
    key,
    phase,
    title,
    async () => {
      await run(node, ['test/qualification/' + key + '.mjs'], key)
      return manifest(join(attempt, key + '.json'))
    },
    full
  )
}
async function prepare() {
  await run(npm, ['run', 'build'], 'build')
  const [{ filename }] = JSON.parse(
    await run(npm, ['pack', '--json', '--ignore-scripts', '--pack-destination', consumer], 'pack')
  )
  const tgz = join(consumer, filename)
  record.sha256 = createHash('sha256').update(readFileSync(tgz)).digest('hex')
  cpSync(tgz, join(attempt, filename))
  record.archive = filename
  writeFileSync(join(consumer, 'package.json'), '{"private":true}')
  await run(
    npm,
    ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', './' + filename],
    'install',
    consumer
  )
  const cat = manifest(join(theme, 'catalog.json'))
  assert.equal(cat.version, version)
  record.tags = Object.entries(cat.elements).map(([tag, e]) => ({
    tag,
    guide: e.guide,
    active: !!e.binding,
  }))
  record.presets = cat.presets
  return tgz
}
function schedule(tgz) {
  const tags = record.tags.map((t) => t.tag)
  const active = record.tags.filter((t) => t.active).map((t) => t.tag)
  suite('docs', 'docs', 'Full pages from the component guide')
  job('imports', 'docs', 'Missing imports', async () => {
    await run(node, ['test/qualification/imports.mjs'], 'imports')
    return single(
      'Checker fault injection',
      'Validated the working planetarium, then required file and line diagnostics for missing links.js and connected.css in separate copies.',
      ['pr-connected', 'pr-sequence', 'pr-picker']
    )
  })
  suite('behavior', 'behavior', 'Generated interactions and deliberate faults')
  suite('visual', 'visual', 'Appearance, keyboard and accessibility')
  job('live', 'docs', 'Web Component examples', async () => {
    await run(node, ['test/web-components/examples.mjs'], 'live')
    return single(
      'Interactive tags',
      'The guide examples mount and release their controllers using the installed scripts.',
      active,
      engines
    )
  })
  for (const engine of engines)
    job('tags-' + engine, 'behavior', 'Tag matrix · ' + engine, async () => {
      const dir = join(attempt, 'tags')
      await run(
        node,
        ['test/web-components/audit.mjs', engine, theme, dir, ...(quick ? ['--quick'] : [])],
        'tags-' + engine
      )
      const data = manifest(join(dir, engine + '.json'))
      const presets = quick ? ['midnight'] : record.presets
      const checks = new Set()
      assert.deepEqual(data.failures, [])
      for (const { preset, sheet, kind, records } of data.matrix) {
        assert.deepEqual(Object.keys(records).sort(), [...tags].sort())
        checks.add([preset, sheet, kind].join('/'))
      }
      for (const p of presets)
        for (const sheet of ['native', 'playroom'])
          for (const k of ['empty', 'text', 'wrong', 'valid'])
            assert.ok(checks.has([p, sheet, k].join('/')))
      return single(
        'Lifecycle · ' + engine,
        tags.length +
          ' tags × ' +
          checks.size +
          ' combinations of palette, stylesheet and content. Includes empty, plain text, incorrect and valid markup.',
        tags,
        [engine]
      )
    })
  suite('sites', 'release', 'Independent two-page sites')
  suite('frameworks', 'release', 'React, Angular and Astro', true)
  job('package', 'release', 'Published surface', async () => {
    await run(npm, ['run', 'test:package', '--', tgz], 'package')
    return single(
      'Clean npm install',
      'Verified public exports, TypeScript declarations, styles and both module formats from the tarball.'
    )
  })
  job(
    'bindings',
    'behavior',
    'Interaction by palette',
    async () => {
      await run(node, ['test/web-components/actions.mjs', theme], 'bindings')
      return single(
        'Bound controls',
        'Exercised the interactive fixtures across all ' + record.presets.length + ' palettes.',
        active,
        engines
      )
    },
    true
  )
  job(
    'starter',
    'docs',
    'Copy, bundle and run',
    async () => {
      await run(node, ['test/build-path.mjs', tgz], 'starter')
      return single(
        'Trail guide',
        'Copied the guide into an independent project, built its Tailwind and JavaScript entries and exercised the downloaded HTML starter.',
        ['pr-connected', 'pr-picker', 'pr-sequence'],
        engines
      )
    },
    true
  )
  job('astro-radio', 'docs', 'Connect controls in Astro', async () => {
    await run(node, ['test/astro-radio.mjs', tgz], 'astro-radio')
    return single(
      'Pinecone FM',
      'Built the extracted tutorial from this archive. Checked linked inputs, silent previews, routing, independent instances and blocked storage.',
      ['pr-picker', 'pr-select', 'pr-sequence'], engines
    )
  }, true)
  job(
    'classic',
    'release',
    'Six illustrated sites',
    async () => {
      await run(node, ['test/after-school.mjs', '--npm'], 'classic')
      return single(
        'After-school sites',
        'Completed six original journeys with styles and scripts from this installation.',
        [],
        engines
      )
    },
    true
  )
  job('interactions', 'behavior', 'Interaction helpers and Layout Lab 6', async () => {
    await run(npm, ['run', 'test:scenes'], 'interactions')
    return single(
      'Animated scenes and native trips',
      'Tested attachment decisions, five rebuilt sites, slow requests, restored progress and the interaction lab with the installed package.',
      ['pr-connected', 'pr-picture'],
      engines
    )
  }, true)
  job('transitions', 'behavior', 'Travel and motion regression checks', async () => {
    await run(npm, ['run', 'test:transitions'], 'transitions')
    return single(
      'Transition continuity',
      'Verified native document handoff, shutter and control pixels across two viewport sizes, all six zoom paths, reversals, focus, history and cancellation.',
      ['pr-connected'], engines
    )
  }, true)
  job('authoring', 'docs', 'Layout Lab 6.2 and inspection', async () => {
    await run(node, ['src/check.cjs', 'links', '.', 'after-school'], 'site-links')
    await run(npm, ['run', 'test:authoring'], 'authoring')
    return single(
      'Authoring tools',
      'Verified local site links, dynamic groups, motion traces and focus recovery, scene journeys, keyboard editing and map exports.',
      ['pr-picker', 'pr-connected', 'pr-tabs', 'pr-sequence'], engines
    )
  }, true)
  job('manual-form', 'release', 'Manual review form', async () => {
    await run(node, ['test/qualification/manual/self-test.mjs'], 'manual-form')
    return single(
      'Review form',
      'Verified required fields, candidate identity and offline export on a synthetic record. Manual results are still pending.',
      [],
      ['chromium']
    )
  })
  job('contracts', 'release', 'Unit and type checks', async () => {
    await run(npm, ['test'], 'contracts')
    await run(npm, ['run', 'test:types'], 'types')
    return single(
      'Package contracts',
      'Unit tests and strict TypeScript checks passed in the checkout.'
    )
  })
  job('links', 'behavior', 'Linked control diagnostics', async () => {
    await run(node, ['test/linked-controls.mjs'], 'links')
    await run(node, ['test/redraw26.mjs'], 'redraw')
    return single(
      'Linked controls',
      'Checked bidirectional selection, late registration, history, diagnostics, same-key redraws, save lifetimes and form resets.',
      ['pr-connected', 'pr-select', 'pr-sequence', 'pr-picker', 'pr-tabs'],
      engines
    )
  })
}
async function worker() {
  while (queue.length) await queue.shift()()
}
try {
  publishEvidence()
  const tgz = await prepare()
  schedule(tgz)
  await Promise.all([worker(), worker()])
} catch (error) {
  record.problem = error.message
  process.exitCode = 1
  console.error(error)
} finally {
  record.finished = new Date().toISOString()
  publishEvidence()
  cpSync(join(here, 'review'), root, { recursive: true })
  cpSync(join(here, 'manual'), join(root, 'manual'), {
    recursive: true,
    filter: (path) => !path.endsWith('.mjs'),
  })
  rmSync(consumer, { recursive: true, force: true })
  console.log('Report:', join(root, 'index.html'))
}
