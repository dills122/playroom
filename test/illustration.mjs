// Run offline. Exercises geometry shared by the editor, bundles and exported pages.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import Ajv from 'ajv/dist/2020.js'
import { chromium, firefox, webkit } from 'playwright'

const engine = process.argv.includes('--webkit')
  ? webkit
  : process.argv.includes('--firefox')
    ? firefox
    : chromium
const valid = new Ajv().compile(JSON.parse(readFileSync('src/scene.schema.json')))
const browser = await engine.launch()
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1360, height: 900 } })
  page.setDefaultTimeout(7000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(pathToFileURL('docs/research/layout-lab/index.html').href + '#radio')
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(
    () =>
      document.querySelector('#art img')?.naturalWidth &&
      document.querySelector('#opening').getTotalLength() > 0
  )
  const edit = async (id, value) =>
    page.locator('#' + id).evaluate((el, v) => {
      el.value = v
      el.dispatchEvent(new Event('change'))
    }, String(value))
  const output = async (format) => {
    await edit('format', format)
    return page.inputValue('#source')
  }
  const click = (id) => page.click('#' + id)
  const tab = (name) => page.click('[data-tab="' + name + '"]')
  await click('export')
  const html = await output('html')
  assert(!html.includes('https://cdn.jsdelivr.net'))
  const draft = JSON.parse(await output('project'))
  assert.ok(valid(draft), JSON.stringify(valid.errors))
  await page.evaluate(() => document.querySelector('#publish').close())
  await edit('reserve0', 8)
  await tab('picture')
  await edit('safe0', 4)
  await tab('link')
  await page.selectOption('#choose', '3')
  assert.equal(await page.isChecked('#socketOn'), true)
  await edit('socket0', 28)
  await page.locator('#links .sign').nth(3).press('ArrowRight')
  await tab('layers')
  await edit('panelx', 12)
  await click('export')
  const edited = JSON.parse(await output('project'))
  assert.ok(valid(edited), JSON.stringify(valid.errors))
  assert.equal(edited.wide.reserve[0], 8)
  assert.equal(edited.wide.panels[0].x, 12)
  assert.equal(edited.wide.crop.safe[0], 4)
  assert(edited.wide.links[3].socket[0] > 28)
  assert.deepEqual(edited.phone, draft.phone)
  await page.evaluate(() => document.querySelector('#publish').close())
  const load = (scene) =>
    page.setInputFiles('#file', {
      name: 'club.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(scene)),
    })
  await load(draft)
  await page.waitForFunction(() => document.getElementById('reserve0').value === '4')
  const malformed = structuredClone(draft)
  malformed.wide.crop.safe = [50, 10, 20, 80]
  await load(malformed)
  await page.waitForSelector('#message[data-error]')
  assert.equal(await page.inputValue('#safe0'), '5')
  // Start with regular signs and use the controls to build the new placements.
  await page.selectOption('#scene', 'planet')
  await tab('link')
  await click('socketOn')
  await click('directoryOn')
  await tab('picture')
  await page.locator('#cropTools').evaluate((el) => (el.open = true))
  await click('cropOn')
  await tab('shape')
  await page.locator('#reserveTools').evaluate((el) => (el.open = true))
  await click('reserveOn')
  await tab('layers')
  await page.locator('#panelTools').evaluate((el) => (el.open = true))
  await page.evaluate(() => {
    const boxes = document.querySelectorAll('#multi input[type=checkbox]')
    for (const i of [2, 3]) boxes[i].click()
  })
  await click('addPanel')
  await click('export')
  const created = JSON.parse(await output('project'))
  assert.ok(valid(created), JSON.stringify(valid.errors))
  assert.deepEqual(created.wide.links[0].socket, [50, 50])
  assert.equal(created.wide.links[2].panel, 1)
  assert.equal(created.wide.links[3].panel, 1)
  assert(created.directory && created.wide.crop && created.wide.reserve)
  await page.evaluate(() => document.querySelector('#publish').close())
  // A tilted oval with a heading across the seam. Check the entire forbidden arc.
  const gaps = await page.evaluate(() => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    const results = []
    for (const scale of [1, 1.5]) {
      const sizes = Array.from({ length: 7 }, (_, i) => ({
        width: [1, 4].includes(i) ? 100 * scale : 80,
        height: 44,
      }))
      const cfg = {
        kind: 'orbit',
        start: 0,
        turn: 13,
        span: 360,
        rx: 38,
        ry: 34,
        cx: 50,
        cy: 50,
        spacing: 'labels',
        reserve: [92, 12],
        links: sizes.map(() => ({})),
      }
      const data = LayoutGeometry.plot(cfg, 1100, 680, path, sizes, 8)
      const line = path.cloneNode()
      line.setAttribute('d', data.reserved)
      const rects = data.positions.map((p, i) =>
        LayoutGeometry.box(i, p.x, p.y, sizes[i].width, 44)
      )
      const hits = LayoutGeometry.inspect(rects, 1100, 680, 8)
      for (let j = 0; j <= 100; j++) {
        const p = line.getPointAtLength((line.getTotalLength() * j) / 100)
        if (rects.some((r) => Math.abs(r.x - p.x) <= r.w && Math.abs(r.y - p.y) <= r.h))
          hits.push('reserved')
      }
      results.push(hits)
    }
    return results
  })
  assert.deepEqual(gaps, [[], []])
  const demo = await browser.newPage({ offline: true })
  demo.on('pageerror', (e) => errors.push(e.message))
  demo.setDefaultTimeout(6000)
  await demo.setContent(html)
  await demo.waitForSelector('#artboard[data-arranged]')
  await demo.evaluate(() => document.fonts.ready)
  // Real DOM rectangles, measured after layout, at every integer width in the study.
  const sweep = await demo.evaluate(() => {
    const board = document.querySelector('#artboard')
    const knobs = [...board.querySelectorAll('.pr-anchor')].slice(3, 6)
    let drift = 0,
      min = Infinity
    const failed = []
    knobs[0].focus()
    for (let w = 320; w <= 720; w++) {
      board.style.width = w + 'px'
      board.dispatchEvent(new CustomEvent('pr:measure'))
      if (!board.hasAttribute('data-arranged') || document.activeElement !== knobs[0]) {
        failed.push([w, board.dataset.fallback])
        continue
      }
      const r = board.querySelector('img').getBoundingClientRect()
      knobs.forEach((el, i) => {
        const a = el.getBoundingClientRect()
        min = Math.min(min, a.width, a.height)
        drift = Math.max(
          drift,
          Math.hypot(
            a.x + a.width / 2 - r.x - r.width * (0.23 + i * 0.27),
            a.y + a.height / 2 - r.y - r.height * 0.7
          )
        )
      })
    }
    board.style.removeProperty('width')
    return { drift, min, failed }
  })
  assert.deepEqual(sweep.failed.slice(0, 8), [])
  assert(sweep.drift < 2 && sweep.min >= 44, JSON.stringify(sweep))
  const count = async () =>
    demo.evaluate(
      () =>
        [...document.querySelectorAll('button,a')].filter(
          (b) => b.tabIndex >= 0 && b.getClientRects().length > 0 && !b.disabled
        ).length
    )
  assert.equal(await count(), 14)
  await demo.focus('[data-key="sign3"]')
  assert(
    await demo
      .locator('.pr-directory [data-key="sign3"]')
      .evaluate((el) => el.hasAttribute('data-partner'))
  )
  await demo.click('[data-text-only]')
  assert.equal(await demo.locator('#artboard').isVisible(), false)
  assert.equal(await count(), 14)
  await demo.keyboard.press('Tab')
  assert.equal(await demo.evaluate(() => document.activeElement.dataset.key), 'sign1')
  await demo.keyboard.press('Enter')
  assert.equal(await demo.innerText('.rc-window[open] h2'), 'Club news')
  await demo.keyboard.press('Escape')
  await demo.locator('.rc-window').waitFor({ state: 'hidden' })
  await demo.locator('.pr-directory [data-key="sign3"]').press('Enter')
  await demo.locator('dialog[open]').waitFor()
  await demo.keyboard.press('Escape')
  await demo.locator('dialog').waitFor({ state: 'hidden' })
  assert.equal(await demo.evaluate(() => document.activeElement.dataset.key), 'sign3')
  await demo.click('[data-text-only]')
  await demo.waitForSelector('#artboard[data-arranged]')
  assert.equal(await demo.getAttribute('#artboard [data-key="sign3"]', 'aria-current'), 'page')
  await checkRadio(demo)
  // Five controls move with a frame, with one DOM order and the same focused item.
  const panels = await demo.evaluate(() => {
    const root = document.createElement('nav')
    root.className = 'pr-composition'
    document.body.append(root)
    root.innerHTML = Array.from(
      { length: 5 },
      (_, i) =>
        '<button style="width:48px;height:48px" class="pr-anchor" data-key="p' +
        i +
        '">' +
        i +
        '</button>'
    ).join('')
    const links = Array.from({ length: 5 }, () => ({ panel: 1 }))
    const wide = {
      ratio: 215,
      links,
      panels: [{ x: 76, y: 5, width: 22, height: 90, kind: 'column' }],
    }
    const phone = {
      ratio: 65,
      links,
      panels: [{ x: 2, y: 80, width: 96, height: 18, kind: 'row' }],
    }
    const ctl = Playroom.direction(root, { wide, phone })
    const item = root.children[2]
    item.focus()
    item.setAttribute('aria-pressed', 'true')
    const result = [844, 375, 844].map((w) => {
      root.style.width = w + 'px'
      const r = ctl.refresh()
      return {
        reason: r.reason,
        focus: document.activeElement === item && item.getAttribute('aria-pressed') === 'true',
        locations: r.locations,
      }
    })
    ctl.destroy()
    root.remove()
    return result
  })
  assert.deepEqual(panels[0], panels[2])
  assert(panels.every((p) => !p.reason && p.focus && p.locations.length === 5))
  assert.equal(new Set(panels[0].locations.map((p) => p.x)).size, 1)
  assert.equal(new Set(panels[1].locations.map((p) => p.y)).size, 1)
  // A tall crop of a wide image must not create horizontal scrolling, even with
  // an off-center focal point. Two distant sockets force a smaller scale.
  await demo.setViewportSize({ width: 320, height: 568 })
  const checks = await demo.evaluate(() => {
    const source = document.querySelector('#artboard img')
    const board = document.createElement('nav')
    board.className = 'pr-composition'
    board.innerHTML =
      '<div class="pr-center"></div><button class="pr-anchor" data-key="door" style="width:44px;height:44px">A</button><button data-key="bell" class="pr-anchor" style="width:44px;height:44px">B</button>'
    const img = source.cloneNode()
    img.style.display = 'block'
    board.firstChild.append(img)
    document.body.replaceChildren(board)
    return img.decode().then(() => {
      const wide = {
        ratio: 60,
        artSize: 92,
        crop: { height: 86, safe: [45, 38, 55, 62], focus: [45, 40] },
        links: [{ socket: [45, 55] }, { socket: [57, 55] }],
      }
      const ctl = Playroom.direction(board, { threshold: 0, gap: 0, wide })
      const full = ctl.report
      const scroll = document.documentElement.scrollWidth
      const frame = board.firstChild.getBoundingClientRect()
      const image = img.getBoundingClientRect()
      const focus = Math.abs(image.left + 0.45 * image.width - (frame.left + frame.width * 0.5))
      wide.links = [{ socket: [12, 55] }, { socket: [88, 55] }]
      const reduced = ctl.refresh()
      const visible = board.firstChild.getBoundingClientRect()
      const inside = reduced.locations.every((p) => p.x >= visible.left && p.x <= visible.right)
      const limited = reduced.diagnostics.some((d) => d.code === 'crop-limited')
      wide.links[0].socket = [-1, 12]
      const invalid = ctl.refresh().reason
      ctl.destroy()
      const cleared =
        !board.firstChild.hasAttribute('data-cropped') &&
        !board.firstChild.style.getPropertyValue('--pr-place-image-width')
      return {
        full: full.reason,
        scroll,
        focus,
        reduced: reduced.reason,
        inside,
        limited,
        invalid,
        cleared,
      }
    })
  })
  assert(checks.focus < 2, JSON.stringify(checks))
  assert.deepEqual(
    { ...checks, focus: 0 },
    {
      full: '',
      scroll: 320,
      focus: 0,
      reduced: '',
      inside: true,
      limited: true,
      invalid: 'image',
      cleared: true,
    }
  )
  assert.deepEqual(errors, [])
  console.log(
    engine.name(),
    '401 widths, worst socket drift',
    sweep.drift.toFixed(3),
    'px, smallest knob',
    sweep.min,
    'px. Path, panels, text navigation, offline export and import passed.'
  )
} finally {
  await browser.close()
}

