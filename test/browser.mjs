import { showtime } from './showtime.mjs'
import { collections } from './collections.mjs'
import { activities } from './activities.mjs'
import { foundations } from './foundations.mjs'
import { components } from './components.mjs'
import { progress } from './progress.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 760 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('requestfailed', (request) =>
    errors.push(request.resourceType() + ' ' + request.url() + ' ' + request.failure().errorText)
  )
  page.setDefaultTimeout(4000)
  page.setDefaultNavigationTimeout(15000)
  const open = (path) => page.goto(new URL('../' + path, import.meta.url).href)
  await open('showcase/index.html')
  await page.evaluate(() => document.fonts.ready)
  assert.ok(await page.evaluate(() => document.fonts.check('700 24px "Playroom Fredoka"')))
  if (process.env.CAPTURE) await page.screenshot({ path: 'docs/workshop.png' })
  await page.click('[data-preset=garden]')
  assert.match(await page.evaluate(() => PlayroomTheme.css(document.body)), /--pr-blue: #04655f/)
  await page.click('#more')
  assert.match(await page.textContent('#count'), /3 of 5/)
  await foundations(page)
  await components(page)
  await open('example.html')
  await page.fill('textarea', 'One afternoon')
  await page.selectOption('#palette', 'arcade')
  await page.click('#spin')
  assert.equal(await page.inputValue('textarea'), 'One afternoon')
  assert.equal(await page.getAttribute('body', 'data-playroom'), 'arcade')
  assert.notEqual(await page.locator('article h2').first().innerText(), 'A sleepy pirate')
  await activities(page, open)
  await showtime(browser)
  await progress(browser)
  await collections(browser)
  assert.deepEqual(errors, [])
  console.log('Workshop and Story Spinner passed')
} finally {
  await browser.close()
}
