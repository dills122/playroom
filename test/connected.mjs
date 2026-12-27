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
  const url = pathToFileURL('docs/research/layout-lab/connected.html').href
  await page.goto(url + '#gears')
  const count = async (n) =>
    page.waitForFunction((n) => document.querySelectorAll('#board .pr-hit').length === n, n)
  await count(15)
  assert.equal(await page.locator('#starters button').count(), 6)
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
  assert.match(await page.innerText('#summary'), /11 slider/)
  await page.click('[data-key="tree"].starter')
  await count(13)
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
  await page.getByLabel('Layer name').fill('New bloom')
  await page.getByLabel('Layer name').press('Tab')
  assert.equal(await flower.getAttribute('aria-label'), 'New bloom')
  await page.click('#copy')
  await count(8)
  await page.click('#undo')
  await count(7)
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
    await page.locator('input[type=range]').press('End')
    await page.locator('button[aria-label="New bloom"]').click()
    assert.equal(await page.getAttribute('button[aria-label="New bloom"]', 'aria-pressed'), 'true')
  }
  await page.goto(url + '#hive')
  await count(13)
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
  assert.deepEqual(errors, [])
  console.log(
    engine.name(),
    'six starters, geometry, edits, focus, fallback, round trip, offline HTML and ZIP passed'
  )
} finally {
  await browser.close()
  await rm(dir, { recursive: true, force: true })
}
