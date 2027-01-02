// Sample the actual CSS and WAAPI animations. Use animation-local time rather
// than sleeping for a frame or assuming a particular display refresh rate.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const consumer = process.env.PLAYROOM_CONSUMER
const { server, base } = await exampleServer(consumer &&
  pathToFileURL(resolve(consumer, 'node_modules/playroom-theme') + '/'))
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage({viewport:{width:1100,height:760},reducedMotion:'no-preference'})
      const errors = []
      page.on('pageerror', err => errors.push(err.message))
      page.setDefaultTimeout(7000)
      await page.goto(base + 'after-school/sector-v/')
      await page.waitForSelector('html.online')
      await page.evaluate(() => document.fonts.ready)
      const sweep = await page.evaluate(async () => {
        const leaves = [...document.querySelectorAll('.flap')]
        const view = name => document.querySelector('[data-view=' + name + ']').click()
        const transforms = () => leaves.map(node => {
          const {a,d,e,f} = new DOMMatrix(getComputedStyle(node).transform.replace('none',''))
          return [a,d,e,f]
        }).flat()
        const active = () => leaves.flatMap(el => el.getAnimations()).filter(a => a.transitionProperty === 'transform')
        const start = transforms()
        const delta = (a,b) => Math.max(...a.map((v,i) => Math.abs(v - b[i])))
        const result = []
        for (const ms of [20, 90, 240, 510, 810]) {
          view('inside')
          const anims = active()
          for (const a of anims) {
            a.pause()
            a.currentTime = Math.min(ms, a.effect.getComputedTiming().endTime - .01)
          }
          // Let a refresh tick commit the seek before measuring the
          // pose a user would see, especially with Firefox's pending pause.
          await new Promise(requestAnimationFrame)
          await new Promise(requestAnimationFrame)
          const before = transforms()
          view('outside')
          const reversed = transforms()
          const back = active()
          for (const a of back) a.finish()
          await new Promise(requestAnimationFrame)
          result.push({ ms, count:anims.length, jump:delta(before,reversed), end:delta(start,transforms()) })
        }
        return result
      })
      for (const row of sweep) {
        assert.equal(row.count,8)
        assert.ok(row.jump < 1, 'Reversal must use the current transform ' + JSON.stringify(row))
        assert.ok(row.end < .01, 'A cancelled sweep must close flush ' + JSON.stringify(row))
      }

      const keys = await page.locator('.rooms [data-room]').evaluateAll(nodes => nodes.map(n => n.dataset.room))
      assert.equal(keys.length,6)
      for (const [index,key] of keys.entries()) {
        await page.setViewportSize(index % 2 ? {width:390,height:844} : {width:1100,height:760})
        await page.locator('.rooms [data-room=' + key + ']').click()
        const data = await page.evaluate(() => {
          const camera = document.querySelector('.camera')
          const panels = [...document.querySelectorAll('.transit>div')]
          document.querySelector('.enter-pin').click()
          const tunnel = document.querySelector('.passage')
          const doors = document.querySelector('.transit')
          const effects = [camera,tunnel,doors].map(el => el.getAnimations().find(a => a.effect.target === el))
          for (const effect of effects) effect.pause()
          const [land, dark, end] = effects.map(a => a.effect.getComputedTiming().endTime)
          const light = effects[2].effect.getTiming().delay
          const samples = []
          for (let step = 0; step <= 30; step++) {
            for (const effect of effects) effect.currentTime = Math.min(step * end / 30, effect.effect.getComputedTiming().endTime - .01)
            const {a:scale} = new DOMMatrix(getComputedStyle(camera).transform)
            const gap = panels[1].getBoundingClientRect().top - panels[0].getBoundingClientRect().bottom
            samples.push([scale, +getComputedStyle(tunnel).opacity, +getComputedStyle(doors).opacity, gap])
          }
          return { samples, land, dark, light,
            label:document.querySelector('dialog[open] button')?.textContent }
        })
        assert.equal(data.label, 'Cancel trip')
        const {samples} = data
        assert.ok(data.dark < data.land && data.light >= data.land && data.light - data.dark >= 40,
          key + ' must enter shadow before the miniature room fills the screen')
        assert.equal(samples[0][1], 0, key + ' starts on the tree')
        assert.ok(samples.some(([,shade,gate]) => shade > .999 && gate === 0), key + ' reaches darkness')
        assert.ok(samples.at(-1)[2] > .999, key + ' lights the closed doors before navigation')
        assert.ok(samples.every(([,shade,gate,gap]) => gate === 0 || (shade > .999 && gap <= 0)),
          key + ' has no closing wipe over the tree')
        assert.ok(samples.at(-1)[0] > 1.1, key + ' zoom runs')
        for (let i = 1; i < samples.length; i++) {
          const zoom = samples[i][0] - samples[i-1][0]
          assert.ok(zoom >= -.001 && zoom < .4, key + ' camera jumps at sample ' + i)
          assert.ok(samples[i][1] >= samples[i-1][1] && samples[i][2] >= samples[i-1][2],
            key + ' flashed the drawing or the doors')
        }
        await page.keyboard.press('Escape')
        assert.deepEqual(await page.evaluate(() => [
          document.querySelectorAll('dialog[open], .diving, .sealed').length,
          ['.camera','.passage','.transit'].flatMap(s => document.querySelector(s).getAnimations()).length,
          document.activeElement.matches('.enter-pin'),
        ]), [0,0,true], key + ' restores keyboard focus and removes camera motion')
      }
      // Also let every trip finish on its own clock with real history,
      // cancel controls and rendering. Odd heights exercise subpixel seams.
      await page.addInitScript(observeArrival)
      for (const [i,key] of keys.entries()) {
        await page.setViewportSize(i % 2 ? {width:393,height:851} : {width:1129,height:737})
        await page.locator('.rooms [data-room=' + key + ']').click()
        // The same link survives Back and changes destination with the room.
        // Visibility alone can match the previous destination during a resize.
        const pin = page.locator('.enter-pin[data-trip="' + key + '"][href]')
        await pin.waitFor()
        const destination = await pin.evaluate(link => new URL(link.href).pathname)
        assert.ok(destination.endsWith('/' + key + '.html'), key + ' has the wrong entry link')
        try {
          await Promise.all([
            page.waitForURL(url => url.pathname === destination, { waitUntil: 'commit' }),
            i % 2 ? pin.press('Enter') : pin.click(),
          ])
          await page.waitForLoadState('load')
        } catch (cause) {
          const state = await page.evaluate(() => ({
            url: location.href, phase: document.documentElement.className,
            pin: document.querySelector('.enter-pin')?.href, focus: document.activeElement?.className,
          })).catch(() => ({ url: page.url() }))
          throw new Error(engine.name() + ' trip to ' + destination + ' ' + JSON.stringify({ state, errors }), { cause })
        }
        await page.waitForFunction(() => window.gateTrace?.done)
        const trace = await page.evaluate(() => window.gateTrace)
        assert.ok(trace.closed, key + ' opened before the destination was ready')
        assert.ok(trace.revealed, key + ' skipped its reveal')
        assert.deepEqual(trace.issues, [], key + ' ' + JSON.stringify(trace))
        assert.equal(await page.locator('dialog[open], html.arriving, html.revealing').count(), 0)
        await page.goBack()
        await page.waitForFunction(() => document.activeElement.matches('.enter-pin'))
        assert.equal(new URL(page.url()).searchParams.get('room'),key)
        assert.equal(await page.locator('dialog[open], html.diving, html.sealed').count(),0)
      }
      assert.deepEqual(errors,[])
      console.log(engine.name(), 'five stagger reversals, six dark approaches, closed-door handoff, six live entries and returns passed')
    } finally { await browser.close() }
  }
} finally { server.close() }

