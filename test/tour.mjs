import { chromium, firefox, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const engine = process.argv.includes('--firefox')
  ? firefox
  : process.argv.includes('--webkit')
    ? webkit
    : chromium
const browser = await engine.launch()
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1320, height: 940 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(pathToFileURL('docs/v0.11/index.html').href)
  const failed = await page.evaluate(async () => {
    await document.fonts.ready
    const board = document.getElementById('sky')
    const slider = document.getElementById('width')
    const problems = []
    for (let width = 300; width <= 610; width++) {
      slider.value = width
      slider.dispatchEvent(new Event('input'))
      if (board.dataset.fallback || board.querySelector('[data-docked]')) problems.push(width)
    }
    return problems
  })
  assert.deepEqual(
    failed,
    [],
    'Unexpected layout changes at ' + failed.slice(0, 5) + ' through ' + failed.at(-1)
  )
  for (let i = 0; i < 7; i++) {
    await page.selectOption('#site', { index: i })
    for (const width of ['1180', '375', '844']) {
      await page.selectOption('#screen', width)
      // Changing the site and width back to back can cancel the intermediate
      // image request. Wait for both final sources before asking for a decode.
      await page.waitForFunction(() => {
        const pair = [...document.querySelectorAll('.pair img')]
        return pair.length === 2 && pair.every((img) => img.complete && img.currentSrc === img.src)
      })
      await page.evaluate(() =>
        Promise.all([...document.querySelectorAll('.pair img')].map((i) => i.decode()))
      )
    }
  }
  for (const width of [320, 375, 414, 768, 880, 1320]) {
    await page.setViewportSize({ width, height: 800 })
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    )
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      width + 'px'
    )
  }
  assert.deepEqual(errors, [])
  console.log(engine.name(), 'Release tour, 311 widths and 21 comparisons passed.')
} finally {
  await browser.close()
}
