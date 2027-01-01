// Static halves of the wiring warnings. The codes match the console warnings.
const test = require('node:test')
const assert = require('node:assert/strict')
const { mkdtempSync, writeFileSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const { spawnSync } = require('node:child_process')

const cli = resolve(__dirname, '../src/check.cjs')
const head =
  '<link href="playroom.css" rel="stylesheet"><link href="elements.css" rel="stylesheet">' +
  '<script src="elements.js"></script>\n'
const choices = '<option value="a">A</option><option value="b">B</option>'

function check(t, files) {
  const cwd = mkdtempSync(join(tmpdir(), 'playroom-wiring-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  for (const [name, source] of Object.entries(files)) writeFileSync(join(cwd, name), source)
  const result = spawnSync(process.execPath, [cli, 'check'], { cwd, encoding: 'utf8' })
  assert.ifError(result.error)
  return { status: result.status, lines: result.stderr.trim().split('\n').filter(Boolean) }
}

const codes = (lines, code) => lines.filter((line) => line.includes(code))

test('PR-W1 names a repeated id that something connects by', (t) => {
  const { status, lines } = check(t, {
    'index.html': head + [
      '<div id="alpha"></div>',
      '<div id="alpha"></div>',
      '<button aria-controls="alpha"></button>',
      '<pr-dialog id="file"><dialog></dialog></pr-dialog>',
      '<pr-dialog id="file"><dialog></dialog></pr-dialog>',
    ].join('\n'),
  })
  assert.equal(status, 1)
  assert.equal(codes(lines, 'PR-W1').length, 2, lines.join('\n'))
  assert.match(lines.join('\n'), /index\.html:3:\d+ PR-W1 .*"alpha"/)
  assert.match(lines.join('\n'), /index\.html:6:\d+ PR-W1 .*"file"/)
})

test('PR-W1 leaves alone scoped targets, unused repeats, comments and templates', (t) => {
  const dialog = '<section data-pr-scope><button data-pr-open="file"></button>' +
    '<pr-dialog id="file"><dialog></dialog></pr-dialog></section>'
  const { status, lines } = check(t, {
    'index.html': head + dialog + dialog + [
      '<svg><g id="icon"></g></svg><svg><g id="icon"></g></svg>',
      '<!-- <pr-dialog id="once"></pr-dialog> -->',
      '<template><div id="once"></div></template>',
      '<pr-dialog id="once"><dialog></dialog></pr-dialog>',
      '<div id="{{row}}" aria-controls="x"></div><div id="{{row}}"></div>',
    ].join('\n'),
  })
  assert.deepEqual(lines, [])
  assert.equal(status, 0)
})

test('PR-W2 names data-pr-link on something that cannot share a selection', (t) => {
  const { status, lines } = check(t, {
    'index.html': head + [
      '<input type="radio" name="s" value="a" data-pr-link="station">',
      '<div data-pr-link="station"></div>',
      `<select data-pr-link="station">${choices}</select>`,
    ].join('\n'),
    'Radio.tsx': 'export const Radio = () => <><input type="radio" data-pr-link="x" />' +
      '<Picker data-pr-link="x" /><my-menu data-pr-link="x" /></>',
  })
  assert.equal(status, 1)
  assert.equal(codes(lines, 'PR-W2').length, 3, lines.join('\n'))
  assert.match(lines.join('\n'), /index\.html:2:\d+ PR-W2 .*<input type="radio">/)
  assert.match(lines.join('\n'), /index\.html:3:\d+ PR-W2 .*<div>/)
  assert.match(lines.join('\n'), /Radio\.tsx:1:\d+ PR-W2 .*<input type="radio">/)
})

test('PR-W3 names data-pr-scope on the panel or output that has to follow an outer choice', (t) => {
  const { status, lines } = check(t, {
    'index.html': head + [
      `<select data-pr-link="channel">${choices}</select>`,
      '<section data-pr-scope data-pr-panel="channel" data-key="a">Red</section>',
      '<output data-pr-scope data-pr-output="channel">a</output>',
      // A panel with its own control inside is a separate, working widget.
      `<section data-pr-scope data-pr-panel="channel" data-key="b">` +
        `<select data-pr-link="channel">${choices}</select></section>`,
    ].join('\n'),
  })
  assert.equal(status, 1)
  assert.equal(codes(lines, 'PR-W3').length, 2, lines.join('\n'))
  assert.match(lines.join('\n'), /index\.html:3:\d+ PR-W3 /)
  assert.match(lines.join('\n'), /index\.html:4:\d+ PR-W3 /)
})

test('PR-W4 names links.refresh handed over as a listener', (t) => {
  const { status, lines } = check(t, {
    'index.html': '<script src="auto-links.js"></script>\n<script>\n' +
      'const links = Playroom.autoLinks(document)\n' +
      "addEventListener('resize', links.refresh)\n" +
      '</script>',
    'app.js': [
      "import { autoLinks } from 'playroom-theme/auto-links'",
      'window.tv = autoLinks(document)',
      "button.addEventListener('click', window.tv.refresh, { once: true })",
      'button.onclick = tv.refresh',
      // None of these pass an event to refresh.
      "button.addEventListener('click', () => tv.refresh())",
      "button.addEventListener('click', other.refresh)",
      'const later = tv.refresh()',
      "const text = 'addEventListener(x, tv.refresh)'",
    ].join('\n'),
  })
  assert.equal(status, 1)
  assert.equal(codes(lines, 'PR-W4').length, 3, lines.join('\n'))
  for (const warning of codes(lines, 'PR-W4')) assert.match(warning, /refreshes every group.*Use \(\) => .*\.refresh\(\)/)
  assert.match(lines.join('\n'), /index\.html:4:\d+ PR-W4 /)
  assert.match(lines.join('\n'), /app\.js:3:\d+ PR-W4 /)
  assert.match(lines.join('\n'), /app\.js:4:\d+ PR-W4 /)
})
