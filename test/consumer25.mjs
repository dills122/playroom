import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const { server, base } = await exampleServer()
try {
  for (const engine of process.argv.includes('--chromium') ? [chromium] : [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage({ reducedMotion: 'reduce' })
      const errors = []
      page.setDefaultTimeout(5000)
      page.on('pageerror', error => errors.push(error.message))
      await page.addInitScript(() => {
        window.cues = 0
        HTMLAudioElement.prototype.play = async () => { window.cues++ }
        for (const type of ['pr-error', 'pr-link-error']) {
          document.addEventListener(type, e => { throw new Error(e.detail.message || e.detail.error) })
        }
      })
      const open = path => page.goto(base + path)
      const enter = selector => page.press(selector, 'Enter')

      await open('after-school/kids-wb/?show=bit-patrol')
      await enter('[data-mode=comic]')
      await enter('#strip [data-turn]')
      await enter('#next')
      assert.match(await page.getAttribute('#strip img', 'src'), /boo-crew\/panel-1/)
      await page.goBack()
      await page.waitForSelector('#strip img[src="bit-patrol/panel-2.svg"]')
      assert.equal(await page.getAttribute('#lineup [aria-pressed=true]', 'data-key'), 'bit-patrol')

      await open('after-school/sector-v/?cutaway=1')
      await page.waitForSelector('html.online')
      assert.equal(await page.getAttribute('.lever [aria-pressed=true]', 'data-key'), 'inside')
      await enter('.rooms [data-room=command]')
      await page.waitForSelector('.enter-room:focus')
      await page.keyboard.press('Escape')
      await page.waitForSelector('.rooms [data-room=command]:focus')
      assert.equal(await page.locator('.rooms [aria-pressed=true]').count(), 0)

      await open('adventures/lady-international/')
      await page.waitForSelector('#floor .pr-hit')
      await enter('#directory [data-key=budapest]')
      const cues = () => page.evaluate(() => window.cues)
      const initial = await cues()
      await enter('#reports [data-key=witness]')
      await enter('#reports [data-key=witness]')
      assert.equal(await cues(), initial + 1)
      await enter('#next')
      assert.ok(await page.isVisible('#memo'))
      assert.equal(await cues(), initial + 2)

      await open('starters/astro/reuse/')
      await page.waitForSelector('pine-radio[data-ready]')
      const radios = page.locator('pine-radio')
      await radios.first().locator('[data-next]').press('Enter')
      await radios.first().locator('[data-preview]').press('Enter')
      await page.reload()
      await page.waitForSelector('pine-radio[data-ready]')
      assert.deepEqual(await radios.evaluateAll(nodes => nodes.map(el => el.dataset.station)), ['pond', 'pine'])
      assert.deepEqual(await radios.locator('[data-changes]').allTextContents(), ['0', '0'])

      await open('sites/heather-hives/guide.html')
      await page.check('#f-pins')
      const pins = page.locator('#signs [data-action=pin]')
      assert.ok(await pins.count() >= 2)
      while (await pins.count()) {
        const count = await pins.count()
        await pins.first().press('Enter')
        await page.waitForFunction(n => document.querySelectorAll('#signs [data-action=pin]').length === n - 1, count)
        await page.waitForSelector(count === 1 ? '#f-pins:focus' : '#signs [data-action=pin]:focus')
      }
      await open('sites/sprung-floor/classes.html')
      await page.locator('#list [data-action=star]').first().press('Enter')
      await page.waitForSelector('#list [aria-pressed=true]')
      await page.check('#only-starred')
      await enter('#list [data-action=star]')
      await page.waitForSelector('#found:focus')
      assert.ok(await page.isVisible('#empty'))
      assert.deepEqual(errors, [])
      console.log(engine.name(), 'six-site keyboard, history, independent state, sound and removal journeys passed')
    } finally {
      await browser.close()
    }
  }
} finally {
  server.close()
}
