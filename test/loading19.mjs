// node test/loading19.mjs [chromium firefox webkit]
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const theme = process.env.PLAYROOM_CONSUMER &&
  pathToFileURL(resolve(process.env.PLAYROOM_CONSUMER, 'node_modules/playroom-theme') + '/')
const { server, base } = await exampleServer(theme)
const engines = process.argv.slice(2)
const url = base + 'starters/loading/index.html'
try {
  for (const name of engines.length ? engines : ['chromium', 'firefox', 'webkit']) {
    const browser = await { chromium, firefox, webkit }[name].launch()
    try {
      await exercise(browser)
      console.log(name, 'Tidepool · loading, interruption, retry, progress, Back, blocked storage and static HTML')
    } finally { await browser.close() }
  }
} finally { server.close() }

async function exercise(browser) {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', err => errors.push(err.message))
  p.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
  })
  p.setDefaultTimeout(7000)
  await p.goto(url)
  const ready = () => p.waitForSelector('pr-picture[data-image=ready]')
  const progress = n => p.waitForFunction(value => document.querySelector('progress').value === value, n)
  await ready()
  await p.evaluate(() => document.fonts.ready)
  const original = await p.locator('#beach').boundingBox()
  await p.locator('#slow').press('Enter')
  assert.equal(await p.getAttribute('#beach', 'aria-busy'), 'true')
  assert.ok(await p.isVisible('#placeholder'))
  // The skeleton lives in dist/studio.css, but this drawing belongs to the site.
  const background = await p.locator('#placeholder').evaluate(el => getComputedStyle(el).backgroundImage)
  assert.ok(background.includes(new URL('preview.svg', url).href), background)
  await p.locator('input[value=crab]').press('Space')
  await progress(1)
  await p.locator('#fail').press('Enter')
  await p.waitForSelector('pr-picture[data-image=error]')
  assert.equal(await p.getAttribute('#beach', 'aria-busy'), 'false')
  assert.ok(Math.abs((await p.locator('#beach').boundingBox()).height - original.height) < 0.5)
  await p.locator('#retry').press('Enter')
  await ready()
  assert.ok(await p.isHidden('#retry'))
  await p.click('#slow')
  await ready()
  await p.locator('a[href*="doorway"]').click()
  await p.waitForURL('**/doorway/index.html')
  await p.goBack()
  await progress(1)
  assert.ok(await p.isChecked('input[value=crab]'))
  assert.match(await p.textContent('#hint'), /pink shell/)
  await p.check('input[value=shell]')
  await p.check('input[value=star]')
  await progress(3)
  await p.reload()
  await progress(3)
  for (const width of [320, 390, 768, 1160]) {
    await p.setViewportSize({ width, height: 850 })
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  const offline = await browser.newPage({ javaScriptEnabled: false })
  await offline.goto(url)
  assert.ok(await offline.isVisible('pr-picture img'))
  assert.ok(await offline.isVisible('a[href*="doorway"]'))
  assert.ok(await offline.isHidden('#experiments'))
  const blocked = await browser.newPage()
  await blocked.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('Storage unavailable', 'SecurityError') }
  }))
  await blocked.goto(url)
  await blocked.check('input[value=star]')
  assert.equal(await blocked.textContent('#count'), '1 of 3')
  assert.ok(await blocked.isVisible('#storage'))
  assert.deepEqual(errors, [])
}
