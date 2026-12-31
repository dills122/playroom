import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.env.PLAYROOM_BASE || 'http://127.0.0.1:4176/playroom/'
const url = new URL('worlds/cabinet/', base).href
const browser = await chromium.launch()
const errors = []
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.url())
  })
  page.setDefaultTimeout(5000)
  const item = key => page.locator('#layout [data-key="' + key + '"]')
  const pick = value => page.locator('.room:visible [value="' + value + '"]').check()
  const room = async id => {
    await page.locator('#' + id).waitFor({ state: 'visible' })
    assert.equal(await page.locator('[data-pr-room]:visible').count(), 1)
    assert.equal(await page.locator('nav [aria-current]').getAttribute('href'), '#' + id)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(() => document.addEventListener('pr:visit', ({ detail: {action} }) => {
    window.lastVisit = action && [action.id, action.key, action.opener?.dataset.key]
  }))
  for (const [width, height] of [[1366, 768], [320, 568], [740, 365], [390, 844]]) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(tall => {
      const scene = document.querySelector('#layout')
      const [w, h] = scene.style.aspectRatio.split('/').map(Number)
      return w && h && (w < h) === tall && !scene.hasAttribute('data-directory')
    }, height > width)
    const failures = await page.locator('#layout .pr-hit').evaluateAll(buttons =>
      buttons.filter(b => {
        const { x, y, width, height } = b.getBoundingClientRect()
        return Math.min(width, height) < 43.99 ||
          document.elementFromPoint(x + width / 2, y + height / 2) !== b
      }).map(b => b.dataset.key)
    )
    assert.equal(await page.locator('#layout .pr-hit').count(), 7)
    assert.deepEqual(failures, [], 'Hit area at ' + width)
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1),
      'Home fits ' + width + '×' + height)
    for (const key of ['cat', 'plant', 'trick']) {
      await item(key).click()
      assert.equal(await item(key).getAttribute('aria-pressed'), 'true')
      assert.equal(await page.locator('[data-layer="' + key + '"] .awake').first().isVisible(), true)
      await item(key).press('Space')
      assert.equal(await item(key).getAttribute('aria-pressed'), 'false')
    }
    await item('jar').press('Enter')
    await room('jar')
    await pick('ice')
    await pick('red')
    assert.equal(await page.locator('#jar').evaluate(el => getComputedStyle(el).getPropertyValue('--silk').trim()), '#72e3ff')
    await page.goBack()
    await room('cabinet')
    assert.equal(await page.evaluate(() => document.activeElement.dataset.key), 'jar')
    await item('door').click()
    await room('moon-door')
    assert.deepEqual(await page.evaluate(() => window.lastVisit), ['moon-door', 'door', 'door'])
    for (const value of ['cat', 'fish', 'moth']) await pick(value)
    const stars = await page.locator('#moon-door .kitten, #moon-door .fish, #moon-door .butterfly')
      .evaluateAll(all => all.map(el => getComputedStyle(el).stroke))
    assert.deepEqual(stars, Array(3).fill('rgb(255, 233, 134)'))
    await page.locator('#moon-door .pr-button').click()
    await item('tank').click()
    await room('tank')
    await pick('grape')
    await pick('stir')
    assert.equal(await page.locator('#tank .puffs').evaluate(el => getComputedStyle(el).opacity), '0.8')
    await page.locator('#tank .pr-button').click()
    await item('mail').click()
    await room('post')
    assert.deepEqual(await page.evaluate(() => window.lastVisit), ['post', 'mail', 'mail'])
    for (const value of ['one', 'two', 'three']) {
      await pick(value)
      assert.equal(await page.locator('.note article:visible').getAttribute('class'), value)
    }
    await page.locator('nav [href="#cabinet"]').click()
    await room('cabinet')
    assert.equal(await page.locator('nav [data-pr-visited]').count(), 5)
  }
  await page.goto(url + '#moon-door')
  await page.reload()
  await room('moon-door')
  await page.locator('#moon-door .pr-button').click()
  await room('cabinet')
  assert.equal(await item('door').isVisible(), true)
  assert.deepEqual(errors, [])

  const simple = await browser.newPage({ javaScriptEnabled: false, viewport: {width: 320, height: 568} })
  await simple.goto(url)
  assert.equal(await simple.locator('#cabinet a:visible').count(), 4)
  for (const id of ['jar', 'moon-door', 'tank', 'post']) {
    await simple.locator('#cabinet [href="#' + id + '"]').click()
    assert.equal(new URL(simple.url()).hash, '#' + id)
    await simple.locator('#' + id + ' .pr-button').click()
    assert.equal(new URL(simple.url()).hash, '#cabinet')
  }
  console.log('Cabinet passed at four viewport sizes and without JavaScript.')
} finally {
  await browser.close()
}
