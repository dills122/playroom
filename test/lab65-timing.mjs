// Capture separate states for inputs that land within a single animation frame.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const engines = process.argv.includes('--chromium') ? [chromium]
  : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]
const {server, base} = await exampleServer()

async function test(engine) {
  const browser = await engine.launch()
  const page = await browser.newPage({viewport:{width:1280, height:860}})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(8000)
  const frame = page.frameLocator('#rehearsalFrame')
  const press = id => page.locator('#rehearsal' + id).press('Enter')
  const step = n => page.locator('#rehearsalSteps li').nth(n - 1).waitFor({state:'attached'})
  async function open() {
    await page.locator('#rehearse').press('Enter')
    await page.waitForSelector('#rehearsalRotate:enabled')
  }
  async function check() {
    await press('Check')
    await page.locator('#rehearsalState', {hasText:'Finished'}).waitFor({timeout:15000})
    return page.textContent('#rehearsalReport')
  }
  try {
    await page.goto(base + 'docs/research/layout-lab/connected.html#cloud-nine')
    await page.mouse.move(10, 10)
    // Observe the public iframe boundary without accessing sandbox internals.
    await page.evaluate(() => {
      window.results = []
      const preview = document.querySelector('#rehearsalFrame')
      addEventListener('message', event => {
        if (event.source === preview.contentWindow && event.data?.type === 'result')
          window.results.push(event.data)
      })
    })
    await open()
    const mail = frame.locator('[data-pr-directory] [data-pr-go=mail]')
    await mail.focus()
    for (const key of ['Enter', 'Space', 'Enter']) {
      await page.keyboard.press(key)
      await page.keyboard.press('Escape')
    }
    await step(6)
    const bursts = await page.evaluate(() => window.results)
    assert.equal(bursts.length, 6)
    assert.deepEqual(bursts.map(entry => entry.after.dialog), ['mail','','mail','','mail',''])
    assert.deepEqual(bursts.map(entry => entry.step.keypress || entry.step.type),
      ['Enter','escape','Space','escape','Enter','escape'])
    assert.ok(bursts.every(entry => entry.step.method === 'keyboard' && !entry.problem))
    assert.ok(bursts.every(entry => entry.after.earned === 'mail' && entry.after.count === 1))
    await frame.locator('input[type=range]').press('End')
    await step(7)
    await frame.locator('#drawing [data-key=studio].pr-hit').click()
    await step(8)
    const [dial, sign] = await page.evaluate(() => window.results.slice(-2))
    assert.equal(dial.step.keypress, 'End')
    assert.equal(sign.step.method, 'pointer')
    assert.match(await page.locator('#rehearsalSteps li').last().textContent(), /Pointer/)
    assert.equal(sign.step.destination, 'studio')
    assert.match(await check(), /1080 × 680 passed.*390 × 830 passed/)

    // Simulate a regression during playback only. The dial still has a readable
    // focus label, but it is not the directory button that opened Fan Mail.
    await page.addInitScript(() => {
      if (window !== top) document.addEventListener('close', event => {
        if (event.target.id === 'mail') document.querySelector('input[type=range]')?.focus()
      }, true)
    })
    assert.match(await check(), /focus/i)
    assert.match(await page.textContent('#rehearsalStatus'), /step 2/i)
    await press('Close')

    // Cave has the same title, dialog and discovery count in both layouts.
    // Changing just the earned ID should still stop a comparison.
    const sample = JSON.parse(readFileSync('starters/bubble-bay/bubble-bay.json'))
    sample.tall.layers.find(layer => layer.key === 'Cave').discovery = 'alternate-cave'
    sample.tall.layers.find(layer => layer.key === 'Reef').hidden = true
    await page.setInputFiles('#import', {
      name:'identity.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(sample)),
    })
    await page.waitForFunction(() => document.title.includes('Bubble Bay'))
    await open()
    await frame.locator('#drawing button[data-key=Cave]').press('Enter')
    await step(1)
    // The drawing and directory both open Cave. A return to the drawing after
    // clicking the directory item is a real focus error, even for the same ID.
    const close = frame.locator('dialog[open] [data-pr-close]')
    await close.click()
    await step(2)
    const cave = frame.locator('[data-pr-directory] [data-pr-go=Cave]')
    await cave.click()
    await close.click()
    await step(4)
    assert.equal(await page.textContent('#rehearsalReport'), '')
    assert.equal(await cave.evaluate(button => document.activeElement === button), true)

    // This opener disappears when the phone drawing replaces the wide one.
    // Worlds should return focus to the selected sign instead.
    await frame.locator('#drawing button[data-key=Reef]').press('Enter')
    await step(5)
    await press('Phone')
    await step(6)
    await close.click()
    await step(7)
    assert.equal(await page.textContent('#rehearsalReport'), '')
    await frame.locator('#drawing button[aria-pressed=true]:focus').waitFor()
    assert.match(await check(), /discovery/i)
    assert.match(await page.textContent('#rehearsalStatus'), /step 1.*390 × 830/i)
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'rapid activation, input method, focus and discovery identity passed')
  } catch (error) {
    console.error(engine.name(), errors, await page.textContent('#rehearsalStatus'),
      await page.textContent('#rehearsalReport'), await page.textContent('#rehearsalSteps'))
    throw error
  } finally { await browser.close() }
}
try {
  for (const engine of engines) await test(engine)
} finally { server.close() }
