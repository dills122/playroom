import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'

// The rest of the Pages suite runs with reduced motion. Exercise the actual
// departure and reveal here, including a document slower than the old reset.
export async function treehouse(browser, site) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'no-preference',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const base = new URL('after-school/sector-v/', site)
  try {
    await page.goto(new URL('index.html', base).href)
    await page.locator('#pins [data-key=command]').click()
    const enter = page.locator('.enter-pin')
    await enter.press('Enter')
    await page.waitForSelector('html.diving')
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('html.departing, html.diving').count(), 0)
    assert.ok(await enter.isVisible(), 'Escape should keep the selected room open')

    const room = new URL('command.html', base).href
    // A pending navigation blocks automation in some engines. Sample the
    // outgoing document itself and inspect the results from its successor.
    await page.evaluate(() => {
      const [top, bottom] = document.querySelectorAll('.transit > div')
      let sealed = false
      function watch() {
        const a = top.getBoundingClientRect()
        const b = bottom.getBoundingClientRect()
        const covered = a.top <= 0 && a.bottom >= b.top && b.bottom >= innerHeight
        if (!sealed && covered) {
          sealed = true
          sessionStorage.setItem('test.covered', 'yes')
        }
        if (sealed && !covered) sessionStorage.setItem('test.flash', 'yes')
        else requestAnimationFrame(watch)
      }
      watch()
    })
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        const [top, bottom] = document.querySelectorAll('.transit > div')
        const a = top.getBoundingClientRect()
        const b = bottom.getBoundingClientRect()
        window.startsCovered = a.top <= 0 && a.bottom >= b.top && b.bottom >= innerHeight
      })
    })
    await page.route(
      room,
      async (route) => {
        await wait(2900)
        await route.continue()
      },
      { times: 1 }
    )
    await enter.press('Enter')
    await page.waitForURL(room)
    const result = await page.evaluate(() =>
      ['test.covered', 'test.flash'].map((key) => sessionStorage.getItem(key))
    )
    assert.deepEqual(result, ['yes', null], 'Keep both panels closed while the room loads')
    assert.ok(await page.evaluate(() => window.startsCovered), 'Reveal only after the room is ready')
    await page.waitForSelector('.transit', { state: 'hidden' })
    await page.locator('#name').waitFor()
    await page.goBack()
    await enter.waitFor()
    assert.equal(new URL(page.url()).searchParams.get('room'), 'command')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForSelector('html.still')
    await enter.press('Enter')
    await page.waitForURL(room)
    assert.equal(await page.evaluate(() => window.startsCovered), false)
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
}
