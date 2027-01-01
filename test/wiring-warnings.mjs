// A connection that can never work says so in the console, with a stable code.
// A healthy or recovering page stays quiet.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium, firefox, webkit } from 'playwright'

const consumer = process.env.PLAYROOM_CONSUMER
const pkg = consumer ? resolve(consumer, 'node_modules/playroom-theme') : process.cwd()
const script = (name) => ({ path: resolve(pkg, 'dist', name + '.js') })
const select = (name, ...keys) =>
  `<select data-pr-link="${name}">${keys.map((key) => `<option>${key}</option>`).join('')}</select>`
const output = (name) => `<output data-pr-output="${name}"></output>`
// Longer than the quiet period the helper waits before it reports a group.
const later = 6000

const requested = process.argv.slice(2)
for (const engine of requested.length ? requested : ['chromium', 'firefox', 'webkit']) {
  const browser = await { chromium, firefox, webkit }[engine].launch()
  try {
    for (const run of [healthy, radio, scopeOnView, refreshListener, stuck, handled,
      recovered, nestedView, duplicateDialog]) {
      const p = await browser.newPage()
      const errors = [], warnings = []
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('console', (m) => { if (m.type() === 'warning') warnings.push(m.text()) })
      p.setDefaultTimeout(4500)
      await p.clock.install()
      await run(p, warnings)
      assert.deepEqual(errors, [], run.name)
      await p.close()
    }
    console.log(engine, 'wiring warnings · radio, scope, refresh listener, stuck groups and duplicate ids')
  } finally { await browser.close() }
}

async function setup(p, html, scripts = ['auto-links']) {
  await p.setContent('<main id="root">' + html + '</main>')
  for (const name of scripts) await p.addScriptTag(script(name))
}
function link(p, options = '{}') {
  return p.evaluate(`window.links = Playroom.autoLinks(document.querySelector('main'), ${options}); 0`)
}

// Give console messages a turn to arrive after the clock moves.
async function wait(p, ms = later) {
  await p.clock.runFor(ms)
  await p.evaluate(() => 0)
}
function only(warnings, pattern, label) {
  assert.equal(warnings.length, 1, label + ': ' + JSON.stringify(warnings))
  assert.match(warnings[0], pattern, label)
}

async function healthy(p, warnings) {
  await setup(p, select('a', 'x', 'y') + output('a'))
  await link(p)
  await wait(p, 60000)
  assert.deepEqual(warnings, [])
}

async function radio(p, warnings) {
  await setup(p, '<input type="radio" value="a" data-pr-link="station">' + output('station'))
  // A permanent mistake is reported at once, even when the app listens.
  await link(p, '{ onError() {} }')
  await wait(p, 0)
  only(warnings, /^PR-W2 station: <input> cannot share a selection\./, 'radio')
  await p.evaluate(() => links.refresh())
  await wait(p)
  assert.equal(warnings.length, 1, 'radio repeats: ' + JSON.stringify(warnings))
  warnings.length = 0
  await setup(p, '<input type="radio" data-pr-link="n">' + output('n'))
  await p.evaluate(() => document.addEventListener('pr-link-error', e => e.preventDefault()))
  await link(p)
  await wait(p)
  assert.deepEqual(warnings, [], 'cancel a permanent warning')
}

async function scopeOnView(p, warnings) {
  for (const view of ['<section data-pr-scope data-pr-panel="channel" data-key="x">X</section>',
    '<output data-pr-scope data-pr-output="channel"></output>']) {
    warnings.length = 0
    await setup(p, select('channel', 'x', 'y') + output('channel') + view)
    await link(p)
    await wait(p)
    only(warnings, /^PR-W3 Move data-pr-scope inside/, view)
    await p.evaluate(() => { links.refresh(); })
    await wait(p)
    assert.equal(warnings.length, 1, 'scope repeats: ' + JSON.stringify(warnings))
    await p.evaluate(() => links.destroy())
  }
}

