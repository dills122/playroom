// Reproduce the two missing-import reports on the original consumer's markup.
import { mkdtempSync, copyFileSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'

const installed = resolve(process.env.PLAYROOM_QA_THEME || '.')
const manifest = JSON.parse(readFileSync(join(installed, 'package.json')))
const checker = join(installed, manifest.bin.playroom)
const dir = mkdtempSync(join(tmpdir(), 'playroom-omission-'))
try {
  const path = join(dir, 'index.html')
  const site = 'test/qualification/sites/orbit'
  const intact = readFileSync(join(site, 'index.html'), 'utf8')
  for (const file of ['planetarium.js', 'sky.js', 'planetarium.css'])
    copyFileSync(join(site, file), join(dir, file))
  function check(source, expected) {
    writeFileSync(path, source)
    const { status, stderr, stdout, error } = spawnSync(
      process.execPath,
      [checker, 'check', 'index.html'],
      { cwd: dir, encoding: 'utf8' }
    )
    if (error) throw error
    const diagnostics = stdout + stderr
    assert.equal(status, expected ? 1 : 0, diagnostics)
    if (expected) assert.match(diagnostics, expected)
    console.log(diagnostics.trim() || 'Intact Orbit Scouts passed')
  }
  check(intact)
  for (const [asset, expected] of [
    ['links.js', /planetarium\.js:\d+:\d+ .*linkControls.*needs links\.js/],
    ['connected.css', /index\.html:\d+:\d+ .*needs connected\.css/],
  ]) {
    const broken = intact
      .split('\n')
      .filter((l) => !l.includes('dist/' + asset))
      .join('\n')
    assert.notEqual(broken, intact)
    check(broken, expected)
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
