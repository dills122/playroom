// Follow every step of sites/device-check.html on the live copies, at phone and desktop size.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import http from 'node:http'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = resolve(fileURLToPath(new URL('../../sites', import.meta.url)))
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' }
const server = http.createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://x').pathname)
  // The shelf shares Playroom's header, CSS, fonts and gallery styles.
  const project = resolve(root, '..')
  let file = join(project, path.replace(/^\/playroom\//, ''))
  if (!/^\/playroom\/(sites|docs|dist|fonts|gallery|showcase)\//.test(path) || !file.startsWith(project + '/'))
    return response.writeHead(404).end()
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!existsSync(file)) return response.writeHead(404).end()
  response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const base = `http://127.0.0.1:${server.address().port}/playroom/sites/`
const { SECTIONS } = new Function(readFileSync(join(root, 'device-steps.js'), 'utf8') + ';return { SECTIONS }')()
const browser = await chromium.launch()
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
const problems = []

async function visit(url, options = phone) {
  const context = await browser.newContext(options)
  context.on('page', (page) => {
    page.setDefaultTimeout(8000)
    page.on('pageerror', (error) => problems.push(url + ' ' + error.message))
    page.on('response', (r) => r.status() >= 400 && !r.url().endsWith('favicon.ico') && problems.push(url + ' ' + r.url()))
  })
  const page = await context.newPage()
  await page.goto(base + url)
  // Give the page time to start, as a visitor would.
  await page.waitForFunction(() => [...document.querySelectorAll('pr-command, pr-toast')].every((el) => el.controller))
  return page
}
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' })
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
// Saves finish a moment after a tap.
async function soon(read, expected) {
  for (let i = 0; i < 60 && (await read()) !== expected; i++) await new Promise((done) => setTimeout(done, 50))
  assert.equal(await read(), expected)
}
const weights = (page) => page.locator('tbody tr').evaluateAll((rows) => rows.map((row) => row.innerText).join('|'))

const follow = {
  async search(page) {
    const search = page.getByRole('searchbox', { name: 'Search' })
    assert.ok(await search.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)) >= 16, 'iPhones zoom in on smaller text')
    await search.fill('waltz')
    await page.getByText(/^3 of 14 classes/).waitFor()
  },
  async back(page) {
    const stars = page.locator('main button[aria-label^="Star "], main button[aria-label^="Unstar "]')
    for (const i of [0, 1]) {
      await stars.nth(i).tap()
      await soon(() => stars.nth(i).getAttribute('aria-pressed'), 'true')
    }
    await page.getByRole('link', { name: 'My card' }).tap()
    await page.waitForURL('**/card.html')
    await page.goBack()
    const pressed = page.locator('main button[aria-pressed="true"]')
    await pressed.nth(1).waitFor()
    assert.equal(await pressed.count(), 2)
    await pressed.first().tap()
    await soon(() => pressed.count(), 1)
  },
  async slider(page) {
    await button(page, 'Play in time').tap()
    await page.getByRole('slider', { name: 'Tempo' }).press('End')
  },
  async dialog(page) {
    await button(page, 'Add a job').tap()
    await page.getByLabel('What needs doing?').fill('Mend the gate')
    assert.equal(await page.getByLabel('Due').getAttribute('type'), 'date')
    await button(page, 'Save job').tap()
    await page.locator('main').getByText('Mend the gate').first().waitFor()
  },
  async undo(page) {
    const jobs = button(page, /^Delete /)
    const before = await jobs.count()
    await jobs.first().tap()
    await page.waitForTimeout(5000)
    assert.equal(await jobs.count(), before - 1)
    await button(page, 'Undo').tap()
    await page.waitForFunction((n) => document.querySelectorAll('main button[aria-label^="Delete "]').length === n, before)
  },
  async table(page) {
    const heading = page.locator('th button', { hasText: 'Weight' })
    await heading.tap()
    const first = await weights(page)
    await heading.tap()
    assert.notEqual(await weights(page), first)
    assert.ok(await page.locator('.pr-data-scroll').first().evaluate((el) => el.scrollWidth > el.clientWidth))
    assert.ok(await overflow(page) <= 0)
  },
  async rotate(page) {
    for (const [width, height] of [[844, 390], [390, 844]]) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(300)
      assert.ok(await overflow(page) <= 0)
      const overlap = await page.locator('.pr-hotspot').evaluateAll((pins) => {
        const boxes = pins.map((pin) => pin.getBoundingClientRect())
        return boxes.some((a, i) => boxes.some((b, j) => i < j && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom))
      })
      assert.equal(overlap, false, `hut names overlap at ${width}px`)
    }
  },
  async board(page) {
    for (const name of ['Brood box', 'Mite floor']) {
      await button(page, name).tap()
      await page.getByRole('heading', { name }).waitFor()
    }
  },
  async tabs(page) {
    const opened = page.context().waitForEvent('page')
    await page.getByRole('link', { name: 'Open a second desk' }).click()
    const second = await opened
    const items = (tab) => tab.locator('main').getByRole('button', { name: /^Remove/ })
    await items(second).first().waitFor()
    const before = await items(page).count()
    await items(second).first().click()
    await soon(() => items(page).count(), before - 1)
  },
  async finder(page) {
    await page.keyboard.press('ControlOrMeta+k')
    await page.locator('dialog[open] input').waitFor()
    await page.keyboard.type('harbour')
    await page.keyboard.press('Enter')
    await page.getByRole('heading', { name: 'Harbour Blue', level: 1 }).waitFor()
  },
  async resize(page) {
    for (const width of [1280, 900, 640, 480, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      await page.waitForTimeout(250)
      assert.ok(await overflow(page) <= 0, `sideways scroll at ${width}px`)
    }
  },
  async 'say-star'(page) {
    const star = page.locator('main button[aria-pressed]').first()
    assert.match(await star.getAttribute('aria-label'), /Star \S+/)
    await star.tap()
    await soon(() => star.getAttribute('aria-pressed'), 'true')
  },
  async 'say-steps'(page) {
    await page.getByText('From clay to shelf').waitFor()
    await button(page, '3 Bisque').waitFor()
    await button(page, '1 Made · complete').waitFor()
  },
  async 'say-toast'(page) {
    await button(page, /^Delete /).first().tap()
    await page.getByRole('status').filter({ hasText: /^Deleted: / }).waitFor()
  },
  async 'say-sort'(page) {
    await page.locator('th button', { hasText: 'Weight' }).tap()
    await page.locator('th[aria-sort]', { hasText: 'Weight' }).waitFor()
  },
}

