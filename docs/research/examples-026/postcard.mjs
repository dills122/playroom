// Run from the repository root. --burst reproduces the rapid history writes found by Bombadil.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { exampleServer } from '../../../test/worlds/server.mjs'

const interval = process.argv.includes('--burst') ? 14 : 180
// Keep the browser's normal navigation limit. Playwright disables it by default.
const browser = await chromium.launch({ ignoreDefaultArgs: ['--disable-ipc-flooding-protection'] })
const { server, base } = await exampleServer()
try {
  const page = await browser.newPage()
  page.on('console', (msg) => {
    if (msg.type() === 'warning') console.warn(msg.text())
  })
  await page.goto(base + 'examples/post/')
  await page.locator('textarea').fill('Private note')
  const outcome = await page.evaluate(async (delay) => {
    const buttons = [...document.querySelectorAll('#scenes button')]
    const next = document.querySelector('#next')
    const front = document.querySelector('#front')
    const position = document.querySelector('#position')
    const start = performance.now()
    for (let step = 1; step <= 220; step++) {
      next.click()
      await new Promise((resolve) => setTimeout(resolve, delay))
      const index = step % buttons.length
      const expected = buttons[index]
      const image = expected.querySelector('img')
      const active = buttons.filter((el) => el.ariaPressed === 'true')
      const visual = active.length === 1 && active[0] === expected && front.src === image.src &&
        front.alt === image.alt && position.textContent.trim() === (index + 1) + ' / ' + buttons.length
      const hash = '#picture/' + expected.dataset.key
      if (!visual || location.hash !== hash || location.search) {
        return { step, elapsedMs: Math.round(performance.now() - start), visual, expected: hash, actual: location.hash }
      }
    }
    return null
  }, interval)
  assert.equal(outcome, null, JSON.stringify(outcome))
  console.log('220 selections matched the thumbnail, image, alt text, counter and address.')
} finally {
  await browser.close()
  server.close()
}
