// node test/targets18.mjs [chromium firefox webkit]
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

async function compare(browser, base) {
  const page = await browser.newPage({
    viewport: { width: 1180, height: 850 },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(8000)
  // A below-the-fold preview may not finish loading its fonts until scrolled into view.
  const holdFonts = browser.browserType().name() === 'chromium'
  if (holdFonts) await page.addInitScript(() => {
    if (!location.pathname.endsWith('/playhouse/index.html')) return
    const fonts = document.fonts
    const ready = fonts.ready
    const gate = new Promise(resolve => {
      window.releaseFonts = () => {
        delete fonts.ready
        resolve(ready)
      }
    })
    Object.defineProperty(fonts, 'ready', { configurable: true, value: gate })
  })
  await page.goto(base + 'docs/research/layout-lab/targets.html')
  const count = (selector, n, options) =>
    page.waitForFunction(
      ([query, total]) => document.querySelectorAll(query).length === total,
      [selector, n],
      options
    )
  const status = (text) =>
    page.waitForFunction((s) => document.querySelector('#status').textContent.includes(s), text)
  const site = async (id, rows) => {
    await page.selectOption('#site', id)
    try {
      // Switching sites navigates two complete documents, including their artwork.
      await count('tbody tr', rows, { timeout: 25000 })
    } catch (error) {
      const state = await page.evaluate(() => ({
        status: document.querySelector('#status').textContent,
        rows: document.querySelectorAll('tbody tr').length,
        frames: [...document.querySelectorAll('iframe')].map(({ contentDocument: doc }) => ({
          path: doc?.location.pathname,
          ready: doc?.readyState,
          fonts: doc?.fonts.status,
          targets: doc?.querySelectorAll('[data-visit]:not([hidden])').length,
        })),
      }))
      throw new Error('Failed to compare ' + id + ' ' + JSON.stringify({ state, errors }), { cause: error })
    }
  }
  const preset = (width) => page.click('#presets button[value="' + width + '"]')
  const fits = async () =>
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const second = page.frameLocator('iframe').last()

  await count('tbody tr', 6)
  await page.check('#numbers')
  await count('.number', 12)
  await page.check('#frame')
  await count('.art-box', 2)
  await page.check('#attachment')
  await count('.attached', 1)
  // Small drawings dock Enter on the lawn, wider ones anchor it to the selected room.
  await preset(320)
  await second.locator('.enter-pin').evaluate(el => el.ownerDocument.fonts.ready.then(() => true))
  await page.waitForFunction(() => {
    const doc = document.querySelectorAll('iframe')[1].contentDocument
    return doc.documentElement.clientWidth === 320 && doc.defaultView.getComputedStyle(doc.querySelector('.enter-pin')).rotate === '0deg'
  })
  await preset(1280)
  await page.waitForFunction(() => {
    const doc = document.querySelectorAll('iframe')[1].contentDocument
    return doc.documentElement.clientWidth >= 1240 && doc.querySelector('#pins').clientWidth >= 620 &&
      doc.defaultView.getComputedStyle(doc.querySelector('.enter-pin')).rotate === '-4deg'
  })
  const start = await page.evaluate(() => document.querySelector('.attached').offsetTop)
  await page.selectOption('#target', 'lookout')
  await second.locator('#pins .pr-hit[data-key="lookout"][aria-pressed="true"]').waitFor()
  await page.waitForFunction((y) => document.querySelector('.attached')?.offsetTop < y - 50, start)
  await page.fill('#pad', '30')
  await page.locator('#issues li').filter({ hasText: 'overlap' }).first().waitFor()
  await page.fill('#pad', '0')
  await fits()

  await site('barbie', 8)
  await preset(313)
  await status('Text list')
  await page
    .locator('.facts')
    .first()
    .getByText(/CD studio.*43\.\d+ px/)
    .waitFor()
  await count('.number', 16)
  assert.ok(await page.isDisabled('#attachment'))
  await page.setViewportSize({ width: 320, height: 700 })
  await fits()
  await preset(314)
  await status('Picture')
  await count('.attached', 1)
  await page.selectOption('#target', 'diary')
  await page
    .locator('.facts')
    .last()
    .getByText(/My diary.*px at/)
    .waitFor()
  await preset(1024)
  await page
    .locator('.facts')
    .first()
    .getByText(/Inset 5 px/)
    .waitFor()
  await second.locator('.scene').evaluate((image) => {
    image.parentElement.style.setProperty('--pr-screen-edge', '8px')
  })
  await page
    .locator('.facts')
    .last()
    .getByText(/Inset 8 px/)
    .waitFor()
  const aligned = await second.locator('.scene').evaluate((image) => {
    const doc = image.ownerDocument
    const frame = image.getBoundingClientRect()
    const overlay = doc.querySelector('.hotspots').getBoundingClientRect()
    const edges = [overlay.left - frame.left, overlay.top - frame.top, frame.right - overlay.right,
      frame.bottom - overlay.bottom]
    return edges.every((n) => Math.abs(n - 8) < 1)
  })
  assert.ok(aligned, 'the frame and picture directory use the same screen edge')
  await fits()

  await site('kids-wb', 5)
  assert.ok(await page.isDisabled('#attachment'))
  assert.ok(await page.isDisabled('#frame'))
  await count('.art-box', 0)
  const portrait = second.locator('#faces [data-show]').first()
  await portrait.evaluate((el) => {
    el.style.setProperty('min-width', '1200px', 'important')
    el.parentElement.controller.refresh()
  })
  await page
    .locator('.facts')
    .last()
    .getByText(/Jet Cat.*edge/)
    .waitFor()
  await portrait.evaluate((el) => {
    el.style.removeProperty('min-width')
    el.parentElement.controller.refresh()
  })
  await page
    .locator('.facts')
    .last()
    .getByText(/Arranged/)
    .waitFor()
  await site('playhouse', 7)
  await second.locator('.pr-scene.night').waitFor()
  if (holdFonts) {
    for (const frame of page.frames().slice(1)) await frame.evaluate(() => window.releaseFonts())
  }
  await preset(290)
  await status('Text list')
  await preset(390)
  await status('Picture')
  await count('.art-box', 2)
  await site('fffbi', 5)
  await status('needs 680 px')
  const memos = await Promise.all(
    page
      .frames()
      .slice(1)
      .map((frame) => frame.textContent('#memo'))
  )
  assert.notEqual(memos[0], memos[1])
  await site('nick', 6)
  await count('.number', 10)
  assert.equal(await page.getByText('Off strip').count(), 2)
  await preset(781)
  await count('tbody tr', 9)
  await count('.number', 18)
  await fits()
  assert.deepEqual(errors, [])
}

const { server, base } = await exampleServer()
const engines = process.argv.slice(2)
try {
  for (const name of engines.length ? engines : ['chromium']) {
    const browser = await { chromium, firefox, webkit }[name].launch()
    try {
      await compare(browser, base)
      console.log(name, 'Compare targets · six pairs, desktop and narrow')
    } finally {
      await browser.close()
    }
  }
} finally {
  server.close()
}
