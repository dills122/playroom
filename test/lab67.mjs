// Exercise the visible inspector, including deliberately broken visitor pages.
// Compare exported controls at the same viewport without using Lab's sampler.
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const { base, server } = await exampleServer()
const dir = await mkdtemp(join(tmpdir(), 'playroom-67-'))
const lab = base + 'docs/research/layout-lab/connected.html#cloud-nine'
const boxes = root => root.locator('#drawing .pr-hit').evaluateAll(buttons =>
  buttons.map(b => {
    const rect = b.getBoundingClientRect()
    return [b.dataset.key, b.tabIndex, rect.left, rect.top, rect.width, rect.height]
  }))
async function test(engine) {
  const browser = await engine.launch()
  try {
    const p = await browser.newPage({viewport:{width:1350,height:900}})
    p.setDefaultTimeout(10000)
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    const scene = p.frameLocator('#rehearsalFrame')
    const verdict = text => p.locator('#checkVerdict', {hasText:text}).waitFor()
    const ready = () => p.waitForSelector('#rehearsalRotate:enabled')
    const key = id => p.locator('#' + id).press('Enter')
    const label = id => p.textContent('#check' + id)
    const visit = async () => {
      await p.goto(lab)
      await key('checkInteraction')
      await ready()
      await verdict('Targets aligned')
      assert.ok(parseFloat(await label('Actual')) >= 44)
      assert.ok(Math.abs(parseFloat(await label('Actual')) - parseFloat(await label('Estimate'))) < 1)
      assert.ok(!['None','—',''].includes(await label('Entry')))
    }
    await visit()
    const wide = await boxes(scene)
    assert.ok(wide.length >= 3)
    await key('rehearsalPhone')
    await p.locator('#checkVisit option', {hasText:'tall'}).last().waitFor({state:'attached'})
    const phone = await boxes(scene)
    await key('rehearsalWide')
    await p.waitForFunction(() => document.querySelector('#checkVisit').selectedOptions[0]?.text.startsWith('wide'))
    await key('checkPoint')
    await scene.locator('#drawing [data-check-sign]').waitFor()
    await key('checkPoint')
    await scene.locator('#drawing [data-check-sign]').waitFor({state:'detached'})
    await scene.locator('#drawing [data-key=mail]').press('Enter')
    await verdict('Drawing out of view')
    await scene.locator('dialog[open] [data-pr-close]').press('Escape')
    await verdict('Targets aligned')
    await key('rehearsalPhone')
    await p.waitForFunction(() => document.querySelector('#checkVisit').selectedOptions[0]?.text.includes('3.'))
    await ready()
    await key('rehearsalKeep')
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('playroom.wireframe.v1.cloud-nine')))
    assert.equal(saved.rehearsal.steps.length, 3)
    assert.doesNotMatch(JSON.stringify(saved.rehearsal), /"interaction"|"settled"|"early"/)
    assert.equal(await p.locator('#checkVisit option').count(), 4)
    await p.selectOption('#checkVisit', {index:2})
    assert.ok(await p.isDisabled('#checkPoint'))
    await key('checkReplay')
    const status = p.locator('#rehearsalStatus', {hasText:/At step 2|Choose Start replay/})
    await status.waitFor()
    if ((await status.textContent()).includes('Choose Start replay')) {
      await scene.locator('#startVisit').click()
      await p.locator('#rehearsalStatus', {hasText:'At step 2'}).waitFor()
    }
    await verdict('Targets aligned')
    assert.equal(await p.locator('#rehearsalSteps li').count(), 3)
    await key('checkPoint')
    await scene.locator('#drawing [data-check-sign]').waitFor()
    await key('rehearsalClose')
    await key('save')
    const [file] = await Promise.all([p.waitForEvent('download'), p.click('#html')])
    const path = join(dir, engine.name() + '.html')
    await file.saveAs(path)
    assert.doesNotMatch(await readFile(path, 'utf8'), /sampleInteraction|data-check-sign|readLayout|rehearsalPlayer/)
    for (const [width,height,expected] of [[1080,680,wide], [390,830,phone]]) {
      const visitor = await browser.newPage({viewport:{width,height}})
      await visitor.goto(pathToFileURL(path).href)
      await visitor.locator('#drawing .pr-hit').first().waitFor()
      await visitor.evaluate(() => document.fonts.ready)
      const actual = await boxes(visitor)
      assert.equal(actual.length, expected.length)
      actual.forEach((row,i) => {
        assert.deepEqual(row.slice(0,2), expected[i].slice(0,2))
        for (let j=2; j<6; j++)
          assert.ok(Math.abs(row[j]-expected[i][j]) <= 1, width + 'px ' + row + ' versus ' + expected[i])
      })
      await visitor.close()
    }
    await p.evaluate(() => localStorage.clear())
    await p.setViewportSize({width:390, height:844})
    await p.reload()
    await visit()
    // Trigger a new measurement without asking the engine to redraw the board.
    async function perturb(kind, result) {
      const distance = await scene.locator('#drawing').evaluate((board, kind) => {
        const signs = [...board.querySelectorAll('.pr-hit')]
        for (const sign of signs) sign.tabIndex = kind === 'tab' ? -1 : 0
        const sign = signs[0]
        const before = sign.getBoundingClientRect()
        sign.style.translate = kind === 'offset' ? '20px 0' : ''
        sign.style.transform = kind === 'small' ? 'scale(.25)' : ''
        document.querySelector('input[type=range]').dispatchEvent(new Event('change',{bubbles:true}))
        if (kind === 'offset') requestAnimationFrame(() => { sign.style.translate = '' })
        const after = sign.getBoundingClientRect()
        return Math.hypot(after.x - before.x, after.y - before.y)
      }, kind)
      await p.locator('#checkAdvice', {hasText:result}).waitFor()
      await verdict('Needs attention')
      return distance
    }
    await perturb('tab', 'Tab skips')
    const moved = await perturb('offset', 'started off center')
    const [early, settled] = (await label('Drift')).split(' → ').map(parseFloat)
    assert.ok(moved > 10 && Math.abs(early - moved) < .2 && settled < .2)
    await perturb('small', 'measures')
    assert.ok(parseFloat(await label('Actual')) < 44)
    assert.ok(await p.locator('#rehearsal').evaluate(el => el.scrollWidth <= el.clientWidth+1))
    await key('checkEdit')
    await p.waitForSelector('#rehearsal', {state:'hidden'})
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'Lab 6.7 · replay to step, phone, export parity and three deliberate faults passed')
  } finally { await browser.close() }
}
try {
  for (const engine of [chromium, firefox, webkit]) await test(engine)
} finally {
  server.close()
  await rm(dir, {recursive:true, force:true})
}
