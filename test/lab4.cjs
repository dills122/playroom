// Offline authoring and export checks. Run with --firefox or --webkit for other engines.
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { pathToFileURL } = require('node:url')
const { chromium, firefox, webkit } = require('playwright')
const Ajv = require('ajv/dist/2020')
const valid = new Ajv().compile(require('../src/scene.schema.json'))
const engine = process.argv.includes('--firefox')
  ? firefox
  : process.argv.includes('--webkit')
  ? webkit
  : chromium

async function test(page) {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(6000)
  await page.goto(pathToFileURL('docs/research/layout-lab/index.html').href)
  const click = (id) => page.click('#' + id)
  const tab = (name) => page.click('[data-tab="' + name + '"]')
  const set = (id, value) =>
    page.locator('#' + id).evaluate((el, v) => {
      el.value = v
      el.dispatchEvent(new Event('input'))
      el.dispatchEvent(new Event('change'))
    }, value)
  const read = async (format) => {
    await page.selectOption('#format', format)
    return page.inputValue('#source')
  }
  const project = async () => {
    await click('export')
    const data = JSON.parse(await read('project'))
    assert.ok(valid(data), JSON.stringify(valid.errors))
    await click('shut')
    return data
  }
  const upload = (id, name, source) =>
    page.locator('#' + id).setInputFiles({
      name,
      mimeType: name.endsWith('svg') ? 'image/svg+xml' : 'application/json',
      buffer: Buffer.from(typeof source === 'string' ? source : JSON.stringify(source)),
    })
  const tick = () =>
    page.evaluate(async () => {
      await document.fonts.ready
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
    })

  // Try a measured repair at 320px with no phone layout.
  await click('export')
  await page.click('#checks summary')
  await click('sizesTest')
  await page.waitForSelector('#track i')
  assert.equal(await page.locator('#track i').count(), 10)
  await set('scrub', '0')
  await click('testRepair')
  await page.waitForSelector('#applyRepair:enabled')
  assert.equal(JSON.parse(await read('project')).phone, null)
  await click('applyRepair')
  await page.waitForSelector('#track i')
  assert.ok(JSON.parse(await read('project')).phone)
  await click('sweep')
  await page.waitForFunction(() => document.querySelectorAll('#track i').length === 31)
  await set('scrub', '7')
  assert.equal(await page.inputValue('#simulate'), '544')
  await click('shut')
  await click('undo')
  assert.equal((await project()).phone, null)

  await tab('studio')
  for (let i = 0; i < 10; i++) {
    await page.selectOption('#starter', String(i))
    await click('plant')
    assert.equal((await project()).smart, true)
  }
  await page.selectOption('#starter', '0')
  await click('plant')
  const original = await project()
  await click('newBoard')
  await click('captureSize')
  await page.click('#namedBoards button')
  await page.check('#linkPath')
  await click('wide')
  await tab('shape')
  await set('rx', '34')
  assert.equal((await project()).variants[0].layout.rx, 34)
  await page.click('#namedBoards button')
  await set('rx', '29')
  assert.equal(await page.isChecked('#linkPath'), false)
  await click('wide')
  const data = await project()
  assert.equal(data.wide.rx, 34)
  assert.equal(data.variants[0].layout.rx, 29)
  assert.deepEqual(data.phone, original.phone)
  await tab('fit')
  await page.check('#fluid')
  await tab('shape')
  await page.check('#labelSpacing')
  await tab('link')
  await page.selectOption('#anchorTo', 'sign2')
  await page.selectOption('#anchorSide', 'right')
  await set('anchorGap', '17')
  await page.selectOption('#choose', '1')
  await page.selectOption('#anchorTo', 'sign1')
  assert.equal(await page.inputValue('#anchorTo'), '')
  await tab('layers')
  await click('triangle')
  await set('cornerY', '71')
  await tab('picture')
  await upload('themeFile', 'test.json', {
    format: 'playroom.theme',
    revision: 1,
    preset: 'garden',
    tokens: { primary: '#ffeedd', navy: '#002244', radius: '4px' },
  })
  await page.waitForSelector('#removeColors')
  const primary = (selector) =>
    page
      .locator(selector)
      .evaluate((el) => getComputedStyle(el).getPropertyValue('--pr-primary').trim())
  assert.equal(await primary('#board'), '#ffeedd')
  await click('export')
  assert.equal(await primary('#test1'), '#ffeedd')
  const runtime = JSON.parse(await read('json'))
  assert.deepEqual(runtime.fluid, { from: 400, to: 900 })
  assert.equal(runtime.wide.spacing, 'labels')
  assert.deepEqual(runtime.wide.links.sign1.relative, { to: 'sign2', side: 'right', gap: 17 })
  assert.equal(runtime.wide.zones[0].points[0][1], 71)
  assert.match(await read('html'), /--pr-primary:#ffeedd/)
  await page.waitForSelector('#smartFit')
  await set('minTarget', '46')
  assert.match(await read('html'), /minTarget:46/)
  await click('smartFit')
  assert.doesNotMatch(await read('html'), /,smart:true,minTarget:/)
  await click('shut')
  await click('projects')
  await page.fill('#projectName', 'Test planet')
  await click('snapshot')
  await page.waitForSelector('#versions button')
  await page.keyboard.press('Escape')
  const saved = await project()
  assert.equal(saved.projectName, 'Test planet')
  assert.deepEqual(saved.colors, { primary: '#ffeedd', navy: '#002244' })
  await page.reload()
  await click('projects')
  await page.click('#versions button:first-child')
  await page.waitForSelector('#projectShelf', { state: 'hidden' })
  assert.deepEqual(await project(), saved)

  await click('compareBoards')
  assert.equal(await page.locator('#boardShelf button').count(), 3)
  await page.locator('#boardShelf button').nth(1).click()
  assert.equal(await page.getAttribute('#phone', 'aria-pressed'), 'true')
  await page.locator('#boardShelf button').first().click()
  await click('compareBoards')
  await tab('link')
  await page.selectOption('#choose', '0')
  await page.click('#stamps summary')
  await click('symbolCreate')
  await set('symbolName', 'Comet trail')
  await page.selectOption('#symbolIcon', 'moon')
  await page.selectOption('#symbolFrame', 'leaf')
  await click('symbolApply')
  await page.selectOption('#choose', '1')
  await click('symbolDetach')
  await page.selectOption('#choose', '0')
  await set('symbolFace', '#223366')
  const face = (i) =>
    page
      .locator('#links .sign')
      .nth(i)
      .evaluate((el) => getComputedStyle(el).getPropertyValue('--pr-primary').trim())
  assert.equal(await face(0), '#223366')
  assert.equal(await face(1), '#ffdf62')
  assert.equal(await face(2), '#223366')
  await page.selectOption('#action', 'count')
  await set('actionText', 'Tapped')
  const styled = await project()
  assert.equal(styled.links[1].symbol, undefined)
  assert.equal(styled.links[1].localLook.icon, 'moon')
  assert.equal(styled.symbols.length, 1)
  await click('reset')
  await upload('file', 'styled.json', styled)
  await page.waitForSelector('#message:text("Draft opened")')
  assert.deepEqual(await project(), styled)
  assert.equal(await face(1), '#ffdf62')
  await click('export')
  const html = await read('html')
  assert.ok(html.includes('#223366'))
  assert.match(html, /https:\/\/cdn\.jsdelivr\.net\/npm\/playroom-theme@/)
  const [download] = await Promise.all([page.waitForEvent('download'), click('download')])
  const singleFile = readFileSync(await download.path(), 'utf8')
  assert.match(singleFile, /data:font\/woff2;base64/)
  assert.match(singleFile, /dist\/Tailwind-LICENSE.txt/)
  assert.match(singleFile, /fonts\/fredoka-OFL.txt/)
  assert.doesNotMatch(singleFile, /<link rel="stylesheet"|<script src=|url\(\.\.\/fonts\//)
  const exported = await page.context().newPage()
  exported.on('pageerror', (e) => errors.push(e.message))
  exported.on('requestfailed', (req) => errors.push(req.url()))
  await exported.setContent(singleFile)
  await exported.evaluate(() => document.fonts.ready)
  assert.ok(await exported.evaluate(() => document.fonts.check('700 20px "Playroom Fredoka"')))
  assert.equal(
    await exported.locator('#artboard .pr-anchor svg[aria-hidden=true]').count(),
    styled.links.length
  )
  const first = exported.getByRole('button', { name: styled.links[0].name, exact: true })
  await first.press('Space')
  assert.match(await exported.locator('output').innerText(), /Tapped.*1/)
  assert.equal(
    await exported
      .locator('#artboard .pr-anchor')
      .nth(1)
      .evaluate((el) => getComputedStyle(el).getPropertyValue('--pr-primary').trim()),
    '#ffdf62'
  )
  await exported.close()
  await click('shut')

  // No external SVG elements, scripts or event handlers enter the scene.
  await tab('studio')
  await upload(
    'pathFile',
    'trace.svg',
    '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 5 L100 5"/>' +
      '<g transform="rotate(90)"><path id="straight" transform="scale(2)" d="M0 0L100 0"/></g>' +
      '<script>throw Error("import")</script></svg>'
  )
  await page.waitForSelector('#svgPicker')
  await page.selectOption('#svgRoute', '1')
  await click('importRoute')
  const traced = (await project()).wide.nodes
  assert.equal(traced.length, 64)
  assert.ok(Math.abs(traced[0][0] - traced.at(-1)[0]) < 0.01)
  assert.ok(traced.at(-1)[1] - traced[0][1] > 75)
  const bad = structuredClone(saved)
  bad.colors.navy = 'url(unknown)'
  assert.equal(valid(bad), false)
  await upload('file', 'corrupt.json', bad)
  await page.waitForSelector('#message[data-error]')
  const legacy = { ...original, revision: 2 }
  delete legacy.smart
  delete legacy.minTarget
  await upload('file', 'original.json', legacy)
  await page.waitForSelector('#message:text("Draft opened")')
  const migrated = await project()
  assert.equal(migrated.revision, 3)
  assert.equal(migrated.smart, undefined)
  assert.deepEqual(migrated.wide, original.wide)
  for (const width of [320, 375, 414, 768, 1180]) {
    await page.setViewportSize({ width, height: 800 })
    await tick()
    assert.equal(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
      true,
      String(width)
    )
  }
  assert.deepEqual(errors, [])
  console.log(
    'Layout Lab 4 artboards, symbols, projects, geometry, import, migration and sweep repairs passed in ' +
      engine.name()
  )
}

;(async () => {
  const browser = await engine.launch()
  try {
    const context = await browser.newContext({
      offline: true,
      viewport: { width: 1280, height: 880 },
    })
    await test(await context.newPage())
  } finally {
    await browser.close()
  }
})().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
