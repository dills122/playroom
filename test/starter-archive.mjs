// Run after npm run build && npm run build:starters. Requires npm and unzip.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { buildSync } from 'esbuild'

const dir = mkdtempSync(join(tmpdir(), 'playroom-office-'))
try {
  const archive = resolve('starters/playroom-theme.tgz')
  const bytes = readFileSync(archive)
  const integrity = 'sha512-' + createHash('sha512').update(bytes).digest('base64')
  for (const lesson of ['astro/pinecone-fm', 'moon-mail/moon-mail', 'bubble-bay/bubble-bay']) {
    const zip = `starters/${lesson}.zip`
    const read = path => execFileSync('unzip', ['-p', zip, path], { maxBuffer: 4 * 1024 * 1024 })
    assert.ok(read('playroom-theme.tgz').equals(bytes), lesson + ' ZIP has a stale package')
    assert.equal(JSON.parse(read('package.json')).dependencies['playroom-theme'], 'file:playroom-theme.tgz')
    const lock = JSON.parse(read('package-lock.json'))
    const entry = lock.packages['node_modules/playroom-theme']
    assert.equal(entry.resolved, 'file:playroom-theme.tgz')
    assert.equal(entry.integrity, integrity, lesson + ' ZIP has a stale lockfile')
    assert.equal(entry.version, JSON.parse(readFileSync('package.json')).version)
  }
  writeFileSync(join(dir, 'package.json'), '{"private":true}')
  execFileSync('npm', ['install', '--offline', '--ignore-scripts', '--no-fund', '--no-audit', archive], { cwd: dir })
  const site = 'adventures/lady-international'
  for (const file of ['office.js', 'sound.js', 'sound'])
    cpSync(join(site, file), join(dir, file), { recursive: true })
  const result = buildSync({
    absWorkingDir: dir, entryPoints: ['office.js'], bundle: true,
    loader: { '.mp3': 'dataurl', '.vtt': 'text' },
    format: 'iife', minify: true, write: false, metafile: true,
    banner: { js: '// playroom-source: ./office.js' },
  })
  const installed = Object.keys(result.metafile.inputs).filter(name => name.startsWith('node_modules/playroom-theme/'))
  assert.ok(installed.some(name => name.endsWith('/discoveries.mjs')))
  assert.ok(installed.some(name => name.endsWith('/sound.mjs')))
  assert.ok(readFileSync(join(site, 'app.js')).equals(result.outputFiles[0].contents),
    'Office bundle differs from the build using the starter package')
  for (const css of ['playroom', 'connected', 'composition', 'elements']) {
    const file = `dist/${css}.css`
    assert.ok(readFileSync(join(dir, 'node_modules/playroom-theme', file)).equals(readFileSync(file)), file)
  }
  console.log('All three Astro ZIPs contain the same package and the installed office build matches byte for byte.')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
