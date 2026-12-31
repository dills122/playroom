// Exercise the real exported scene, including browser focus, layout and CSS animation.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const engines = process.argv.includes('--chromium') ? [chromium]
  : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]
const {server, base} = await exampleServer()

async function test(engine) {
  const browser = await engine.launch()
  const p = await browser.newPage({viewport:{width:1280,height:860}, reducedMotion:'no-preference'})
  const text = id => p.locator('#rehearsal' + id).textContent()
  const click = id => p.click('#rehearsal' + id)
  const ready = () => p.locator('#rehearsalRotate:enabled').waitFor()
  const step = n => p.locator('#rehearsalSteps li').nth(n - 1).waitFor({state:'attached'})
  const scene = p.frameLocator('#rehearsalFrame')
  const sign = key => scene.locator('#drawing button[data-key="' + key + '"]')
  const opened = scene.locator('dialog[open]')
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  p.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
  p.setDefaultTimeout(8000)
  try {
    await p.goto(base + 'docs/research/layout-lab/connected.html#cloud-nine')
    // Initialize the headless pointer before mixing keyboard and mouse input.
    await p.mouse.move(10, 10)
    await p.locator('#rehearse').press('Enter')
    await ready()
    assert.equal(await text('Name'), 'Cloud Nine')
    assert.equal(await text('Size'), '1080 × 680')
    assert.equal(await p.isDisabled('#rehearsalDownload'), true)
    assert.equal(await p.getAttribute('#rehearsalFrame', 'sandbox'), 'allow-scripts')
    await click('Slow')
    await scene.locator('#map [data-pr-go=mail]').press('Enter')
    await step(1)
    await p.waitForSelector('#rehearsalScrub:enabled')
    await p.locator('#rehearsalScrub').press('Home')
    await p.locator('#rehearsalScrub').press('ArrowRight')
    await p.locator('#rehearsalMotion', {hasText:'Play motion'}).waitFor()
    const animation = await opened.evaluate(el => {
      const a = el.getAnimations()[0]
      return {rate:a.playbackRate, progress:a.currentTime / a.effect.getComputedTiming().endTime}
    })
    assert.equal(animation.rate,.25)
    assert.ok(animation.progress < .05)
    await click('Motion')
    await click('Slow')
    await opened.locator('[data-pr-close]').press('Escape')
    await step(2)
    assert.equal(await text('Focus'), 'Fan Mail')
    await click('Inspect')
    await scene.locator('html.inspect').waitFor()
    await click('Phone')
    await step(3)
    await click('Rotate')
    await step(4)
    assert.equal(await text('Size'), '830 × 390')
    await click('Replay')
    await click('Replay')
    assert.equal(await text('State'), 'Paused')
    await click('Replay')
    await p.locator('#rehearsalStatus', {hasText:'Replay matched'}).waitFor()
    assert.equal(await text('Size'), '830 × 390')
    await click('Reset')
    await ready()
    await click('Wide')
    await ready()
    await sign('studio').click()
    await step(1)
    await scene.locator('#studio [data-pr-go=mail]').press('Enter')
    await step(2)
    await opened.locator('[data-pr-close]').click()
    await step(3)
    await scene.locator('#studio [data-pr-go=home]').click()
    await step(4)
    await scene.locator('input[type=range]').press('End')
    await step(5)
    await sign('sky').press('Enter')
    await step(6)
    assert.equal(await text('Found'), '3')
    assert.match(await text('Steps'), /Back to drawing/)
    await click('Check')
    await p.locator('#rehearsalStatus', {hasText:'Both layouts matched'}).waitFor()
    assert.equal(await text('Report'), '1080 × 680 passed · 390 × 830 passed')
    assert.equal(await text('Overflow'), '0 px')
    await click('Close')
    await p.locator('#rehearse:focus').waitFor()
    assert.equal(await p.inputValue('#dial'), '38')
    assert.equal(await p.getAttribute('#wide', 'aria-pressed'), 'true')
    await p.locator('#rehearsalFrame:not([srcdoc])').waitFor({state:'attached'})

    // A route that exists on Wide alone must not silently pass on Phone.
    const sample = JSON.parse(readFileSync('starters/bubble-bay/bubble-bay.json'))
    sample.tall.layers.find(l => l.key === 'Cave').hidden = true
    await p.setInputFiles('#import', {
      name:'one-sided.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(sample))
    })
    await p.locator('#checkCount', {hasText:'Check'}).waitFor()
    await p.emulateMedia({reducedMotion:'reduce'})
    await p.setViewportSize({width:320,height:675})
    await p.click('#rehearse')
    await ready()
    assert.equal(await text('Size'), '390 × 830')
    assert.ok(await p.locator('#rehearsal').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    await click('Wide')
    await ready()
    await sign('Cave').press('Enter')
    await step(1)
    assert.equal(await p.isDisabled('#rehearsalScrub'), true)
    assert.match(await text('Hint'), /Reduced motion/)
    await click('Check')
    await p.waitForSelector('#rehearsalReport.failure')
    assert.match(await text('Report'), /Can’t reach/)
    assert.match(await text('Status'), /step 1 · 390 × 830/)
    await click('Close')
    assert.deepEqual(errors, [])
    console.log(engine.name() + ' · Layout Lab 6.5 recording, replay, motion and cross-layout diagnostics passed')
  } catch (error) {
    console.error(engine.name(), errors, await text('Status'), await text('Report'), await text('Steps'))
    throw error
  } finally {
    await browser.close()
  }
}
try {
  for (const engine of engines) await test(engine)
} finally {
  server.close()
}
