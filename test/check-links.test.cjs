const test = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')

function fixture(t, html) {
  const dir = mkdtempSync(join(tmpdir(), 'playroom-urls-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  mkdirSync(join(dir, 'output', 'rooms'), { recursive: true })
  writeFileSync(join(dir, 'output', 'rooms', 'index.html'), html)
  writeFileSync(join(dir, 'output', 'happy day.html'), '<p id="hé&amp;y">Hello</p><a name=old></a>')
  writeFileSync(join(dir, 'output', 'read.pdf'), 'example')
  symlinkSync(dir, join(dir, 'output', 'away'), 'dir')
  return (...args) => spawnSync(process.execPath, [resolve('src/check.cjs'), 'links', 'output', ...args],
    { cwd: dir, encoding: 'utf8' })
}

test('static links resolve from real pages, including entities, legacy names, bases and index files', t => {
  const run = fixture(t, `<base href="../">
    <A data-flag="x > y" HREF='happy%20day.html?x=1&amp;y=2#h%C3%A9%26y'>Hi</A>
    <a href="happy day.html#old">Old</a><area href="/rooms/#TOP">
    <a href="rooms#?a=b">Filters</a><a href="/read.pdf#page=4">Read</a>
    <a href="//elsewhere.invalid/">Elsewhere</a><a href="mailto:info@example.org">E</a>
    <!-- <a href="missing.html"> --><script>const test = '<a href="missing.html">'</script>`)
  const result = run('rooms')
  assert.equal(result.status, 0, result.stderr)
  assert.equal(run('../').status, 2)
  assert.equal(run('away').status, 2)
})

test('reports broken pages, invalid fragments and links through symlinks with source lines', t => {
  const run = fixture(t, `<main id=one>
<a href="#one">OK</a><a href="missing.html">bad</a>
<area href="../happy%20day.html#wrong">
<a href="../away/output/rooms/">bad</a>
<a href="%zz">bad URL</a></main>`)
  const result = run()
  assert.equal(result.status, 1)
  assert.match(result.stderr, /index\.html:2 Missing local file "missing.html"/)
  assert.match(result.stderr, /index\.html:3 Missing fragment in happy day.html/)
  assert.match(result.stderr, /index\.html:4 Missing local file/)
  assert.match(result.stderr, /index\.html:5 Invalid local URL/)
  assert.equal(result.stderr.trim().split('\n').length, 4)
})