async function refreshListener(p, warnings) {
  await setup(p, '<button>Again</button>' + select('a', 'x', 'y') + output('a'))
  await link(p)
  await p.evaluate(() => {
    links.refresh()
    links.refresh('a')
  })
  await wait(p, 0)
  assert.deepEqual(warnings, [])
  await p.evaluate(() => {
    const button = document.querySelector('button')
    button.addEventListener('click', () => document.querySelector('output').value = 'stale')
    button.addEventListener('click', links.refresh)
    button.addEventListener('click', () => { window.refreshed = document.querySelector('output').value })
  })
  await p.locator('button').click()
  await wait(p, 0)
  only(warnings, /^PR-W4 /, 'refresh listener')
  assert.equal(await p.evaluate(() => window.refreshed), 'x')
}

async function stuck(p, warnings) {
  for (const [html, message] of [
    [select('a', 'x', 'y') + select('a', 'x', 'z'), /^PR-W5 .*missing key "y"/],
    [select('a', 'x', 'y'), /^PR-W5 Add a second control/],
    [output('a'), /^PR-W5 Add a control with data-pr-link="a"/],
    ['<pr-picker data-pr-link="a"><button data-key="x">X</button></pr-picker>' + output('a'),
      /^PR-W5 a: waiting for <pr-picker>/],
  ]) {
    warnings.length = 0
    await setup(p, html)
    await link(p)
    await wait(p, 1000)
    assert.deepEqual(warnings, [], 'too early: ' + html)
    await wait(p)
    only(warnings, message, html)
    await p.evaluate(() => links.refresh())
    await wait(p)
    assert.equal(warnings.length, 1, 'stuck repeats: ' + JSON.stringify(warnings))
    await p.evaluate(() => links.destroy())
  }
  // Nothing is left to report once the owner has stopped.
  warnings.length = 0
  await setup(p, output('a'))
  await link(p)
  await p.evaluate(() => links.destroy())
  await wait(p)
  assert.deepEqual(warnings, [])
}

async function handled(p, warnings) {
  const broken = select('a', 'x', 'y') + select('a', 'x', 'z')
  await setup(p, broken)
  await link(p, '{ onError() {} }')
  await wait(p)
  assert.deepEqual(warnings, [], 'onError')

  await setup(p, broken)
  await p.evaluate(() => document.addEventListener('pr-link-error', (e) => e.preventDefault()))
  await link(p)
  await wait(p)
  assert.deepEqual(warnings, [], 'preventDefault')

  // onError never hears about a group that is still waiting.
  await setup(p, output('a'))
  await link(p, '{ onError() {} }')
  await wait(p)
  only(warnings, /^PR-W5 Add a control/, 'waiting with onError')
}

async function recovered(p, warnings) {
  await setup(p, select('a', 'x', 'y') + select('a', 'x') + output('a'))
  await link(p)
  await wait(p, 3000)
  await p.evaluate(() => document.querySelectorAll('select')[1].add(new Option('y')))
  await wait(p)
  assert.equal(await p.evaluate(() => links.groups[0].status), 'ready')
  assert.deepEqual(warnings, [])
}

// A component's own owner must not report a display that follows the page.
async function nestedView(p, warnings) {
  await setup(p, select('a', 'x', 'y') + '<div id="part">' + output('a') + '</div>')
  await p.evaluate(() => {
    window.inner = Playroom.autoLinks(document.querySelector('#part'))
  })
  await link(p)
  await wait(p)
  assert.deepEqual(warnings, [])
  assert.equal(await p.evaluate(() => document.querySelector('output').value), 'x')
}

async function duplicateDialog(p, warnings) {
  const dialog = '<pr-dialog id="file"><dialog><button data-pr-close>Close</button></dialog></pr-dialog>'
  await setup(p, '<button data-pr-open="file">Open</button>' + dialog + dialog, ['elements', 'dialogs'])
  await p.evaluate(() => {
    window.dialogs = Playroom.bindDialogs(document.querySelector('main'))
  })
  await p.evaluate(() => dialogs.refresh())
  await p.locator('[data-pr-open]').click()
  await wait(p, 100)
  only(warnings, /^PR-W1 .*"file"/, 'duplicate dialog')
}
