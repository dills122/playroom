import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'
import { project } from '../examples/bubble-bay/src/map.js'

const json = 'starters/bubble-bay/bubble-bay.json'
const read = file => readFileSync(file, 'utf8')
const example = file => read('examples/bubble-bay/' + file)
assert.deepEqual(JSON.parse(read(json)), project)
assert.equal(read('starters/bubble-bay/art.js'), example('src/art.js'))
const steps = [
  ['lessons/plain.astro'],
  ['lessons/board.astro', 'lessons/pin.js'],
  ['lessons/board.astro', 'lessons/wire.js'],
  ['lessons/board.astro', 'lessons/paint.js'],
  ['lessons/tide.astro', 'lessons/current.js'],
  ['src/pages/index.astro', 'src/map.js'],
]
const buttons = /const buttons[\s\S]*?\}\)\)/
const normalize = source => source.replace(/\s+/g, ' ').trim()
const live = await exampleServer()
const guide = live.base + 'starters/bubble-bay/'
const reef = '.pr-hit[data-key="Reef"]'

// Recreate both files from the changes the reader sees, before opening Full files.
function edit({ page, map }, parts) {
  if (parts.map) map = parts.map
  if (parts.page) page = parts.page
  if (parts.art) {
    map = parts.art + '\n\n' + map
      .replace(/svg: '<circle.*'/, parts.sub)
      .replace(buttons, parts.buttons)
      .replace(/return \{ width,.*/, parts.sea)
  }
  if (parts.angle) {
    map = map.replace('svg: sub', 'svg: sub,\n' + parts.angle)
      .replace(buttons, parts.buttons)
      .replace(/export const project[\s\S]+/, parts.project)
    page = page.replace('\n---', '\n' + parts.data + '\n---')
      .replace('</pr-connected>', '</pr-connected>\n' + parts.dial)
      .replace('</script>', '</script>\n' + parts.skin)
  }
  if (parts.destination) {
    map = map.replace(/bind: \{ dy: .+/, '$&,\n' + parts.destination)
      .replace(/\]\)\n\}\s*$/, ']),\n' + parts.notes + '\n}')
    page = page.replace(/<output.*<\/output>/, parts.progress)
      .replace('</section>', '</section>\n' + parts.windows + '\n' + parts.crewLink)
      .replace(/<script>[\s\S]*?<\/script>/, parts.script)
  }
  return { page, map }
}

