import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.env.PLAYROOM_BASE || 'http://127.0.0.1:4176/playroom/'
const url = new URL('worlds/channel-99/', base).href
const browser = await chromium.launch()
const errors = []

try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.url())
  })
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  const screen = page.locator('[data-pr-room]:visible')
  const play = page.locator('.play')
  const guide = page.locator('#listings')
  const channels = page.locator('.pr-hit')
  assert.equal(await channels.count(), 3)
  assert.equal(await screen.getAttribute('id'), 'moon')
  assert.equal(await page.locator('article').count(), 9)

  for (const [width, height] of [[1366, 768], [800, 600], [768, 844], [390, 844], [320, 568]]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    assert.equal(await page.locator('#tuner[data-directory]').count(), 0, width + 'px remote')
    const fits = await page.evaluate(() =>
      document.documentElement.scrollWidth <= innerWidth &&
      document.documentElement.scrollHeight <= innerHeight)
    assert.ok(fits, width + 'px viewport')
    for (const key of await channels.all()) {
      const { width, height } = await key.boundingBox()
      assert.ok(width >= 44 && height >= 44)
    }
  }

  // Navigate by keyboard, mouse, direct URL and browser history.
  await channels.nth(1).press('Enter')
  assert.equal(await screen.getAttribute('id'), 'reef')
  assert.ok(page.url().endsWith('#reef'))
  await page.click('#prev')
  assert.match(await page.locator('.led').innerText(), /Eight Feet/)
  await page.click('#next')
  assert.match(await page.locator('.led').innerText(), /The Big Drop/)
  await channels.last().click()
  assert.equal(await screen.getAttribute('id'), 'cloud')
  await page.goBack()
  assert.equal(await screen.getAttribute('id'), 'reef')
  await page.click('.guide')
  await guide.getByText('Cloud Club!', { exact: true }).click()
  assert.equal(await screen.getAttribute('id'), 'cloud')
  assert.equal(await guide.isVisible(), false)
  await page.click('.guide')
  await page.keyboard.press('Escape')
  assert.equal(await guide.isVisible(), false)

  // Replaying through the directory must also close the guide on the current channel.
  await play.click()
  await page.click('.guide')
  await guide.getByText('Cloud Club!', { exact: true }).click()
  assert.equal(await guide.isVisible(), false)
  assert.ok(await play.evaluate(el => document.activeElement === el))
  await play.click()
  await channels.last().press('Enter')
  assert.ok(await play.isVisible())

  // Exercise both branches of each episode on the smallest phone.
  for (let i = 0; i < 9; i++) {
    await page.click('.guide')
    const entry = page.locator('.episodes button').nth(i)
    await entry.click()
    assert.equal(await guide.isVisible(), false)
    await play.press('Enter')
    const buttons = page.locator('.actions button')
    for (let choice = 0; choice < 2; choice++) {
      assert.equal(await buttons.count(), 2)
      await buttons.nth(choice).click()
      assert.equal(await entry.getAttribute('data-stars'), choice === 0 ? '★' : '★★')
      const fit = await page.evaluate(() => {
        const rect = selector => document.querySelector(selector).getBoundingClientRect()
        return rect('.script p').bottom <= rect('.actions').top &&
          rect('.actions').bottom <= rect('.screen').bottom - 4
      })
      assert.ok(fit, 'Ending fits on screen ' + i + '/' + choice)
      if (choice === 0) await buttons.first().click()
    }
    assert.equal(await page.locator('#count').textContent(), (i + 1) + '/9')
  }
  await page.goto(url)
  assert.equal(await screen.getAttribute('id'), 'cloud')
  assert.match(await page.locator('.led').innerText(), /Thunder Pals/)
  assert.equal(await page.locator('#count').textContent(), '9/9')
  assert.equal(await page.locator('[data-stars="★★"]').count(), 9)
  await page.goto(url + '#moon')
  assert.equal(await screen.getAttribute('id'), 'moon')
  await page.close()

  const fallback = await browser.newPage({ javaScriptEnabled: false })
  await fallback.goto(url)
  await fallback.click('[href="#cloud"]')
  assert.ok(fallback.url().endsWith('#cloud'))
  assert.equal(await fallback.locator('[data-pr-room]:visible').count(), 3)
  assert.equal(await fallback.locator('details').count(), 18)
  await fallback.locator('#cloud summary').first().click()
  assert.equal(await fallback.locator('#cloud details p').first().isVisible(), true)
  assert.deepEqual(errors, [])
  console.log('Channel 99 passed, including all 18 endings and the no-script version.')
} finally {
  await browser.close()
}
