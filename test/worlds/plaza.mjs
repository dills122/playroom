import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = new URL('worlds/plaza/', process.env.PLAYROOM_BASE || 'http://127.0.0.1:4176/playroom/')
const browser = await chromium.launch()
const errors = []
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.setDefaultTimeout(3500)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.url())
  })
  const active = (id) => page.locator('#' + id + '[data-pr-room]:visible').waitFor()
  const stop = (id) => page.locator('#orbit button[data-key="' + id + '"]')
  const close = async () => {
    await page.locator('dialog[open] [data-pr-close]').click()
    assert.equal(await page.locator('dialog[open]').count(), 0)
  }
  await page.goto(url.href)
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [[1280, 800], [320, 568], [768, 1024], [844, 390], [390, 844]]) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(
      () => document.querySelector('#orbit')?.style.aspectRatio ===
        (matchMedia('(max-aspect-ratio: 9/10)').matches ? '410 / 640' : '1180 / 710'),
    )
    const report = await page.evaluate(() => {
      const hits = [...document.querySelectorAll('#orbit .pr-hit')]
      return {
        count: hits.length,
        overflow: document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight + 1,
        misses: hits.filter((target) => {
          const r = target.getBoundingClientRect()
          return r.width < 44 || r.height < 44 ||
            document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) !== target
        }).map((target) => target.dataset.key),
      }
    })
    assert.deepEqual(report, { count: 6, overflow: false, misses: [] }, width + 'px layout')
  }

  await page.locator('[data-pr-open="guide"]').click()
  await close()
  await stop('poll').focus()
  await page.keyboard.press('Enter')
  await page.locator('#poll [value="rocket"]').click()
  assert.match(await page.locator('#poll [role="status"]').innerText(), /Rocket Port/)
  await page.keyboard.press('Escape')
  assert.ok(await stop('poll').evaluate((el) => el === document.activeElement))

  await stop('book').click()
  assert.match(await page.locator('#book p').innerText(), /^0 of 4/)
  await close()
  await stop('moon').click()
  await active('moon')
  await page.locator('#phase').press('Home')
  assert.equal(await page.locator('#moon output').innerText(), 'New moon')
  for (let i = 0; i < 4; i++) await page.locator('#phase').press('ArrowRight')
  assert.equal(await page.locator('#moon output').innerText(), 'Full moon')
  await page.goBack()
  await active('plaza')
  assert.ok(await stop('moon').evaluate((el) => el === document.activeElement))

  await stop('book').click()
  assert.equal(await page.locator('#book a[data-pr-discovered]').count(), 1)
  await page.locator('#book a[href="#stars"]').click()
  await active('stars')
  const stars = page.locator('#sky button')
  await stars.nth(1).click()
  await stars.nth(4).click()
  await stars.nth(6).click()
  assert.equal((await page.locator('#sky polyline').getAttribute('points')).split(' ').length, 3)
  await page.locator('#undo').click()
  assert.equal(await page.locator('#count').innerText(), '2 stars')
  await page.locator('#clear').click()
  assert.ok(await page.locator('#undo').isDisabled())
  await page.locator('#stars .return').click()

  await stop('rocket').click()
  await page.locator('#paint').selectOption('145')
  assert.match(await page.locator('#ship img').evaluate((el) => el.style.filter), /145deg/)
  await page.locator('#launch').click()
  assert.equal(await page.locator('#launch').innerText(), 'Land!')
  await page.locator('#launch').click()
  assert.equal(await page.locator('#launch').innerText(), 'Launch!')

  await page.locator('[data-pr-directory] [href="#comet"]').click()
  await page.locator('#glow').press('End')
  assert.equal(await page.locator('#visitor').evaluate((el) => el.style.getPropertyValue('--power')), '1')
  await page.locator('#fly').click()
  assert.equal(await page.locator('#cove.across').count(), 1)
  await page.reload()
  await active('comet')
  await page.locator('#comet .return').click()
  assert.equal(await page.locator('#orbit [data-pr-discovered]').count(), 4)
  await stop('book').click()
  assert.match(await page.locator('#book p').innerText(), /^Four out of four/)
  assert.equal(await page.locator('#book a[data-pr-discovered]').count(), 4)
  await close()
  await stop('poll').click()
  assert.equal(await page.locator('#poll [value="rocket"]').getAttribute('aria-pressed'), 'true')
  await close()

  const plain = await browser.newPage({ javaScriptEnabled: false, viewport: {width: 320, height: 568} })
  plain.setDefaultTimeout(3500)
  await plain.goto(url.href)
  for (const id of ['moon', 'rocket', 'stars', 'comet']) {
    await plain.locator('.plain [href="#' + id + '"]').click()
    assert.equal(new URL(plain.url()).hash, '#' + id)
    await plain.locator('#' + id + ' .return').click()
  }
  assert.deepEqual(errors, [])
  console.log('Planetarium Plaza passed across 5 viewports, 4 activities and 3 dialogs, including no-script links.')
} finally {
  await browser.close()
}
