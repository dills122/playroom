import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const dir = process.env.PLAYROOM_CONSUMER
const { server, base } = await exampleServer(dir && pathToFileURL(resolve(dir, 'node_modules/playroom-theme') + '/'))

async function check(page) {
  const start = base + 'trace.html'
  await page.route(start, r => r.fulfill({ contentType:'text/html', body:`<!doctype html>
    <link rel="stylesheet" href="dist/playroom.css">
    <body data-playroom="midnight">
    <main><section data-pr-room id="start">
    <button id="opener" data-pr-open="info">Open</button>
    <button id="substitute">Menu</button>
    <a data-trip href="next.html">Read</a>
    <dialog id="info"><button data-pr-close>Close</button></dialog>
    </section></main>
    <script src="dist/worlds.js"></script>
    <script src="dist/travel.js"></script>
    <script src="dist/motion.js"></script>
    <script src="dist/devtools.js"></script>
    <script>
      const root = document.querySelector('main')
      const tools = Playroom.inspect(document, {open:false})
      const motion = Playroom.coordinateMotion(root, {groups:'#opener'})
      const world = Playroom.worlds(root, {
        history:false, returnTarget:id => id === 'info' && document.querySelector('#substitute')
      })
      const trip = Playroom.travel(document, {navigate() {}})
    </script>` }))
  await page.goto(start)
  await page.locator('a').click()
  await page.waitForFunction(() => trip.state === 'idle')
  const trace = await page.evaluate(async () => {
    await motion.update(true, {instant:true})
    return tools.snapshot().Motion.map(({title, detail}) => [title, detail]).reverse()
  })
  assert.deepEqual(trace, [['Travel','leaving'],['Travel','waiting'],['Travel','arriving'],['Travel','idle'],['Motion','skipped']])
  assert.equal(await page.evaluate(() => {
    try { Playroom.travel(document, {returnKey: () => 'test'}) }
    catch (e) { return e instanceof TypeError }
  }), true)
  const times = () => page.evaluate(() => {
    const css = getComputedStyle(document.body)
    return ['instant','quick','normal','scene'].map(k => {
      const v = css.getPropertyValue('--pr-duration-' + k).trim()
      return Math.round(parseFloat(v) * (v.endsWith('ms') ? 1 : 1000))
    })
  })
  assert.deepEqual(await times(), [100,160,280,430])
  await page.emulateMedia({reducedMotion:'reduce'})
  assert.deepEqual(await times(), [0,0,0,0])

  // Native focus wins. Only choose the alternate when the opener vanishes.
  await page.locator('#opener').press('Enter')
  await page.locator('[data-pr-close]').press('Enter')
  await page.waitForFunction(() => document.activeElement.id === 'opener')
  await page.locator('#opener').press('Enter')
  await page.locator('#opener').evaluate(el => el.remove())
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => document.activeElement.id === 'substitute')
  await page.evaluate(() => { world.destroy(); tools.destroy(); trip.destroy(); motion.destroy() })
  assert.equal(await page.locator('[data-pr-inspector],dialog[data-pr-travel]').count(), 0)

  // A stale marker on a normal visit must never take keyboard focus.
  await page.evaluate(() => {
    sessionStorage.setItem('playroom.travel.return:' + location.pathname, 'stale')
  })
  await page.route(start, r => r.fulfill({contentType:'text/html',body:`
    <script src="dist/travel.js"></script>
    <button id="saved">Saved</button>
    <script>
      const mounted = Playroom.travel(document, {
        returnKey: link => link.id,
        returnTarget: () => document.querySelector('button')
      })
    </script>`}))
  await page.reload()
  await page.waitForFunction(() => !sessionStorage.getItem('playroom.travel.return:' + location.pathname))
  assert.equal(await page.evaluate(() => document.activeElement.id), '')
}

async function postcard(page, blocked) {
  if (blocked) await page.route('**/auto-links.js', r => r.abort())
  await page.goto(base+'after-school/barbie/')
  await page.waitForSelector('#room.interactive', {state:'attached'})
  const launch = page.locator('nav [data-pr-open="postcard"]')
  await launch.press('Enter')
  const flip = page.locator('#flip')
  if (!blocked) {
    await flip.press('Enter')
    await page.locator('#note').waitFor()
    assert.equal(await page.locator('#picnic').isVisible(), true)
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('#postcard[open]') && document.querySelector('#note').hidden)
    await launch.press('Enter')
    await page.locator('#postcard img').waitFor()
    assert.equal(await page.locator('#picnic').isVisible(), false)
  } else {
    assert.equal(await flip.isVisible(), false)
    assert.equal(await page.locator('#picnic').isVisible(), true)
  }
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage({viewport:{width:390,height:822}, reducedMotion:'no-preference'})
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      page.setDefaultTimeout(5000)
      await check(page)
      await postcard(page, false)
      await postcard(page, true)
      assert.deepEqual(errors, [])
      console.log(engine.name(), 'travel and motion traces, duration tokens, return focus, postcard reset and missing helper')
    } finally { await browser.close() }
  }
} finally { server.close() }
