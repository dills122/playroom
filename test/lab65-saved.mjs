// Save a visit, change the sign it depends on and fix it from the failure.
import assert from 'node:assert/strict'
import {chromium, firefox, webkit} from 'playwright'
import {exampleServer} from './worlds/server.mjs'

const engines = process.argv.includes('--chromium') ? [chromium]
  : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]
const {server, base} = await exampleServer()
const lab = base + 'docs/research/layout-lab/connected.html#'
const cloud = 'playroom.wireframe.v1.cloud-nine'
const bay = 'playroom.wireframe.v1.bubble-bay'

async function test(engine) {
  const browser = await engine.launch()
  const context = await browser.newContext({viewport:{width:1280,height:820}})
  const p = await context.newPage()
  const errors = []
  context.on('weberror', e => errors.push(e.error().message))
  context.setDefaultTimeout(9000)
  const take = id => p.locator('#rehearsal' + id)
  const scene = p.frameLocator('#rehearsalFrame')
  const read = key => p.evaluate(k => JSON.parse(localStorage.getItem(k)), key)
  const step = n => take('Steps li').nth(n - 1).waitFor({state:'attached'})
  const matches = (id, hasText) => p.locator('#rehearsal' + id, {hasText}).waitFor()
  async function play(id, status) {
    await take(id).click()
    const state = p.locator('#rehearsalStatus', {hasText: new RegExp(status + '|Choose Start replay')})
    await state.waitFor()
    if ((await state.textContent()).includes('Choose Start replay')) {
      await scene.getByRole('button', {name:'Start replay'}).click()
      await matches('Status', status)
    }
  }
  async function open(restore = false) {
    await p.click('#rehearse')
    if (restore) await matches('State', 'Saved visit')
    else await p.waitForSelector('#rehearsalRotate:enabled')
  }
  async function mail() {
    await scene.locator('[data-pr-directory] [data-pr-go=mail]').press('Enter')
    await step(1)
    await p.keyboard.press('Escape')
    await step(2)
  }
  async function link(route) {
    await p.selectOption('#linkRoute', route)
    await p.uncheck('#linkBoth')
    await p.click('#linkApply')
    await p.click('#roomBox form button')
  }
  try {
    await p.goto(lab + 'cloud-nine')
    await open()
    await take('Phone').click()
    await mail()
    await take('Keep').click()
    await matches('Storage', 'Saved with this draft')
    const saved = await read(cloud)
    assert.equal(saved.project.rehearsal, undefined)
    assert.equal(saved.rehearsal.width, 390)
    assert.deepEqual(saved.rehearsal.steps.map(s => s.type), ['directory','escape'])
    await take('Close').click()
    await p.reload()
    await p.waitForSelector('#rehearse[data-kept]')
    await open(true)
    assert.equal(await take('Size').textContent(), '390 × 830')
    assert.equal(await take('Steps kbd').first().textContent(), 'Enter')
    await play('Replay', 'Replay matched')
    await take('Rotate').click()
    await step(3)
    p.once('dialog', d => d.dismiss())
    await take('Keep').click()
    assert.deepEqual(await read(cloud), saved)
    p.once('dialog', d => d.accept())
    await take('Keep').click()
    assert.equal((await read(cloud)).rehearsal.steps.length, 3)
    await take('Reset').click()
    await take('Close').click()
    await p.reload()
    await open(true)
    await step(3)
    await play('Check', 'Both layouts matched')
    await take('Close').click()

    // Isolate each starter. Store a real visit before changing only the tall sign.
    await p.goto(lab + 'bubble-bay')
    await p.waitForFunction(() => document.title.includes('Bubble Bay'))
    await p.click('#wide')
    await open()
    await scene.locator('#drawing button[data-key=Cave]').press('Enter')
    await step(1)
    await take('Keep').click()
    await take('Close').click()
    const original = await read(bay)
    await p.click('#tall')
    await p.click('#buildSite')
    await p.selectOption('#linkSign', 'Cave')
    const route = await p.inputValue('#linkRoute')
    await link('Reef')
    assert.deepEqual((await read(bay)).rehearsal, original.rehearsal)
    await open(true)
    await play('Check', 'Stopped at step 1')
    await matches('Fix', 'tall')
    await take('Fix').click()
    await p.waitForSelector('#roomBox[open]')
    assert.equal(await p.inputValue('#linkSign'), 'Cave')
    assert.equal(await p.inputValue('#linkRoute'), 'Reef')
    await link(route)
    await open(true)
    await play('Check', 'Both layouts matched')
    const repaired = await read(bay)
    p.once('dialog', d => d.accept())
    await take('Forget').click()
    assert.equal((await read(bay)).rehearsal, undefined)
    assert.deepEqual((await read(bay)).project, repaired.project)
    await take('Close').click()
    assert.equal((await read(cloud)).rehearsal.steps.length, 3)

    // One bad recording should not invalidate the drawing. The second tab
    // saves a fresh visit while this one still has the old draft open.
    await p.evaluate(k => {
      const draft = JSON.parse(localStorage.getItem(k))
      draft.rehearsal.steps = [null]
      localStorage.setItem(k, JSON.stringify(draft))
    }, cloud)
    await p.goto(lab + 'cloud-nine')
    await p.reload()
    await open()
    await matches('Storage', 'could not be read')
    await mail()
    const other = await context.newPage()
    await other.goto(lab + 'cloud-nine')
    await other.click('#rehearse')
    await other.waitForSelector('#rehearsalRotate:enabled')
    await other.frameLocator('#rehearsalFrame').locator('[data-pr-directory] [data-pr-go=mail]').press('Space')
    await other.waitForSelector('#rehearsalKeep:enabled')
    await other.click('#rehearsalKeep')
    await other.locator('#rehearsalStorage', {hasText:'Saved with this draft'}).waitFor()
    const raw = await other.evaluate(k => localStorage.getItem(k), cloud)
    const newer = JSON.parse(raw)
    assert.equal(newer.rehearsal.steps[0].keypress, 'Space')
    await other.close()
    // WebKit can still show the old value in the first tab when the writer finishes.
    // Exercise the stale draft only once this tab sees the exact replacement.
    await p.waitForFunction(([k, value]) => localStorage.getItem(k) === value, [cloud, raw])
    await take('Keep').click()
    await matches('Storage', 'another tab')
    assert.deepEqual(await read(cloud), newer)
    await take('Close').click()

    await p.addInitScript(() => {
      Object.defineProperty(window,'localStorage',{get() {throw new Error('Storage disabled')}})
    })
    await p.setViewportSize({width:320,height:630})
    await p.reload()
    await open()
    await mail()
    await take('Keep').click()
    await matches('Storage', 'Could not save')
    assert.ok(await take('Download').isEnabled())
    assert.ok(await take('').evaluate(d => d.scrollWidth <= d.clientWidth + 1))
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'saved visits, edit and repair, replacement, removal, tab conflicts and blocked storage passed')
  } catch (e) {
    console.error(engine.name(), await take('Status').textContent(), await take('Report').textContent(), errors)
    throw e
  } finally { await browser.close() }
}

try {
  for (const engine of engines) await test(engine)
} finally { server.close() }
