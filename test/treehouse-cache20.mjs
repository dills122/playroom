// Opt-in check for a real back/forward cache restore. Playwright's standard
// headless profile normally reloads the page. Use a fresh temporary profile
// and full Chromium. A cold load cannot pass the persisted assertion.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const pkg = process.env.PLAYROOM_CONSUMER
const { server, base } = await exampleServer(pkg &&
  pathToFileURL(resolve(pkg, 'node_modules/playroom-theme') + '/'))
let browser
try {
  browser = await chromium.launchPersistentContext('', {
    channel: 'chromium', headless: true,
    ignoreDefaultArgs: ['--disable-back-forward-cache'],
    args: ['--enable-features=BackForwardCache'],
    viewport: { width: 1100, height: 700 }, reducedMotion: 'no-preference',
  })
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(10000)
  await page.addInitScript(() => {
    window.restoreCount = 0
    addEventListener('pageshow', event => {
      if (event.persisted) window.restoreCount++
      window.shown = true
    })
    addEventListener('pagehide', () => { window.shown = false })
  })
  await page.goto(base + 'after-school/sector-v/')
  for (const [i, key] of ['command', 'lookout'].entries()) {
    await page.locator('.rooms [data-room=' + key + ']').click()
    await page.locator('.enter-pin').click()
    await page.waitForURL(url => url.pathname.endsWith('/' + key + '.html'))
    await page.waitForSelector('dialog[data-pr-travel=idle]:not([open])', { state: 'attached' })
    await page.goBack({ waitUntil: 'commit' })
    await page.waitForFunction(() => document.body?.dataset.page === 'tree' && window.shown)
    const state = await page.evaluate(() => ({
      restores: window.restoreCount,
      travel: document.querySelector('dialog[data-pr-travel]').dataset.prTravel,
      dirty: !!document.querySelector('dialog[open], .sealed, .diving, .arriving, .revealing'),
      active: document.activeElement.dataset.trip,
      pin: document.activeElement.matches('.enter-pin'),
      reason: performance.getEntriesByType('navigation')[0]?.notRestoredReasons?.toJSON?.(),
    }))
    assert.equal(state.restores, i + 1, 'Chromium must reuse the page. ' + JSON.stringify(state))
    assert.equal(state.travel, 'idle')
    assert.equal(state.dirty, false)
    assert.equal(state.active, key)
    assert.ok(state.pin)
  }
  assert.deepEqual(errors, [])
  console.log('Chromium restored the same treehouse twice with clean shutters, idle travel and the right focus')
} finally {
  await browser?.close()
  server.close()
}
