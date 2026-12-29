// node test/lab6.mjs [chromium firefox webkit]
// PLAYROOM_THEME can point at an extracted package to exercise the consumer.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const theme = process.env.PLAYROOM_THEME
const { server, base } = await exampleServer(theme && pathToFileURL(resolve(theme) + '/'))
const engines = process.argv.slice(2)
try {
  for (const name of engines.length ? engines : ['chromium']) {
    const browser = await { chromium, firefox, webkit }[name].launch()
    try {
      await inspect(browser)
      console.log(name, 'Layout Lab 6 · placement, travel, focus, tracks, cues, reduced motion and ZIP')
    } finally {
      await browser.close()
    }
  }
} finally {
  server.close()
}

async function inspect(browser) {
  const page = await browser.newPage({ viewport: { width: 1240, height: 960 }, reducedMotion: 'no-preference' })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  page.on('response', res => { if (res.status() >= 400) errors.push(res.url()) })
  const contains = (id, text) => page.waitForFunction(
    ([id, text]) => document.getElementById(id).textContent.includes(text), [id, text])
  const expected = base + 'docs/research/layout-lab/interactions.html'
  await page.goto(expected)
  await page.evaluate(() => document.fonts.ready)
  await contains('placement', 'At the hatch')
  await page.locator('#rooms [data-key=titan]').press('Enter')
  await contains('enter', 'Titan')
  await page.locator('#map [data-key=mars]').press('Space')
  assert.equal(await page.getAttribute('#rooms [data-key=mars]', 'aria-pressed'), 'true')
  await page.locator('#narrow').press('Enter')
  await contains('placement', 'Lower deck')
  await contains('attempts', 'center of Mars')
  assert.equal(await page.locator('#outlines i').count(), 1)
  await page.locator('#inspect').uncheck()
  assert.ok(!await page.isVisible('#outlines'))
  await page.locator('#width').press('Home')
  await contains('placement', 'Text link only')
  assert.ok(!await page.isVisible('#enter'))
  assert.ok(await page.isVisible('#visit'))
  await page.locator('#wide').click()
  await contains('placement', 'At the hatch')

  await page.locator('#start').press('Enter')
  await contains('state', 'Opening')
  await page.locator('#pause').press('Space')
  await contains('state', 'Paused')
  await page.locator('#time').press('Home')
  await page.locator('#time').press('PageUp')
  const offset = Number(await page.inputValue('#time'))
  assert.ok(offset > 0 && offset < 900)
  await page.locator('#reverse').press('Enter')
  await contains('state', 'Closed')
  await contains('cues', 'Silent')
  assert.equal(await page.locator('.port.open').count(), 0)
  await page.locator('#start').click()
  await page.waitForFunction(() => document.getElementById('state').textContent === 'Open')
  assert.equal(await page.locator('.port.open').count(), 3)
  assert.equal(await page.locator('#cues li').filter({ hasText: 'Opening latch' }).count(), 3)

  await page.locator('#enter').press('Enter')
  const cancel = page.locator('dialog[open] button')
  await cancel.waitFor()
  assert.equal(await cancel.evaluate(el => el === document.activeElement), true)
  await page.keyboard.press('Escape')
  await contains('tripStatus', 'canceled')
  assert.ok(await page.locator('#enter').evaluate(el => el === document.activeElement))
  await page.selectOption('#delay', 'error')
  await page.locator('#visit').click()
  await contains('tripStatus', 'failed')
  await page.selectOption('#delay', 'fast')
  await page.locator('#visit').click()
  await contains('tripStatus', 'Arrived at Mars')
  assert.equal(page.url(), expected)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForSelector('#time:disabled')
  await page.locator('#reverse').click()
  await contains('state', 'Closed')
  await contains('cues', 'reduced motion')
  for (const width of [320, 390, 768, 930, 1024]) {
    await page.setViewportSize({ width, height: 780 })
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), width + ' px overflow')
    assert.ok(await page.locator('#map [data-key=mars]').evaluate(el => {
      el.scrollIntoView({ block: 'center' })
      const r = el.getBoundingClientRect()
      return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
    }), width + ' px center blocked')
  }
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()])
  assert.equal(download.suggestedFilename(), 'pocket-observatory.zip')
  assert.equal(await download.failure(), null)
  assert.deepEqual(errors, [])
}
