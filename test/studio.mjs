import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import Ajv from 'ajv/dist/2020.js'

const require = createRequire(import.meta.url)
const valid = new Ajv().compile(require('../src/theme.schema.json'))
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 920 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(4500)
  await page.goto(pathToFileURL('docs/theme-studio/index.html').href)
  await page.evaluate(() => document.fonts.ready)
  const click = (id) => page.click('#' + id)
  async function save(key) {
    const [download] = await Promise.all([page.waitForEvent('download'), click(key)])
    return readFileSync(await download.path(), 'utf8')
  }
  let midnight
  for (const [i, b] of (await page.locator('#looks button').all()).entries()) {
    await b.click()
    assert.doesNotMatch(await page.innerText('.scores'), /NaN/)
    // Exercise every paint set, sampling downloads to stay below browser throttling.
    if (i % 2 && (await page.getAttribute('#draft', 'data-playroom')) !== 'midnight') continue
    const theme = JSON.parse(await save('json'))
    assert.ok(valid(theme), JSON.stringify(valid.errors))
    if (theme.preset === 'midnight') {
      midnight = theme
      assert.equal(theme.tokens['on-primary'], theme.tokens.brown)
      assert.notEqual(theme.tokens['on-bright'], theme.tokens.navy)
      assert.match(await page.textContent('#snippet'), /data-playroom="midnight"/)
      assert.equal(await page.locator('#draft').evaluate((el) => getComputedStyle(el).colorScheme), 'dark')
    }
  }
  assert.ok(midnight)
  await click('pin')
  await page.click('#looks button:first-child')
  assert.equal(await page.locator('#sheets article').count(), 2)
  await page.locator('#draft .charge').click()
  assert.equal(await page.locator('#draft output').innerText(), '1 of 3 stars')
  await page.locator('#inks').press('ArrowRight')
  assert.equal(await page.getAttribute('#finishes', 'aria-selected'), 'true')
  await page.locator('#dials input').first().fill('26')
  await click('quick')
  await page.fill('#commands input', 'typography')
  await page.keyboard.press('Enter')
  assert.ok(await page.isVisible('#fonts'))
  const titleSize = page.locator('#type input[type=range]').last()
  await titleSize.fill('40')
  assert.equal(
    await page.locator('#draft .pr-heading').evaluate((el) => getComputedStyle(el).fontSize),
    '40px'
  )
  await titleSize.fill('26')
  await page.setInputFiles('#custom', 'fonts/fredoka-700.woff2')
  await page.waitForSelector('#clearFont:visible')
  const serialized = await save('json'),
    model = JSON.parse(serialized)
  assert.ok(valid(model), JSON.stringify(valid.errors))
  assert.equal(model.tokens.radius, '26px')
  assert.match(model.font, /^data:font\/woff2/)
  const css = await save('css')
  assert.match(css, /--pr-radius:\s*26px/)
  assert.match(css, /@font-face/)
  await click('reset')
  const load = async (data) =>
    page.setInputFiles('#file', {
      name: 'sample.json',
      mimeType: 'application/json',
      buffer: Buffer.from(data),
    })
  await load(serialized)
  await page.waitForFunction(() => document.querySelector('#info').textContent.startsWith('Opened'))
  assert.deepEqual(JSON.parse(await save('json')), model)
  await load(JSON.stringify({ ...model, options: { light: 'url(bad)' } }))
  await page.waitForFunction(() => document.querySelector('#info').textContent.startsWith('Cannot'))
  assert.deepEqual(JSON.parse(await save('json')), model)
  const readDraft = () => page.locator('#draft').evaluate((el) => PlayroomTheme.read(el))
  const beforeLegacy = await readDraft()
  const legacy = structuredClone(model)
  const newRoles = ['on-bright', 'counter-ink', 'focus-gap', 'shade-color', 'on-danger', 'link-ink']
  for (const key of newRoles) delete legacy.tokens[key]
  assert.ok(valid(legacy), JSON.stringify(valid.errors))
  await load(JSON.stringify(legacy))
  await page.waitForFunction(() => document.querySelector('#info').textContent.startsWith('Opened'))
  assert.deepEqual(await readDraft(), beforeLegacy)
  await load(JSON.stringify(midnight))
  await page.waitForFunction(() => document.querySelector('#info').textContent === 'Opened Midnight.')
  assert.deepEqual(JSON.parse(await save('json')), midnight)
  await click('remove')
  await page.locator('[role=separator]').press('ArrowRight')
  assert.equal(await page.getAttribute('[role=separator]', 'aria-valuenow'), '38')
  for (const width of [320, 375, 414, 768, 800, 1024, 1366]) {
    await page.setViewportSize({ width, height: 820 })
    for (const tab of ['inks', 'letters', 'finishes']) {
      await click(tab)
      const spills = await page.evaluate(() =>
        [...document.querySelectorAll('body *')]
          .filter((el) => {
            const r = el.getBoundingClientRect()
            return r.width > 0 && (r.right > innerWidth + 2 || r.left < -2)
          })
          .map((el) => el.tagName + ' ' + (el.id || el.className))
      )
      assert.deepEqual(spills, [], width + ' ' + tab)
    }
  }
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const violations = await page.evaluate(async () =>
    (await axe.run()).violations
      .filter((v) => ['critical', 'serious'].includes(v.impact))
      .map((v) => [v.id, ...v.nodes.map((n) => n.target)])
  )
  assert.deepEqual(violations, [])
  // A workshop preset can be downloaded and reopened like a Studio paint set.
  await page.goto(pathToFileURL('docs/theme-studio/index.html').href +
    '#workshop?preset=midnight&density=compact&token-radius=29px&token-gold=%23ffe033')
  await page.reload()
  const handoff = await save('json')
  const handoffCss = await save('css')
  assert.ok(valid(JSON.parse(handoff)), JSON.stringify(valid.errors))
  assert.match(handoffCss, /--pr-radius:\s*29px/)
  assert.match(handoffCss, /--pr-gold:\s*#ffe033/)
  await page.click('#fresh')
  await load(handoff)
  await page.waitForFunction(() => document.querySelector('#info').textContent.startsWith('Opened'))
  assert.deepEqual(JSON.parse(await save('json')), JSON.parse(handoff))
  assert.deepEqual(errors, [])
  console.log(
    'Eight paint sets, fonts, CSS, JSON schema, round trip, keyboard, mobile and accessibility passed'
  )
} finally {
  await browser.close()
}