async function walk(p) {
  await p.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    value: { async writeText(text) { window.copied = text } },
  }))
  await p.goto(guide)
  const view = p.frameLocator('#sample')
  const map = view.locator('pr-connected')
  const spot = view.locator(reef)
  const width = () => map.evaluate(el => el.controller.report.width)
  const choose = async id => {
    await view.locator('.pr-hit[data-key="' + id + '"]').press('Enter')
    await view.locator('#' + id + '[open]').waitFor()
    await p.keyboard.press('Escape')
    await view.locator('dialog[open]').waitFor({ state: 'hidden' })
  }
  await choose('Reef')
  await p.click('#stage')
  let files = {}
  for (const [i, [pageFile, mapFile]] of steps.entries()) {
    if (i) await p.click('#next')
    await p.locator('[data-step]').nth(i).waitFor()
    const path = i === 5 ? 'preview/' : 'preview/' + (i + 1) + '/'
    await p.waitForFunction(url => document.getElementById('sample').contentDocument?.URL === url, guide + path)
    await view.locator('h1').waitFor()
    if (i) await spot.waitFor()
    const parts = await p.locator('section:visible [data-part]').evaluateAll(blocks =>
      Object.fromEntries(blocks.map(el => [el.dataset.part, el.textContent])))
    files = edit(files, parts)
    const check = async (file, selector, result) => {
      const expected = example(file)
      assert.equal(normalize(result), normalize(expected), 'Reconstruct ' + file)
      await p.locator('.docs-code:visible').filter({ has: p.locator(selector) }).locator('.docs-copy').click()
      assert.equal((await p.evaluate(() => window.copied)).trim(), expected.trim(), 'Copy ' + file)
    }
    if (i) await p.click('#fileLink')
    await check(pageFile, i ? '#fullPage' : '[data-part="page"]', files.page)
    if (i) {
      await check(mapFile, '#fullMap', files.map)
      await p.click('#files summary')
    }
    if (i === 5) {
      await p.click('#crewFiles summary')
      for (const [name, file] of [['crew','src/crew.js'], ['log','src/pages/crew.astro']]) {
        const selector = '[data-crew="' + name + '"]'
        await check(file, selector, await p.textContent(selector))
      }
      await p.click('#crewFiles summary')
    }
    assert.equal(await view.locator('.pr-hit').count(), [0, 1, 4, 4, 4, 4][i])
    if (i === 1 || i === 2) {
      await p.locator('#x').press('End')
      await p.locator('#y').press('Home')
      assert.match(await p.textContent('[data-step]:not([hidden]) [data-part="map"]'), /216, (y: )?92/)
      assert.deepEqual(await map.evaluate(el => {
        const { layers, issues } = el.controller.report
        const hose = layers.find(l => l.key === 'hose-Reef')
        const target = hose ? hose.ends[1] : layers.find(l => l.key === 'Reef')
        return [target.x, target.y, issues]
      }), [216, 92, []])
      await spot.click()
      assert.equal(await view.locator('output').textContent(), 'You chose Reef')
      await p.click('#reset')
      assert.equal((await p.textContent('#fullMap')).trim(), files.map.trim())
    }
    if (i >= 3) {
      await p.click('#wire')
      await view.locator('[data-wire] .pr-hit-ring').first().waitFor()
      await p.click('#wire')
    }
    if (i >= 4) {
      const dial = view.getByRole('slider', { name: project.parameter })
      assert.equal(await dial.inputValue(), String(project.value))
      assert.match(files.page, /value=\{project\.value\}/)
      assert.match(files.page, /\{project\.parameter\}/)
      await dial.press('End')
      assert.equal(await width(), 800)
      await p.click('#phone')
      assert.equal(await width(), 480)
      assert.equal(await dial.inputValue(), '100')
      await p.click('#phone')
      assert.equal(await width(), 800)
    }
    for (const width of [320, 390, 1280]) {
      await p.setViewportSize({ width, height: 900 })
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'guide ' + width)
      assert.ok(await view.locator('body').evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'page ' + width)
    }
  }
  for (const [i, key] of ['Reef', 'Reef', 'Cave', 'Wreck', 'Lab'].entries()) {
    await choose(key)
    assert.equal(await view.locator('output').textContent(), Math.max(i, 1) + ' of 4 stops visited')
  }
  await p.goBack()
  await p.locator('[data-step="move"]').waitFor()
  await p.click('#final')
  await view.locator('dialog#Cave').waitFor({ state: 'attached' })
  await p.goBack()
  await p.locator('[data-step="paint"]').waitFor()
}

// Exercise the built site with the published layout engine, including the two extremes.
async function explore(p) {
  await p.goto(guide + 'preview/')
  await p.locator(reef).waitFor()
  for (const [width, expected] of [[1060, 800], [375, 480]]) {
    await p.setViewportSize({ width, height: 820 })
    await p.waitForFunction(w => document.querySelector('pr-connected').controller.report.width === w, expected)
    const failures = await p.locator('pr-connected').evaluate(el => {
      const failed = []
      for (let i = 0; i <= 100; i++) {
        el.controller.set(i)
        const { controls, issues, layers } = el.controller.report
        const detached = controls.some(c => {
          const end = layers.find(l => l.to === c.key).ends[1]
          return end.x !== c.matrix.e || end.y !== c.matrix.f
        })
        if (issues.length || detached || controls.length !== 4) failed.push({ i, issues, detached })
      }
      return failed
    })
    assert.deepEqual(failures, [])
    await p.click(reef)
    await p.locator('#Reef[open] button').click()
    await p.locator(reef + ':focus').waitFor()
  }
  // Candidate widths for this landscape viewport cross the phone breakpoint.
  // A speculative swap used to change the scene aspect ratio every other frame.
  await p.setViewportSize({ width: 844, height: 390 })
  await p.waitForFunction(() => document.querySelector('pr-connected').controller.report.width === 800)
  const frames = await p.locator(reef).evaluate(async button => {
    const samples = []
    for (let i = 0; i < 10; i++) {
      await new Promise(requestAnimationFrame)
      const rect = button.getBoundingClientRect()
      samples.push([
        document.body.dataset.prFit, button.closest('pr-connected').controller.report.width,
        rect.width >= 44 && rect.height >= 44, document.activeElement === button,
        getComputedStyle(button).color, Math.round(rect.width),
      ])
    }
    return samples
  })
  assert.deepEqual(frames[0].slice(0, 5), ['on', 800, true, true, 'rgba(0, 0, 0, 0)'])
  for (const frame of frames) assert.deepEqual(frame, frames[0])
  await p.setViewportSize({ width: 120, height: 740 })
  await p.locator('pr-connected[data-directory]').waitFor()
  await p.locator(reef).press('Enter')
  await p.locator('#Reef[open]').waitFor()
}

