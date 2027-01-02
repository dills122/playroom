const test = require('node:test')
const assert = require('node:assert/strict')
const { mkdtempSync, writeFileSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const { spawnSync } = require('node:child_process')
const { gzipSync } = require('node:zlib')
const { buildSync } = require('esbuild')

const root = resolve(__dirname, '..')
const cli = resolve(root, require('../package.json').bin.playroom)
function project(t, files) {
  const cwd = mkdtempSync(join(tmpdir(), 'playroom-registrations-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const write = (file, source) => writeFileSync(join(cwd, file), source)
  for (const [file, source] of Object.entries(files)) write(file, source)
  function run(...args) {
    const result = spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' })
    assert.ifError(result.error)
    return result
  }
  return { write, run }
}

// Resolve the same public exports as an application. The package's self-reference
// ensures a broken export cannot be masked by a relative import into dist.
function bundle(contents, options = {}) {
  const result = buildSync({
    stdin: { contents, resolveDir: root },
    bundle: true, platform: 'browser', target: 'es2020', format: 'esm',
    minify: true, write: false, metafile: true, ...options,
  })
  const file = result.outputFiles[0]
  return {
    code: file.text,
    bytes: gzipSync(file.contents).length,
    inputs: Object.keys(Object.values(result.metafile.outputs)[0].inputs),
  }
}

test('registrations prints sorted, deduplicated calls without executing project files', t => {
  const { run } = project(t, {
    'index.html': '<pr-picker></pr-picker><pr-button></pr-button><script src="./app.js"></script>',
    'page.astro': '<pr-light-pad></pr-light-pad><pr-picker></pr-picker>',
    'app.js': "throw new Error('never execute the page script')",
    'vite.config.js': "throw new Error('never execute the Vite config')",
  })
  const expected = `import { defineButton, defineFavorite, defineLightPad, definePicker } from 'playroom-theme/elements'

defineButton()
defineFavorite()
defineLightPad()
definePicker()
`
  const result = run('registrations', '--include=pr-favorite', '.', '--include=pr-picker', '--include=pr-favorite')
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stdout, expected)
  assert.equal(result.stderr, '')
  assert.equal(run('registrations', 'page.astro', 'index.html', '--include=pr-favorite').stdout, expected)
  assert.ok(bundle(result.stdout).bytes > 0)
})

test('registrations rejects unknown tags and explains how to include dynamic markup', t => {
  const { run } = project(t, {
    'bad.html': '<pr-button></pr-button><pr-no-such-tag></pr-no-such-tag>',
    'app.js': "document.createElement('pr-picker')",
  })
  for (const result of [
    run('registrations', 'bad.html'),
    run('registrations', 'app.js', '--include=pr-no-such-tag'),
  ]) {
    assert.equal(result.status, 2)
    assert.equal(result.stdout, '')
    assert.match(result.stderr, /Unknown Playroom tag: pr-no-such-tag/)
  }
  const empty = run('registrations', 'app.js')
  assert.equal(empty.status, 2)
  assert.match(empty.stderr, /--include=pr-name/)
  const explicit = run('registrations', '--include=pr-picker', 'app.js')
  assert.equal(explicit.status, 0, explicit.stderr)
  assert.match(explicit.stdout, /definePicker\(\)/)
})

test('check follows a classic bundle marker and reports the exact missing registration', t => {
  const { run, write } = project(t, {
    'index.html': '<link rel="stylesheet" href="playroom.css"><link rel="stylesheet" href="elements.css">' +
      '<pr-picker></pr-picker><pr-button></pr-button><script defer src="./radio.js"></script>',
    'other.mjs': "import { defineButton } from 'playroom-theme/elements'; defineButton()",
  })
  const entry = run('registrations', 'index.html')
  assert.equal(entry.status, 0, entry.stderr)
  const build = source => {
    write('radio.mjs', source)
    write('radio.js', bundle(source, {
      format: 'iife', banner: { js: '// playroom-source: ./radio.mjs' },
    }).code)
    return run('check', 'index.html')
  }
  const missing = build(entry.stdout.replace('defineButton()', ''))
  assert.equal(missing.status, 1)
  assert.match(missing.stderr, /pr-button has no visible registration.*defineButton\(\)/)
  assert.doesNotMatch(missing.stderr, /pr-picker/)
  const fixed = build(entry.stdout)
  assert.equal(fixed.status, 0, fixed.stderr)
})

test('check identifies classic autoLinks and inspect calls independently and ignores comments', t => {
  const { run, write } = project(t, {
    'index.html': '<script defer src="links.js"></script><script defer src="./mount.js"></script>',
    'mount.js': 'window.Playroom?.autoLinks?.(document)\nPlayroom.inspect()',
  })
  const missing = run('check')
  assert.equal(missing.status, 1)
  assert.match(missing.stderr, /mount\.js:1:\d+ Playroom\.autoLinks\(\) needs auto-links\.js/)
  assert.match(missing.stderr, /mount\.js:2:\d+ Playroom\.inspect\(\) needs devtools\.js/)
  write('index.html', '<script src="dist/auto-links.js?v=20"></script>' +
    '<script src="dist/devtools.js"></script><script src="./mount.js"></script>')
  assert.equal(run('check').status, 0)
  write('index.html', '<script>// Playroom.autoLinks()\nconst message = "Playroom.autoLinks()"</script>')
  assert.equal(run('check').status, 0)
})

for (const [names, limit] of [
  [['defineButton'], 3500],
  // Only picker registrations pay for watching replaced choices.
  // 0.26 adds pr-update, visitor-only pr-change and stale binding checks.
  [['definePicker'], 4300],
  [['definePicker', 'defineSequence'], 5000],
  [['defineGrid'], 4300],
  [['defineCatalog'], 8300],
  [['defineConnected'], 14650],
]) {
  test(names.join(' + ') + ' stays within its public import budget', () => {
    const entry = "import { " + names.join(', ') + " } from 'playroom-theme/elements'\n" +
      names.map(name => name + '()').join('\n')
    const { bytes, inputs } = bundle(entry)
    assert.ok(bytes <= limit, names + ' weighs ' + bytes + ' gzip bytes, budget ' + limit)
    if (names.includes('definePicker'))
      assert.doesNotMatch(inputs.join('\n'), /(?:^|[/\\])(?:collection|progress|grid)\.m?js$/m)
  })
}

test('Treehouse ships one small registration bundle across all eight routes', () => {
  const { readFileSync, readdirSync } = require('node:fs')
  const pages = join(root, 'after-school', 'sector-v')
  const file = join(root, 'after-school', 'registrations', 'sector-v.js')
  const routes = readdirSync(pages).filter(path => path.endsWith('.html'))
  assert.ok(routes.length >= 8)
  for (const route of routes) {
    const html = readFileSync(join(pages, route), 'utf8')
    assert.equal(html.split('../registrations/sector-v.js').length, 2, route)
    assert.doesNotMatch(html, /dist\/elements\.js/, route)
  }
  const size = gzipSync(readFileSync(file)).length
  assert.ok(size <= 17.25 * 1024, 'Treehouse registrations reached ' + size + ' gzip bytes')
})
