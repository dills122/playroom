// Exercise the public project path without depending on a developer server.
import { exampleServer } from './server.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const {server,base} = await exampleServer()
process.env.PLAYROOM_BASE = base
try {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    await page.goto(base + 'worlds/')
    await page.click('[data-mode="study"]')
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 800 })
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    for (const button of await page.locator('.picker button').all()) {
      await button.click()
      assert.equal(await button.getAttribute('aria-pressed'), 'true')
    }
    assert.equal(await page.locator('article .example svg:visible').count(), 3)
    await page.click('aside a')
    await page.click('#buildSite')
    await page.fill('#linkText', 'Beyond the hills. '.repeat(85))
    await page.click('#linkApply')
    await page.click('#trySite')
    const preview = page.frameLocator('#sitePreview iframe')
    assert.equal(await preview.locator('nav a').count(), 9)
    await preview.getByRole('link', { name: 'Launch pad' }).click()
    await page.setViewportSize({ width: 390, height: 844 })
    const room = preview.locator('section[aria-label="Launch pad"]')
    await room.waitFor()
    assert.ok(await preview.locator('#map').evaluate((node) => node.clientHeight >= 44))
    assert.ok(await room.evaluate((node) => node.scrollHeight > node.clientHeight))
    await room.locator('a').first().click()
    await preview.locator('section[aria-label="Moon lab"]').waitFor()
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
  for (const name of ['plaza', 'cabinet', 'channel-99']) await import('./' + name + '.mjs')
} finally {
  server.close()
}