async function crew(p) {
  await p.setViewportSize({ width: 1100, height: 830 })
  await p.goto(guide + 'preview/')
  assert.equal(await p.getAttribute('a[href="./crew/"]', 'href'), './crew/')
  await p.goto(guide + 'preview/crew/')
  const port = id => p.locator('#chart button[data-key="' + id + '"]')
  const button = id => p.locator('nav [data-key="' + id + '"]')
  const check = async (id, count) => {
    const win = id === 'Cave' ? 'Reef' : id
    const note = p.locator('#' + win + '[open] [data-note="' + id + '"]')
    await note.waitFor()
    await note.locator('h2:focus').waitFor()
    assert.equal(await note.locator('h2').textContent(), project.destinations.find(n => n.id === id).title)
    assert.equal(await p.textContent('output'), count + ' of 4 stamps')
    assert.equal(await p.locator('nav [data-pr-discovered]').count(), count)
    assert.ok(await button(id).evaluate(node => node.hasAttribute('data-pr-discovered')))
  }
  const close = async opener => {
    await p.keyboard.press('Escape')
    await opener.and(p.locator(':focus')).waitFor()
  }
  await port('Cave').press('Enter')
  await check('Cave', 1)
  assert.equal(await button('Cave').getAttribute('data-pr-discovery'), 'anglerfish')
  assert.equal(await button('Reef').getAttribute('data-pr-discovery'), 'Reef')
  await close(port('Cave'))
  await button('Cave').press('Enter')
  await check('Cave', 1)
  await p.locator('#Reef[open] [data-key="Reef"]').press('Enter')
  await check('Reef', 2)
  await close(button('Cave'))
  await p.getByRole('slider').press('End')
  await port('Reef').press('Enter')
  await check('Reef', 2)
  await p.setViewportSize({ width: 375, height: 812 })
  await p.waitForFunction(() => document.querySelector('#chart').controller.report.width === 480)
  await close(port('Reef'))
  assert.equal(await p.getByRole('slider').inputValue(), '100')
  await port('Wreck').click()
  await check('Wreck', 3)
  await close(port('Wreck'))
  await button('Lab').press('Enter')
  await check('Lab', 4)
  await close(button('Lab'))
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await p.locator('header a').click()
  await p.locator(reef).waitFor()
  assert.equal(p.url(), guide + 'preview/')
}

// Run with --rebuild under Node 24 after npm ci in examples/bubble-bay.
// The browser-only CI jobs run on Node 22 without the starter's Astro installation.
async function rebuild(p, drawing) {
  const cwd = mkdtempSync(join(tmpdir(), 'bubble-bay-import-'))
  let server
  try {
    const starter = resolve('examples/bubble-bay')
    for (const file of ['package.json', 'src']) cpSync(join(starter, file), join(cwd, file), { recursive: true })
    symlinkSync(join(starter, 'node_modules'), join(cwd, 'node_modules'), 'junction')
    writeFileSync(join(cwd, 'src/bay.json'), JSON.stringify(drawing))
    writeFileSync(join(cwd, 'src/map.js'), "export { default as project } from './bay.json'\n")
    // Keep the HTTP server responsive while Astro builds in a separate process.
    await promisify(execFile)('npm', ['exec', '--', 'astro', 'build', '--base', '/playroom/'], { cwd })
    server = await exampleServer(undefined, pathToFileURL(join(cwd, 'dist') + '/'))
    assert.equal((await fetch(server.base)).status, 200, 'Fresh Astro build is served at /playroom/')
    await p.goto(server.base)
    await p.locator(reef).waitFor()
    assert.equal(await p.getByRole('slider', { name: drawing.parameter }).inputValue(), String(drawing.value))
    const sub = await p.locator('pr-connected').evaluate(el =>
      el.controller.report.layers.find(l => l.key === 'sub').angle)
    assert.ok(Math.abs(sub - (-7 + 14 * drawing.value / 100)) < 0.001, 'Sub and dial start together')
  } finally {
    server?.server.close()
    rmSync(cwd, { recursive: true, force: true })
  }
}

