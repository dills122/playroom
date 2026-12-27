// Run from the repository root. Pass --webkit or --firefox for alternative engines.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'

const engine = process.argv.includes('--webkit')
  ? webkit
  : process.argv.includes('--firefox')
  ? firefox
  : chromium
const file = process.argv.find((s) => s.endsWith('.html')) || 'wireframes/index.html'
const browser = await engine.launch()
try {
  const page = await browser.newPage({ offline: true })
  page.setDefaultTimeout(4500)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('requestfailed', (r) => errors.push(r.url().slice(0, 150)))
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text) => {
          window.copied = text
        },
      },
    })
  )
  await page.goto(pathToFileURL(file).href + '#all')
  await page.waitForSelector('dialog[open]')
  const keys = await page
    .locator('#tiles article')
    .evaluateAll((nodes) => nodes.map((n) => n.dataset.key))
  assert.equal(new Set(keys).size, 24)
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
  await page.click('[data-filter="Machines"]')
  assert.equal(await page.locator('#tiles article:visible').count(), 5)
  await page.click('[data-favorite="gears"]')
  await page.click('#favorites')
  assert.equal(await page.locator('#tiles article:visible').count(), 1)
  await page.click('#copy')
  assert.equal(await page.evaluate(() => window.copied), '11 · Clockwork')
  await page.click('[href="#gears"]')
  await page.waitForSelector('[data-layout="gears"] #board[data-arranged]')
  assert.equal(await page.getAttribute('#save', 'aria-pressed'), 'true')
  await page.keyboard.press('g')
  assert.equal(await page.locator('#overlay circle').count(), 15)
  await page.click('#guides')
  await page.locator('#dial').press('End')
  await page.click('#next')
  await page.waitForSelector('[data-layout="garden"]')
  await page.keyboard.press('ArrowLeft')
  await page.waitForSelector('[data-layout="gears"]')
  assert.equal(await page.inputValue('#dial'), '100')
  await page.click('#reset')
  assert.notEqual(await page.inputValue('#dial'), '100')
  await page.reload()
  await page.waitForSelector('[data-layout="gears"] #board[data-arranged]')
  if (await page.evaluate(() => persistent))
    assert.equal(await page.getAttribute('#save', 'aria-pressed'), 'true')
  await page.click('#browseAll')
  await page.keyboard.press('Escape')
  const tick = process.argv.includes('--full') ? 1 : 10
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.fonts.ready)
    for (const key of keys) {
      await page.evaluate((k) => {
        location.hash = k
      }, key)
      await page
        .waitForSelector('[data-layout="' + key + '"] #board[data-arranged]')
        .catch(async (e) => {
          console.log(
            width,
            key,
            await page.evaluate(() => [
              location.hash,
              scene.key,
              controller.report.reason,
              controller.report.conflicts,
              dial.value,
              sheet.clientWidth,
            ]),
            errors.slice(0, 3)
          )
          throw e
        })
      const failures = await page.evaluate((step) => {
        const issues = []
        const slider = document.querySelector('#dial')
        const items = [...document.querySelectorAll('#board button')]
        const before = items.map((el) => el.getBoundingClientRect())
        for (let v = 0; v <= 100; v += step) {
          slider.value = v
          slider.dispatchEvent(new Event('input'))
          if (!board.hasAttribute('data-arranged')) issues.push([v, board.dataset.fallback])
          if (
            document.body.scrollWidth > innerWidth + 1 ||
            document.body.scrollHeight > innerHeight + 1
          )
            issues.push([v, 'overflow'])
        }
        if (
          items.every((el, i) =>
            Object.entries(el.getBoundingClientRect().toJSON()).every(
              ([k, v]) => Math.abs(v - before[i][k]) < 0.1
            )
          )
        )
          issues.push('static slider')
        document.getElementById('reset').click()
        for (const item of items) {
          const r = item.getBoundingClientRect()
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
          if (!item.contains(hit)) issues.push([item.dataset.key, 'unreachable'])
          item.click()
          if (!item.classList.contains('knob') && item.getAttribute('aria-pressed') !== 'true')
            issues.push([item.dataset.key, 'inactive'])
        }
        return issues.slice(0, 4)
      }, tick)
      assert.deepEqual(failures, [], key + ' at ' + width + ' ' + JSON.stringify(failures))
    }
  }
  // Each rotation removes a different target. Restore focus to a live button.
  const tall = { width: 390, height: 844 },
    wide = { width: 844, height: 390 }
  for (const key of ['hive', 'chomp']) {
    const portrait = key === 'hive'
    await page.setViewportSize(portrait ? tall : wide)
    await page.evaluate((k) => {
      location.hash = k
    }, key)
    await page.waitForSelector(
      '#sheet' +
        (portrait ? '[data-phone]' : ':not([data-phone])') +
        '[data-layout="' +
        key +
        '"] #board[data-arranged]'
    )
    const last = page.locator('#board button').last()
    await last.focus()
    await last.press('Enter')
    const oldKey = await last.getAttribute('data-key')
    await page.setViewportSize(portrait ? wide : tall)
    await page.waitForSelector(
      '#sheet' + (portrait ? ':not([data-phone])' : '[data-phone]') + ' #board[data-arranged]'
    )
    assert.equal(await page.locator('#board [data-key="' + oldKey + '"]').count(), 0)
    assert.equal(await page.locator('#board button:focus').count(), 1)
  }
  assert.deepEqual(errors, [])
  console.log(
    engine.name(),
    keys.length,
    'wireframes at four sizes,',
    1 + 100 / tick,
    'slider positions, selections, thumbnails, filtering, favorites and navigation passed.'
  )
} finally {
  await browser.close()
}
