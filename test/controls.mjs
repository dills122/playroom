import { chromium, firefox, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import demos from '../gallery/catalog.js'
const engine = process.argv.includes('--webkit')
  ? webkit
  : process.argv.includes('--firefox')
  ? firefox
  : chromium
const browser = await engine.launch()
const problems = []
try {
  const page = await browser.newPage({ offline: true })
  page.on('pageerror', (error) => problems.push(error.message))
  const ready = () =>
    page.evaluate(async () => {
      await document.fonts.ready
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
    })
  const open = async (path) => {
    await page.goto(pathToFileURL(path).href)
    await ready()
  }
  async function resize(width, height) {
    await page.setViewportSize({ width, height })
    await ready()
  }
  await page.setContent(`<main data-playroom="arcade">
    <div class="pr-filter-bar">
      <label>Search<input type="search" class="pr-input"></label>
      <label>Genre<select class="pr-input"><option>Any</option></select></label>
      <label class="pr-choice"><input type="checkbox">Mobile</label>
      <label class="pr-choice"><input type="radio">All</label>
    </div>
    <section class="pr-window"><button class="pr-button">Play</button></section>
  </main>`)
  // Let the cold browser load its first document before timing control interactions.
  page.setDefaultTimeout(5000)
  await page.addStyleTag({ path: 'dist/playroom.css' })
  const sizes = () => page.locator('.pr-choice, .pr-choice input').evaluateAll((controls) =>
    controls.map((el) => [el.offsetHeight, el.offsetWidth, getComputedStyle(el).marginTop])
  )
  const natural = await sizes()
  await page.addStyleTag({ path: 'dist/collection.css' })
  assert.deepEqual(await sizes(), natural, 'filter bar preserves checkbox and radio sizes')
  for (const field of await page.locator('.pr-input').all()) {
    assert.ok(await field.evaluate((el) => el.offsetWidth === el.parentElement.clientWidth))
  }
  const border = (selector) => page.locator(selector).evaluate((el) => getComputedStyle(el).borderTop)
  const buttonBorder = await border('.pr-button')
  await page.locator('.pr-window').evaluate((el) =>
    el.style.setProperty('--pr-window-edge', '5px dashed rgb(1, 2, 3)')
  )
  assert.equal(await border('.pr-window'), '5px dashed rgb(1, 2, 3)')
  assert.equal(await border('.pr-button'), buttonBorder)

  const sites = demos.filter(
    (d) =>
      d.collection === 'Time capsule' ||
      [
        'clockwork',
        'switchboard',
        'deepsea',
        'starhopper',
        'treetop',
        'pixel',
        'saturday',
        'workshop',
        'moonbeam',
      ].includes(d.id)
  )
  assert.equal(sites.length, 21)
  for (const { path, id } of sites) {
    await open(path)
    for (const [width, height] of [
      ...([
        'clockwork',
        'switchboard',
        'deepsea',
        'stars',
        'rail',
        'blink',
        'show',
        'stick',
        'orbit',
      ].includes(id)
        ? [[844, 390]]
        : []),
      [1366, 768],
      [1024, 768],
      [768, 940],
      [414, 850],
      [375, 667],
      [320, 568],
    ]) {
      await resize(width, height)
      const status = await page.evaluate(() => {
        const main = document.querySelector('main').getBoundingClientRect()
        const footer = document.querySelector('footer').getBoundingClientRect()
        const doc = document.documentElement
        const ok =
          main.left >= -1 &&
          main.top >= -1 &&
          main.right <= innerWidth + 1 &&
          main.bottom <= footer.top + 1 &&
          footer.bottom <= innerHeight + 1 &&
          doc.scrollHeight <= innerHeight + 1 &&
          doc.scrollWidth <= innerWidth + 1
        return { ok, mode: document.body.dataset.prFit }
      })
      if (
        !status.mode ||
        (status.mode === 'on' && !status.ok) ||
        (status.mode !== 'on' &&
          (width >= 1024 ||
            width === 844 ||
            (id !== 'pixel' && path.startsWith('capsule/') && width >= 375)))
      )
        problems.push([id, width, status])
    }
  }
  console.log(engine.name(), 'checked', sites.length, 'fit layouts', JSON.stringify(problems))
  await resize(1180, 620)
  await open('capsule/orbit/index.html')
  const toggle = page.locator('[data-fit-toggle]')
  await toggle.press('Space')
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
  assert.ok(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight))
  await toggle.press('Space')
  await ready()
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
  assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1))
  await resize(480, 210)
  assert.equal(await page.getAttribute('body', 'data-pr-fit'), 'flow')
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
  await toggle.press('Space')
  await ready()
  assert.equal(await page.getAttribute('body', 'data-pr-fit'), 'on')
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
  await resize(375, 667)
  await open('adventures/pixel/index.html')
  await page.click('[data-win=mail]')
  assert.ok((await page.isVisible('#mail')) && (await page.isHidden('#paint')))
  await page.click('[data-win=paint]')
  assert.ok((await page.isVisible('#paint')) && (await page.isHidden('#mail')))
  await resize(1180, 655)
  assert.ok(await page.isVisible('#mail'))
  const bar = page.locator('#paint .bar button').first()
  const start = await bar.boundingBox()
  await page.mouse.move(start.x + 10, start.y + 8)
  await page.mouse.down()
  await page.mouse.move(start.x + 100, start.y + 8, { steps: 4 })
  await page.mouse.up()
  assert.ok(Math.abs((await bar.boundingBox()).x - start.x - 90) < 2, 'drag in rendered pixels')
  await resize(1024, 768)
  for (const file of [
    'index.html',
    'example.html',
    'gallery/index.html',
    'designer/index.html',
    'docs/components/index.html',
    'examples/weather/index.html',
    'docs/research/layout-lab/index.html',
    'docs/research/kids-web-atlas/index.html',
    'web/buddy/index.html',
    'web/kit/index.html',
    'web/vault/index.html',
    'web/zap/index.html',
  ]) {
    await open(file)
    const invalid = await page.locator('select').evaluateAll((controls) =>
      controls
        .filter((el) => {
          const s = getComputedStyle(el)
          return (
            s.backgroundImage === 'none' ||
            parseFloat(s.paddingInlineEnd) < parseFloat(s.fontSize) * 2
          )
        })
        .map((el) => el.id)
    )
    if (invalid.length) problems.push([file, invalid])
  }
  await open('gallery/index.html')
  const collection = page.locator('#collection')
  const customizable = await page.evaluate(
    () => CSS.supports('appearance: base-select') && CSS.supports('selector(::picker(select))')
  )
  if (customizable) {
    await collection.click()
    await page.waitForSelector('select:open')
    const picker = await collection.evaluate((el) => {
      const s = getComputedStyle(el, '::picker(select)')
      return [s.appearance, s.borderTopWidth, s.boxShadow]
    })
    assert.equal(picker[0], 'base-select')
    assert.notEqual(picker[1], '0px')
    assert.notEqual(picker[2], 'none')
    await page.keyboard.press('Escape')
    assert.equal(await collection.inputValue(), '')
  }
  await collection.selectOption('Time capsule')
  assert.equal(await page.locator('#cards .entry').count(), 12)
  // The filtered gallery may still be loading previews. Leave its document
  // before testing native selects without gallery styles or pending requests.
  await page.goto('about:blank')
  await page.setContent(
    '<body data-playroom="garden"><form><select dir="rtl" class="pr-input" name="fruit"><option>Apple</option><option>Pear</option></select><select class="pr-input" multiple><option>Orange</option></select><select size="2" class="pr-input"></select><select class="pr-input" disabled></select></form></body>'
  )
  await page.addStyleTag({ path: 'dist/playroom.css' })
  const rtl = page.locator('select').first()
  assert.ok(await rtl.evaluate((el) => parseFloat(getComputedStyle(el).paddingLeft) >= 36))
  assert.equal(await page.evaluate(() => new FormData(document.forms[0]).get('fruit')), 'Apple')
  for (const el of await page.locator('[multiple],[size]').all())
    assert.equal(await el.evaluate((e) => getComputedStyle(e).backgroundImage), 'none')
  if (engine === chromium) {
    await page.emulateMedia({ forcedColors: 'active' })
    assert.equal(await rtl.evaluate((el) => getComputedStyle(el).backgroundImage), 'none')
  }
  assert.deepEqual(problems, [])
  console.log('Native menus, spacing, fallback and fit controls passed in ' + engine.name())
} finally {
  await browser.close()
}