let failed = 0
async function check(name, run) {
  try {
    await run()
    console.log('ok    ' + name)
  } catch (error) {
    failed++
    console.log(`FAIL  ${name}\n      ${error.message.split('\n').slice(0, 4).join('\n      ')}`)
  }
}
const steps = SECTIONS.flatMap((section) => section.steps.map((step) => ({ ...step, options: section.name.startsWith('Mac') ? {} : phone })))
await Promise.all(steps.map((step) => check(`${step.id}: ${step.title}`, async () => {
  assert.ok(follow[step.id], 'No test follows this step')
  const page = await visit(step.url, step.options)
  try {
    await follow[step.id](page)
  } finally {
    await page.context().close()
  }
})))
await check('The gallery links to all six sites and the checklist', async () => {
  const page = await visit('')
  const cards = page.locator('#sites li')
  assert.equal(await cards.count(), 6)
  assert.equal(await cards.locator('a[href^="https://github.com/dills122/playroom/"]').count(), 6)
  for (const card of await cards.all()) {
    const id = await card.getAttribute('id')
    await card.locator('a').first().click()
    const target = base + id + '/index.html'
    await page.waitForSelector('#visit iframe')
    assert.equal(await page.getAttribute('#visit iframe', 'src'), target)
    assert.equal(await page.getAttribute('#launch', 'href'), target)
    await page.click('#return')
    await page.waitForURL('**/sites/#' + id)
    await card.waitFor()
  }
  const checklist = await page.locator('a[href="device-check.html"]').getAttribute('href')
  assert.equal((await page.request.get(base + checklist)).status(), 200)
  await page.context().close()
})
await check('The checklist saves answers and writes them in the report', async () => {
  const page = await visit('device-check.html')
  const step = page.getByRole('group', { name: 'Drag a slider' })
  await step.getByLabel('Problem').check()
  await page.locator('.note:not([hidden]) textarea').fill('It jumped')
  await page.reload()
  assert.match(await page.locator('#report').inputValue(), /- Drag a slider: Problem\. It jumped/)
  assert.equal(await page.locator('#count').textContent(), `1 of ${steps.length} steps marked`)
  assert.ok(await overflow(page) <= 0)
  await page.context().close()
})
await browser.close()
server.close()
for (const problem of new Set(problems)) console.log('FAIL  ' + problem)
if (failed || problems.length) process.exitCode = 1
else console.log(`Every checklist step works on the live copies`)
