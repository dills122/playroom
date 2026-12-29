// Minimal real navigation. No site styles, camera, CSS transitions or site JS.
// A frame poll stops before pagehide, so sample the final lifecycle event too.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const pkg = process.env.PLAYROOM_CONSUMER && resolve(process.env.PLAYROOM_CONSUMER, 'node_modules/playroom-theme')
const { server, base } = await exampleServer(pkg && pathToFileURL(pkg + '/'))
const from = base + 'leave.html'
const to = base + 'arrive.html'
const page = `<!doctype html><html lang="en"><title>Two documents</title>
<style>
  body { background:white }
  dialog[open] { position:fixed; margin:0; inset:0; width:100%;height:100%;max-width:none;max-height:none;border:0;padding:0 }
  .cover {position:fixed;inset:0;background:navy} [data-pr-travel-controls]{position:relative}
</style>
<script src="dist/travel.js"></script>
<script>
  const cover = document.createElement('div')
  cover.className = 'cover'
  const states = []
  let work, release
  const trip = Playroom.travel(document, {
    cover,
    onState: state => states.push(state),
    leave({signal}) { work = signal },
    arrive() { return new Promise(resolve => { release = resolve }) },
    reset() { states.push('reset') },
  })
  function visible() {
    const b = cover.getBoundingClientRect()
    return cover.closest('dialog').open && b.top <= 0 && b.left <= 0 && b.bottom >= innerHeight && b.right >= innerWidth
  }
  addEventListener('pagehide', () => {
    if (work) sessionStorage.last = JSON.stringify({ covered: visible(), aborted: work.aborted, states })
  })
  document.addEventListener('DOMContentLoaded', () => window.first = visible())
</script>
<body><a id="door" href="arrive.html" data-trip>Go</a><button id="room">Read</button>`

async function check(browser) {
  const p = await browser.newPage({reducedMotion:'no-preference'})
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  p.setDefaultTimeout(8000)
  try {
    for (const url of [from,to]) await p.route(url, r => r.fulfill({contentType:'text/html',body:page}))
    await p.goto(from)
    for (const action of ['finish','escape','reduce']) {
      await p.locator('#door').press('Enter')
      await p.waitForURL(to)
      await p.waitForFunction(() => typeof release === 'function')
      assert.deepEqual(await p.evaluate(() => JSON.parse(sessionStorage.last)), {
        covered:true, aborted:true, states:['leaving','waiting'],
      }, 'The departing page must abort work without exposing the old content')
      assert.ok(await p.evaluate(() => window.first && visible() && !sessionStorage.getItem('playroom.travel')),
        'Hold the next page from its first DOMContentLoaded through a pending reveal')
      if (action === 'escape') await p.keyboard.press('Escape')
      if (action === 'reduce') await p.emulateMedia({reducedMotion:'reduce'})
      if (action !== 'finish') await p.waitForFunction(() => trip.state === 'idle')
      // A completion after Escape or a preference change must not reset twice.
      await p.evaluate(() => release())
      await p.waitForFunction(() => trip.state === 'idle')
      assert.deepEqual(await p.evaluate(() => [visible(), states]), [false,['arriving','reset','idle']])
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.goBack()
      await p.waitForURL(from)
      assert.ok(await p.evaluate(() => !visible() && trip.state === 'idle' && !window.first))
    }
    await p.reload()
    await p.locator('#room').focus()
    assert.ok(await p.evaluate(() => !visible() && !window.first && document.activeElement.id === 'room'))
    assert.deepEqual(errors, [])
  } finally { await p.close() }
}

try {
  for (const engine of [chromium,firefox,webkit]) {
    const browser = await engine.launch()
    try {
      await check(browser)
      console.log(engine.name(), 'native handoff, abort, late completion, reduced motion, Back and reload passed')
    } finally { await browser.close() }
  }
} finally { server.close() }