// Exercise the exported scene through the same controls available to visitors.
async function checkRadio(page) {
  const role = (name) => page.locator('[data-station-role="' + name + '"]')
  const control = (name) => page.locator('[data-rc="' + name + '"]').first()
  const dialog = page.locator('dialog.rc-window[open]')
  const close = () => dialog.locator('.rc-close').click()
  const text = () => page.innerText('.rc-show')
  const dial = page.locator('.rc-tuner')
  assert.equal(await control('sound').getAttribute('aria-pressed'), 'false')
  await dial.press('Home')
  assert.match(await text(), /Storm Watch/)
  for (let i = 0; i < 8; i++) await dial.press('ArrowRight')
  assert.match(await text(), /Deep Dive/)
  await control('next').click()
  assert.match(await text(), /Storm Watch/)
  await control('prev').click()
  assert.match(await text(), /Deep Dive/)
  await role('news').click()
  assert.equal(await dialog.locator('.rc-stamp[data-found]').count(), 9)
  assert.match(await dialog.innerText(), /Golden Antenna/)
  await dialog.locator('.rc-stamp').nth(4).click()
  assert.match(await text(), /Rocket Run/)
  await role('air').click()
  await dialog.locator('.rc-choices button').first().click()
  assert.match(await dialog.innerText(), /popcorn/)
  await dialog.locator('.rc-next').click()
  assert.match(await dialog.innerText(), /Robot Shop/)
  await close()
  await role('am').click()
  assert.match(await text(), /Frog Pond/)
  await role('am').click()
  assert.match(await text(), /Night Train/)
  await role('dx').click()
  assert.match(await text(), /Ghost Ship/)
  await role('fm').click()
  assert.match(await text(), /Rocket Run/)
  await role('quiz').click()
  for (const choice of [2, 1, 0]) {
    await dialog.locator('.rc-choices button').nth(choice).click()
    assert.match(await dialog.innerText(), /Correct!/)
    await dialog.getByRole('button', { name: /Next question|See my score/ }).click()
  }
  assert.match(await dialog.innerText(), /3\/3/)
  await dialog.getByText('Play again').click()
  await dialog.locator('.rc-choices button').first().click()
  assert.match(await dialog.innerText(), /answer is DX/)
  await close()
  await role('vote').click()
  const pick = dialog.getByText('Tune to my pick')
  assert(await pick.isDisabled())
  await dialog.getByText('Deep Dive').click()
  await pick.click()
  assert.match(await text(), /Deep Dive/)
  await role('mail').click()
  await dialog.locator('.rc-choices button').nth(1).click()
  assert.match(await dialog.innerText(), /treehouse door/)
  await dialog.getByText('Tune to Moon Base').click()
  assert.match(await text(), /Moon Base/)
  await role('studio').click()
  const pads = dialog.locator('.rc-pads button')
  await pads.nth(0).click()
  await pads.nth(1).click()
  await dialog.getByText('Undo').click()
  assert.match(await dialog.innerText(), /1 of 8/)
  await pads.nth(4).click()
  await dialog.getByText('Play tape').click()
  await dialog.getByText('That’s a wrap!').waitFor()
  await dialog.getByText('Clear').click()
  assert(await dialog.getByText('Play tape').isDisabled())
  await close()
  if ((await control('sound').getAttribute('aria-pressed')) === 'true')
    await control('sound').click()
  // Rotate a phone while switched, then restore the original composition.
  await page.setViewportSize({ width: 320, height: 568 })
  await page.waitForSelector('#artboard[data-compact][data-arranged]')
  const position = () => role('studio').evaluate((el) => el.offsetTop)
  const shelf = await position()
  await control('swap').click()
  assert((await position()) < shelf)
  await page.setViewportSize({ width: 844, height: 390 })
  await page.waitForSelector('#artboard[data-arranged]:not([data-compact])')
  assert.match(await text(), /Moon Base/)
  await control('swap').click()
  assert.equal(await role('dx').getAttribute('aria-pressed'), 'true')
  assert.equal(await control('swap').getAttribute('aria-pressed'), 'false')
  await page.setViewportSize({ width: 1280, height: 800 })
}