async function lab(p) {
  await p.setViewportSize({ width: 1360, height: 900 })
  await p.goto(live.base + 'docs/research/layout-lab/connected.html')
  await p.setInputFiles('#import', json)
  const spot = p.locator('#board ' + reef)
  await spot.waitFor()
  await p.click('#wide')
  const hose = p.locator('[data-layer="hose-Reef"] .pr-thread')
  const before = await hose.getAttribute('d')
  const { x, y, width, height } = await spot.boundingBox()
  await p.mouse.move(x + width / 2, y + height / 2)
  await p.mouse.down()
  await p.mouse.move(x + width / 2 + 26, y + height / 2 + 12, { steps: 8 })
  await p.mouse.up()
  assert.notEqual(await hose.getAttribute('d'), before, 'Reef’s cable follows a drag in Layout Lab')
  await p.click('#tall')
  await p.click('#stress')
  assert.match(await p.textContent('#summary'), /101 slider positions/)
  await p.locator('#dial').fill('80')
  await p.click('#save')
  assert.equal(await p.textContent('#unlinked'), '')
  const [download] = await Promise.all([p.waitForEvent('download'), p.click('#json')])
  const exported = JSON.parse(read(await download.path()))
  assert.equal(exported.value, 80)
  const spotIn = frame => frame.layers.find(l => l.key === 'Reef')
  const moved = spotIn(exported.wide)
  assert.ok(moved.dx > 0)
  assert.equal(moved.bind.dy[1] - moved.bind.dy[0], 44)
  assert.deepEqual(spotIn(exported.tall), spotIn(project.tall))
  assert.deepEqual(exported.destinations, project.destinations)
  await p.goto(guide + 'preview/')
  await p.locator(reef).waitFor()
  const end = await p.locator('pr-connected').evaluate((el, data) => {
    el.controller.update(data)
    return el.controller.report.layers.find(l => l.key === 'hose-Reef').ends[1].x
  }, exported)
  assert.ok(Math.abs(end - (moved.x + moved.dx)) < 0.001, 'Exported hose ends at Reef')
  await p.click(reef)
  await p.locator('#Reef[open]').waitFor()
  await p.locator('#Reef[open] button').click()
  await p.locator(reef + ':focus').waitFor()
  if (process.argv.includes('--rebuild')) await rebuild(p, exported)
}

async function test(engine) {
  const browser = await engine.launch()
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 900 } })
    p.setDefaultTimeout(8000)
    const errors = []
    p.on('pageerror', err => errors.push(err.message))
    p.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
    await walk(p)
    await explore(p)
    await crew(p)
    await lab(p)
    assert.deepEqual(errors, [])
    const plain = await browser.newPage({ javaScriptEnabled: false })
    await plain.goto(guide + 'preview/')
    assert.equal(await plain.locator('details').count(), 4)
    assert.equal(await plain.locator('input:visible').count(), 0)
    await plain.locator('summary').first().click()
    await plain.locator('details[open] p').waitFor()
    await plain.goto(guide + 'preview/crew/')
    assert.equal(await plain.locator('details').count(), 4)
    assert.equal(await plain.locator('#home:visible').count(), 0)
    await plain.locator('summary').first().click()
    await plain.locator('details[open] p').waitFor()
    console.log(engine.name(), 'Bubble Bay lessons, copy, crew log, 202 slider positions, fallback and Layout Lab passed')
  } finally {
    await browser.close()
  }
}

try {
  const engines = process.argv.includes('--chromium') ? [chromium]
    : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]
  for (const engine of engines) await test(engine)
} finally {
  live.server.close()
}
