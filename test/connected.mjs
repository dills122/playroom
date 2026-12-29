// The six starters exercise the published browser bundle, including local file exports.
import { chromium, firefox, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
const engine = process.argv.includes('--webkit')
  ? webkit
  : process.argv.includes('--firefox')
  ? firefox
  : chromium
const browser = await engine.launch()
const dir = await mkdtemp(join(tmpdir(), 'pr-connected-'))
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1366, height: 850 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('requestfailed', (r) => errors.push(r.url().slice(0, 120)))
  page.setDefaultTimeout(6500)
  // Exercise automatic breakpoints without the Lab's explicit variants or layout CSS.
  await page.goto('data:text/html,<!DOCTYPE html><title>Container resize</title>')
  await page.addStyleTag({ path: 'dist/connected.css' })
  await page.addScriptTag({ path: 'dist/connected.js' })
  await page.addScriptTag({ path: 'wireframes/starters.js' })
  const resize = await page.evaluate(async () => {
    const warnings = []
    window.addEventListener('error', (e) => warnings.push(e.message))
    const root = document.body.appendChild(document.createElement('div'))
    root.style.width = '960px'
    const project = structuredClone(PlayroomStarters.orbit)
    let changes = 0
    const api = Playroom.connected(root, project, {
      change() {
        changes++
      },
    })
    const target = root.querySelector('[data-key="planet0"]')
    target.focus()
    const redraws = []
    const tick = () => new Promise((resolve) => requestAnimationFrame(resolve))
    for (const width of [390, 620, 619, 320, 960]) {
      root.style.width = width + 'px'
      await tick()
      await tick()
      await tick()
      redraws.push([api.report.width, api.report.fallback, document.activeElement === target])
    }
    const beforeEdit = changes
    const label = project.wide.layers.find((l) => l.key === 'planet0')
    label.captionX = 52
    api.update(project)
    const x = root.querySelector('[data-layer="planet0"] text').getAttribute('x')
    label.readout = true
    api.update(project)
    const readout = root
      .querySelector('[data-layer="planet0"] text')
      .classList.contains('pr-readout')
    api.destroy()
    return { warnings, redraws, x, readout, beforeEdit }
  })
  assert.deepEqual(resize.warnings, [])
  assert.equal(resize.beforeEdit, 6, 'one initial render and one per width')
  assert.deepEqual(resize.redraws, [
    [520, false, true],
    [1000, true, true],
    [520, false, true],
    [520, true, true],
    [1000, false, true],
  ])
  assert.equal(resize.x, '52')
  assert.equal(resize.readout, true)
  // A room number may sit on either side of a button, even across redraws.
  await page.evaluate(() => {
    const root = document.body.appendChild(document.createElement('div'))
    root.style.width = '480px'
    const layer = (key, x) => ({ key, type: 'control', label: key, x, y: 60, width: 100, height: 70 })
    const project = {
      format: 'playroom-connected', version: 1, title: 'House', parameter: 'Time', value: 0,
      wide: { width: 480, height: 120, layers: [layer('room1', 90), layer('room2', 290)] },
    }
    const activations = []
    const api = Playroom.connected(root, project, {
      decorate(button, layer) {
        if (button.parentNode.querySelector('b')) return
        const number = document.createElement('b')
        number.textContent = layer.key.slice(-1)
        if (layer.key === 'room1') button.before(number)
        else button.after(number)
      },
      activate(key, layer) {
        activations.push([key, layer.active, layer === api.report.controls.find(c => c.key === key)])
      },
    })
    window.rooms = { api, root, activations }
  })
  await page.locator('[data-key=room2]').press('Enter')
  await page.locator('[data-key=room1]').press('Space')
  const rooms = await page.evaluate(() => {
    const { root, api, activations } = window.rooms
    api.refresh()
    const result = {
      activations,
      buttons: [...root.querySelectorAll('button')].map(b => b.getAttribute('aria-pressed')),
      numbers: [...root.querySelectorAll('b')].map(b => b.textContent),
      focus: document.activeElement.dataset.key,
    }
    api.destroy()
    root.remove()
    delete window.rooms
    return result
  })
  assert.deepEqual(rooms, {
    activations: [['room2', true, true], ['room1', true, true]],
    buttons: ['true', 'false'],
    numbers: ['1', '2'],
    focus: 'room1',
  })
  // A synchronous change handler can replace the selected control or destroy the board.
  const stale = await page.evaluate(() => {
    const activations = []
    for (const mode of ['replace', 'destroy']) {
      const root = document.body.appendChild(document.createElement('div'))
      const project = structuredClone(PlayroomStarters.orbit)
      let action
      const api = Playroom.connected(root, project, {
        activate: key => activations.push(key),
        change() { action?.() },
      })
      const original = root.querySelector('[data-key=planet0]')
      action = () => {
        action = undefined
        if (mode === 'destroy') api.destroy()
        else api.update(PlayroomStarters.tree)
      }
      original.click()
      original.click()
      if (mode !== 'destroy') api.destroy()
      root.remove()
    }
    return activations
  })
  assert.deepEqual(stale, [])
  const checks = await page.evaluate(() => {
    const { connected, resolveConnected, findFreeSpace, moveLayer, inspectRange, screenToScene } =
      Playroom
    const root = document.body.appendChild(document.createElement('div'))
    root.style.width = '400px'
    const art = {
      key: 'picture',
      type: 'art',
      interactive: true,
      label: 'Bakery',
      destination: 'oven',
      description: 'Open the oven',
      badge: '↗',
      shape: 'circle',
      x: 158,
      y: 100,
      width: 64,
      height: 64,
      caption: 'Bakery',
      svg: '<circle cx="32" cy="32" r="31" fill="gold"/>',
    }
    const sign = {
      key: 'sign',
      type: 'control',
      label: 'Sign',
      width: 64,
      height: 64,
      x: 100,
      y: 100,
    }
    const wide = { width: 400, height: 200, layers: [sign, art] }
    const project = {
      format: 'playroom-connected',
      version: 1,
      value: 0,
      parameter: 'Trip',
      title: 'Visit',
      wide,
    }
    let activated
    const api = connected(root, project, {
      activate: (k, l) => (activated = [k, l.destination]),
      decorate: (button, l) => (button.title = l.label),
    })
    const test = []
    const picture = root.querySelector('[data-key=picture]')
    test.push(
      api.report.fallback,
      api.report.issues[0].code === 'overlap',
      picture.title === 'Bakery',
      picture.getAttribute('aria-description') === 'Open the oven'
    )
    art.allowOverlap = ['sign']
    art.destination = 'shop'
    delete art.description
    api.update(project)
    picture.focus()
    picture.click()
    test.push(
      !api.report.fallback,
      !picture.hasAttribute('aria-description'),
      activated.join('/') === 'picture/shop',
      picture.matches(':focus'),
      picture.getAttribute('aria-pressed') === 'true',
      picture.dataset.destination === 'shop',
      picture.parentNode.querySelector('.pr-badge-label').textContent === '↗'
    )
    const rect = root.getBoundingClientRect()
    const point = screenToScene(root, wide, rect.left + 100, rect.top + 50)
    test.push(point.x === 100, point.y === 50)
    art.interactive = false
    delete art.allowOverlap
    art.obstacle = true
    api.update(project)
    test.push(
      api.report.fallback,
      api.report.issues[0].code === 'obstructed',
      api.report.controls.length === 1
    )
    art.hidden = true
    api.update(project)
    test.push(!api.report.fallback)
    api.destroy()
    const outer = connected(root, project, {
      obstacles: () => [{ key: 'hat', x: 158, y: 100, width: 64, height: 64 }],
    })
    test.push(
      outer.report.fallback,
      !root.querySelector('[data-layer=hat]'),
      outer.report.obstacles.length === 1
    )
    outer.destroy()
    root.remove()
    const group = { key: 'g', type: 'group', x: 100, y: 100, label: 'Group', angle: 90, scaleX: 2 }
    const f = { ...wide, layers: [group, { ...sign, parent: 'g', bind: { dx: [0, 5] } }] }
    const opts = {
      obstacles: (_, v) =>
        v === 17 ? [{ key: 'hat', x: 159, y: 100, width: 64, height: 64 }] : [],
    }
    const sweep = inspectRange(f, opts)
    test.push(
      sweep.samples.length === 101,
      sweep.issues[0].values.join() === '17',
      inspectRange(f, { step: 30 }).samples.length === 5
    )
    const delta = findFreeSpace(sweep.samples, 'sign')
    const first = sweep.samples[0].controls[0]
    const moved = moveLayer(f.layers[1], first, 0, 10)
    test.push(moved.bind.dx.join() === '5,10', f.layers[1].bind.dx.join() === '0,5')
    f.layers[1] = moveLayer(f.layers[1], first, delta.dx, delta.dy)
    test.push(inspectRange(f, opts).issues.length === 0)
    const blocked = resolveConnected(wide, 0, null, 1, [
      { key: 'wall', x: 200, y: 100, width: 400, height: 200 },
    ])
    test.push(findFreeSpace(blocked, 'sign', { rings: 3 }) === null)
    return test
  })
  assert.deepEqual(
    checks,
    checks.map(() => true)
  )
  const url = pathToFileURL('docs/research/layout-lab/connected.html').href
  await page.goto(url + '#gears')
  const count = async (n) =>
    page.waitForFunction((n) => document.querySelectorAll('#board .pr-hit').length === n, n)
  await count(15)
  assert.equal(await page.locator('#starters button').count(), 6)
  assert.equal(await page.innerText('#variantNote'), 'Only in wide · Gear 15')
  const problems = await page.evaluate(() => {
    const { validateConnected, resolveConnected } = Playroom
    const result = []
    for (const project of Object.values(PlayroomStarters)) {
      validateConnected(project)
      for (const f of [project.wide, project.tall])
        for (let value = 0; value <= 100; value += 5) {
          const r = resolveConnected(f, value, project.selected)
          for (const i of r.issues)
            if (i.code !== 'under-44px')
              result.push([project.title, f.width, value, i.code, i.keys])
        }
    }
    return result
  })
  assert.deepEqual(problems.slice(0, 5), [])
  await page.click('#wire')
  assert.equal(await page.locator('[data-wire]').count(), 1)
  await page.click('#play')
  await page.waitForFunction(() => +document.querySelector('#dial').value !== 45)
  await page.click('#play')
  await page.click('#tall')
  await count(14)
  await page.click('#wide')
  await count(15)
  await page.click('#stress')
  assert.match(await page.innerText('#summary'), /101 slider/)
  await page.click('[data-key="tree"].starter')
  await count(13)
  assert.equal(await page.isHidden('#variantNote'), true)
  await page.click('#stack [data-key="twig0"] button:first-child')
  const route = page.getByLabel('Route', { exact: true })
  await route.selectOption('elbow')
  assert.match(await page.getAttribute('[data-layer="twig0"] path', 'd'), /H/)
  await page.click('#undo')
  assert.equal(await route.inputValue(), 'curve')
  await page.click('#redo')
  assert.equal(await route.inputValue(), 'elbow')
  await page
    .locator('#overlay circle[data-end="to"]')
    .dragTo(page.locator('.pr-hit[data-key="leaf1"]'))
  assert.equal(await page.getByLabel('To', { exact: true }).inputValue(), 'leaf1')
  await page.click('.starter[data-key="garden"]')
  await count(7)
  const before = await page.getAttribute('[data-layer="stem0"] path', 'd')
  const flower = page.locator('.pr-hit[data-key="item0"]')
  const box = await flower.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 25, box.y + box.height / 2 + 8, { steps: 5 })
  await page.mouse.up()
  assert.notEqual(await page.getAttribute('[data-layer="stem0"] path', 'd'), before)
  await page.click('#undo')
  assert.equal(await page.getAttribute('[data-layer="stem0"] path', 'd'), before)
  assert.ok(await page.getByLabel('Destination ID').isHidden())
  await page.getByLabel('Layer name').fill('New bloom')
  await page.getByLabel('Layer name').press('Tab')
  assert.equal(await flower.getAttribute('aria-label'), 'New bloom')
  await page.click('#copy')
  await count(8)
  await page.click('#undo')
  await count(7)
  await page.selectOption('#add', 'Picture')
  if (!await page.getByLabel('Destination ID').isVisible())
    await page.locator('#fields summary').filter({ hasText: 'Label & action' }).click()
  await page.getByLabel('Destination ID').fill('star-page')
  await page.getByLabel('Destination ID').press('Tab')
  await page.getByRole('button', { name: 'Find free space' }).click()
  await page.click('#save')
  const download = async (id) => {
    const ready = page.waitForEvent('download')
    await page.click('#' + id)
    const file = await ready,
      path = join(dir, file.suggestedFilename())
    await file.saveAs(path)
    return path
  }
  const json = await download('json'),
    html = await download('html'),
    zip = await download('zip')
  const saved = JSON.parse(await readFile(json, 'utf8'))
  assert.equal(saved.wide.layers.find((l) => l.key === 'item0').label, 'New bloom')
  execFileSync('unzip', ['-q', zip, '-d', dir])
  assert.deepEqual(JSON.parse(await readFile(join(dir, 'project.json'), 'utf8')), saved)
  await page.keyboard.press('Escape')
  await page.click('#reset')
  await page.setInputFiles('#import', json)
  await page.waitForSelector('.pr-hit[aria-label="New bloom"]')
  for (const f of [html, join(dir, 'index.html')]) {
    await page.goto(pathToFileURL(f).href)
    await page.waitForSelector('[data-arranged] [aria-label="New bloom"]')
    await page.locator('button[aria-label="Lucky star"]').press('Enter')
    assert.equal(await page.innerText('#destination'), 'Lucky star → star-page')
    await page.locator('input[type=range]').press('End')
    await page.locator('button[aria-label="New bloom"]').click()
    assert.equal(await page.getAttribute('button[aria-label="New bloom"]', 'aria-pressed'), 'true')
  }
  await page.goto(url + '#hive')
  await count(13)
  assert.equal(
    await page.innerText('#variantNote'),
    'Only in tall · Cell 14, Cell 15, Cell 16, Cell 17'
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await page.click('#tall')
  await count(17)
  await page.focus('.pr-hit[data-key="item16"]')
  await page.evaluate(() => document.getElementById('wide').click())
  await count(13)
  assert.ok(await page.evaluate(() => document.activeElement.classList.contains('pr-hit')))
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const fallback = await page.evaluate(() => {
    const root = document.createElement('div')
    document.body.append(root)
    root.style.width = '200px'
    const api = Playroom.connected(root, PlayroomStarters.gears)
    const result = [
      api.report.fallback,
      Math.min(
        ...[...root.querySelectorAll('button')].map((b) => b.getBoundingClientRect().height)
      ),
    ]
    api.destroy()
    return result
  })
  assert.equal(fallback[0], true)
  assert.ok(fallback[1] >= 44)
  await page.setInputFiles('#import', 'connected-example.json')
  await count(2)
  assert.equal(await page.isHidden('#variantNote'), true)
  await page.click('#tall')
  const sky = page.locator('#board [data-key="leaf"]')
  assert.equal(await sky.getAttribute('aria-label'), 'Sky')
  await page.locator('#dial').press('Home')
  const left = await sky.boundingBox()
  await page.locator('#dial').press('End')
  assert.ok((await sky.boundingBox()).x > left.x)
  await page.selectOption('#add', 'Picture')
  await count(3)
  const star = page.locator('#board [aria-label="Lucky star"]')
  if (!await page.getByLabel('Destination ID').isVisible())
    await page.locator('#fields summary').filter({ hasText: 'Label & action' }).click()
  await page.getByLabel('Destination ID').fill('stars')
  await page.getByLabel('Destination ID').press('Tab')
  assert.equal(await star.getAttribute('data-destination'), 'stars')
  assert.ok(await page.getByLabel('Destination ID').isVisible())
  await page.getByLabel('Picture role').selectOption('reserve')
  await count(2)
  await page.getByLabel('Picture role').selectOption('button')
  await count(3)
  await page.getByLabel('Y', { exact: true }).fill('104')
  await page.getByLabel('Y', { exact: true }).press('Tab')
  await page.getByRole('button', { name: 'Preview move', exact: true }).click()
  assert.match(await page.innerText('#moveInfo'), /101 slider positions/)
  await page.keyboard.press('Escape')
  assert.equal(await page.getByLabel('Shift Y', { exact: true }).inputValue(), '0')
  await page.getByRole('button', { name: 'Preview move', exact: true }).click()
  await page.click('#applyMove')
  assert.match(await page.innerText('#hint'), /Moved in tall/)
  await page.click('#stress')
  assert.doesNotMatch(await page.innerText('#issues'), /overlap/)
  await page.click('#undo')
  assert.equal(await page.getByLabel('Shift Y', { exact: true }).inputValue(), '0')
  await page.setInputFiles('#upload', 'wireframes/thumbs/tree.webp')
  await page.waitForSelector('#board image[href^="data:image/webp"]', { state: 'attached' })
  // Intercept the whole origin offline to exercise real browser storage.
  // file:// storage lifetime differs between browsers.
  const editor = await browser.newPage()
  const local = 'https://playroom.test/docs/research/layout-lab/connected.html'
  editor.setDefaultTimeout(5000)
  editor.on('pageerror', (e) => errors.push(e.message))
  await editor.route('**/*', (route) => {
    if (!route.request().url().startsWith('https://playroom.test/')) return route.abort()
    const path = new URL(route.request().url()).pathname.slice(1)
    return route.fulfill({ path })
  })
  await editor.goto(local + '#orbit?value=88&selected=planet1&variant=tall')
  assert.equal(await editor.inputValue('#dial'), '88')
  assert.equal(await editor.getAttribute('#tall', 'aria-pressed'), 'true')
  assert.match(await editor.innerText('#saveStatus'), /no changes/)
  // WebKit defaults to Option-Tab for links and buttons.
  await editor.keyboard.press(engine === webkit ? 'Alt+Tab' : 'Tab')
  await editor.keyboard.press('Enter')
  assert.equal(await editor.getAttribute('#board .pr-hit:focus', 'data-key'), 'planet1')
  await editor.keyboard.press('ArrowRight')
  assert.equal(await editor.isEnabled('#undo'), true)
  const name = editor.getByLabel('Layer name')
  await name.fill('First rename')
  const offset = editor.getByLabel('Offset X', { exact: true })
  await offset.click()
  assert.ok(await offset.evaluate(el => el === document.activeElement))
  assert.match(await editor.innerText('#saveStatus'), /Saved on this device/)
  await editor.click('.starter[data-key="tree"]')
  await editor.waitForSelector('.starter[data-key="tree"][aria-pressed=true]')
  await editor.click('.starter[data-key="orbit"]')
  await editor.waitForSelector('.starter[data-key="orbit"][aria-pressed=true]')
  assert.equal(await editor.isEnabled('#undo'), true)
  assert.equal(await name.inputValue(), 'First rename')
  await name.fill('Test Planet')
  assert.match(await editor.innerText('#saveStatus'), /changes pending/)
  // Reload directly, without first tabbing away from the edited field.
  await editor.reload()
  assert.equal(await name.inputValue(), 'Test Planet')
  assert.equal(await editor.inputValue('#dial'), '88')
  await editor.goto(local + '#orbit?value=99&variant=wide')
  await editor.click('#incoming')
  assert.equal(await editor.inputValue('#dial'), '99')
  assert.match(await editor.innerText('#saveStatus'), /protected/)
  await editor.click('#drafts')
  await editor.click('#restore')
  assert.equal(await name.inputValue(), 'Test Planet')
  await editor.click('#drafts')
  editor.once('dialog', (d) => d.accept())
  await editor.click('#discard')
  assert.doesNotMatch(await name.inputValue(), /Test Planet/)
  await editor.setViewportSize({ width: 390, height: 844 })
  await editor.click('#mobileTools [data-jump=inspect]')
  const canvas = await editor.locator('#canvas').boundingBox()
  const field = await name.boundingBox()
  assert.ok(canvas.y >= 0 && canvas.y + canvas.height < field.y && field.y + field.height < 844)
  await editor.click('#mobileTools [data-jump=layers]')
  await editor.keyboard.press('Home')
  await editor.keyboard.press('ArrowDown')
  assert.equal(
    await editor
      .locator('#stack .layer:nth-child(2) button:first-child:focus[aria-pressed=true]')
      .count(),
    1
  )
  const slot = 'playroom.wireframe.v1.orbit'
  assert.equal(await editor.evaluate((id) => localStorage.getItem(id), slot), null)
  await editor.evaluate((id) => localStorage.setItem(id, '{'), slot)
  await editor.reload()
  assert.match(await editor.innerText('#saveStatus'), /Unreadable/)
  await editor.locator('#dial').press('End')
  assert.equal(await editor.evaluate((id) => localStorage.getItem(id), slot), '{')
  await editor.close()

  const blocked = await browser.newPage({ offline: true })
  blocked.on('pageerror', (e) => errors.push(e.message))
  await blocked.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('Disabled')
      },
    })
  )
  await blocked.goto(url + '#orbit')
  assert.match(await blocked.innerText('#saveStatus'), /unavailable/)
  await blocked.locator('#dial').press('End')
  assert.match(await blocked.innerText('#saveStatus'), /Could not save/)
  assert.equal(
    await blocked.evaluate(() => dispatchEvent(new Event('beforeunload', { cancelable: true }))),
    false
  )
  await blocked.close()
  assert.deepEqual(errors, [])
  console.log(
    engine.name(),
    'six starters, geometry, keyboard, drafts, recovery, fallback, offline HTML and ZIP passed'
  )
} finally {
  await browser.close()
  await rm(dir, { recursive: true, force: true })
}