// Run on each destination before the room's deferred scripts finish. Only
// check ordering, never a minimum frame rate or a target frame count.
function observeArrival() {
  addEventListener('DOMContentLoaded', () => {
    const root = document.documentElement
    if (document.body.dataset.page === 'tree') return
    const panels = [...document.querySelectorAll('.transit > div')]
    const gate = panels[0].closest('dialog')
    const trace = window.gateTrace = { issues: [], closed: false, revealed: false, done: false }
    let gap = -Infinity
    function sample() {
      if (!gate.open) {
        trace.done = true
        return
      }
      const [top,bottom] = panels.map(el => el.getBoundingClientRect())
      const next = bottom.top - top.bottom
      const revealing = root.classList.contains('revealing')
      if (!revealing) {
        trace.closed = true
        if ([gate.querySelector('.passage'),gate.querySelector('.transit')].some(el => +getComputedStyle(el).opacity < 1))
          trace.issues.push('transparent gate during load')
        if (trace.revealed || next > 0 || top.top > 0 || bottom.bottom < innerHeight)
          trace.issues.push('uncovered during load')
      } else {
        trace.revealed = true
        if (next < gap - 1) trace.issues.push('reversed during reveal')
      }
      if (!document.activeElement.matches('[data-pr-travel-controls] button'))
        trace.issues.push('lost focus during arrival')
      gap = next
      requestAnimationFrame(sample)
    }
    sample()
  }, { once: true })
}
