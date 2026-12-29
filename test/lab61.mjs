// node test/lab61.mjs [chromium firefox webkit]
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const theme = process.env.PLAYROOM_THEME
const { server, base } = await exampleServer(theme && pathToFileURL(resolve(theme) + '/'))
const names = process.argv.slice(2)
try {
  for (const name of names.length ? names : ['chromium']) {
    const browser = await { chromium, firefox, webkit }[name].launch()
    try {
      await check(browser)
      console.log(name, 'Layout Lab 6.1 · picture, geometry, keyboard order, backups, preview, project round trip and offline HTML')
    } finally { await browser.close() }
  }
} finally { server.close() }

async function check(browser) {
  const page = await browser.newPage({ viewport: {width: 1270, height: 1000} })
  const errors = []
  page.setDefaultTimeout(6500)
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
  const $ = s => page.locator(s)
  const set = async (selector, value) => {
    await $(selector).fill(value)
    await $(selector).press('Tab')
  }
  const drag = async (x, y, dx, dy) => {
    const box = await $('#handles').boundingBox()
    const fromX = box.x + x * box.width, fromY = box.y + y * box.height
    await page.mouse.move(fromX, fromY)
    await page.mouse.down()
    await page.mouse.move(fromX + dx * box.width, fromY + dy * box.height, { steps: 4 })
    await page.mouse.up()
  }
  const download = async name => {
    const event = page.waitForEvent('download')
    await $('#' + name).click()
    const file = await event
    assert.equal(file.suggestedFilename(), 'map.' + name)
    return readFile(await file.path(), 'utf8')
  }
  await page.goto(base + 'docs/research/layout-lab/author.html')
  await page.evaluate(() => document.fonts.ready)
  await $('.pin[data-pr-placement="follow"]').waitFor({state: 'attached'})
  await $('#width').selectOption('320')
  await $('.pin[data-pr-placement="r5"]').waitFor({state: 'attached'})
  assert.match(await $('#placement').textContent(), /Open water/)
  await $('#text').press('End')
  await $('.pin[data-pr-placement="detached"]').waitFor({state: 'attached'})
  await $('#text').press('Home')
  await $('#width').selectOption('0')
  await $('#zoom').press('End')
  assert.ok(await $('#mat').evaluate(el => el.scrollWidth > el.clientWidth * 2))
  await $('#zoom').press('Home')
  await $('#handles').scrollIntoViewIfNeeded()
  await drag(.18, .35, .05, .02)
  assert.ok(Math.abs(Number(await $('#x').inputValue()) - 15) < .5)
  await drag(.306, .672, .02, .05)
  assert.ok(Number(await $('#h').inputValue()) > 59)
  await $('#undo').click()
  assert.equal(await $('#h').inputValue(), '56')
  await $('#redo').click()
  assert.ok(Number(await $('#h').inputValue()) > 59)
  await $('#reset').click()
  await $('[data-tool="protect"]').click()
  await $('#handles').scrollIntoViewIfNeeded()
  await drag(.13, .22, .17, .1)
  assert.match(await $('#warnings').textContent(), /Lighthouse covers/)
  await $('#remove').click()
  await $('[data-tool="target"]').click()
  await $('#handles').scrollIntoViewIfNeeded()
  await drag(.31, .08, .14, .18)
  assert.equal(await $('#regions option').count(), 6)
  await set('#name', 'Gulls')
  await set('#note', 'Clouds, wind & a </script> tag.')
  await set('#link', 'ftp://example.org/')
  assert.equal(await $('#link').inputValue(), '')
  await set('#link', 'birds.html?where=left&at=dawn')
  await $('#earlier').click()
  await $('[data-tool="spot"]').press('Enter')
  await $('#center').press('Enter')
  await set('#x', '80')
  await set('#y', '77')
  await $('#earlier').press('Enter')
  assert.equal(await $('#regions option').count(), 7)
  await $('#try').click()
  assert.deepEqual(await $('.picture .pr-hit').allTextContents(), ['Lighthouse','Balloon','Gulls','Sailboat'])
  await $('.picture [data-key=r2]').focus()
  await page.keyboard.press(browser.browserType() === webkit ? 'Alt+Tab' : 'Tab')
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Gulls')
  await page.keyboard.press('Enter')
  assert.equal(await $('.read').textContent(), 'Visit Gulls')
  await $('.read').press('Enter')
  assert.match(await $('.cove-note').textContent(), /<\/script>/)
  await page.keyboard.press('Escape')
  await $('#export').click()
  const saved = await download('json')
  const source = await download('astro')
  const html = await download('html')
  assert.match(source, /import \{ connected \} from 'playroom-theme\/connected'/)
  assert.match(source, /import \{ safePlacement \} from 'playroom-theme\/placement'/)
  assert.doesNotMatch(source, /playroom-theme\/elements/)
  assert.doesNotMatch(html, /<script [^>]*src=|<link [^>]*href=|url\(\.\.\/fonts/)
  const offline = await browser.newPage({offline:true})
  offline.on('pageerror', e => errors.push(e.message))
  offline.setDefaultTimeout(5500)
  await offline.setContent(html)
  await offline.locator('.menu button').nth(2).click()
  await offline.locator('.pin').click()
  assert.match(await offline.locator('.cove-note').textContent(), /<\/script>/)
  assert.equal(await offline.locator('img').evaluate(e => e.naturalWidth > 0), true)
  assert.equal(await offline.locator('.cove-note a').getAttribute('href'), 'birds.html?where=left&at=dawn')
  await offline.close()
  const basic = await browser.newPage({ javaScriptEnabled:false, offline:true })
  await basic.setContent(html)
  assert.equal(await basic.locator('noscript a').getAttribute('href'), 'birds.html?where=left&at=dawn')
  await basic.close()
  await $('#save button[type=submit]').click()
  const file = json => ({ name:'map.json', mimeType:'application/json', buffer:Buffer.from(json) })
  await $('#upload').setInputFiles(file('{"format":"other"}'))
  await $('#message').waitFor()
  await $('#upload').setInputFiles({
    name:'my map.png', mimeType:'image/png', buffer:await $('#art').screenshot(),
  })
  await page.waitForFunction(() => document.getElementById('mapTitle').textContent === 'my map')
  assert.equal(await $('#regions option').count(), 1)
  assert.ok(await $('#remove').isDisabled())
  await $('#upload').setInputFiles(file(saved))
  await $('#regions option:nth-child(7)').waitFor({state: 'attached'})
  await $('#try').click()
  assert.equal(await $('.menu button').nth(2).textContent(), '3. Gulls')
  for (const width of [768, 390, 320]) {
    await page.setViewportSize({width, height:760})
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await $('.menu button').nth(2).click()
  await $('.read').click()
  assert.match(await $('.cove-note').textContent(), /Clouds/)
  assert.deepEqual(errors, [])
}
