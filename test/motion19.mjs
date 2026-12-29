import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const engines = [chromium, firefox, webkit]
const requested = process.argv[2]?.replace(/^--/, '')
if (requested && !engines.some(e => e.name() === requested)) throw Error('Unknown engine: ' + requested)

async function check(browser, base) {
  const page = await browser.newPage({ reducedMotion: 'no-preference' })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  try {
    await page.setContent(`<!doctype html><style>
      .leaf { transition: transform 200ms linear }
      .leaf + .leaf { transition-duration: 300ms }
      .raised .leaf { transform: translateX(100px) }
      .bubble { animation: drift 1s infinite }
      @keyframes drift { to { transform: translateX(10px) } }
    </style><main>
      <div id="a"><p class="leaf"></p><p class="leaf"></p></div>
      <div id="b"><p class="leaf"></p></div>
      <div id="c"><p class="leaf"></p></div>
      <span class="bubble"></span>
    </main>`)
    await page.addScriptTag({ path: theme ? fileURLToPath(new URL('dist/motion.js', theme)) : 'dist/motion.js' })
    const first = await page.evaluate(async () => {
      const root = document.querySelector('main')
      const stops = window.stops = []
      const skips = window.skips = []
      const m = window.controller = Playroom.coordinateMotion(root, {
        groups: 'div', parts: '.leaf', activeClass: 'raised', stagger: 120,
        onStop({group, active}) {
          stops.push([group.id, active, group.getAnimations({subtree:true}).length])
        },
        onSkip({group, reason}) { skips.push([group.id, reason]) },
      })
      const opening = m.update(true)
      const same = opening === m.update(true)
      const duration = m.duration
      m.seek(410)
      m.seek(80)
      const time = m.currentTime
      const x = () => new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.leaf')).transform).e
      const left = x()
      const closing = m.update(false)
      const delta = Math.abs(x() - left)
      const state = await Promise.all([opening, closing])
      return { duration, time, delta, same, state, stops, skips, ambient:root.getAnimations({subtree:true}).length }
    })
    assert.equal(first.same, true)
    assert.ok(Math.abs(first.duration - 440) < .1, 'Use authored timings plus two offsets')
    assert.equal(first.time, 80)
    assert.ok(first.delta < .1, 'Reversal must begin at the visible pose')
    assert.deepEqual(first.state, ['cancelled', 'finished'])
    assert.deepEqual(first.stops, [['a',false,0]], 'Wait for both moving leaves, then latch once')
    assert.deepEqual(first.skips.sort(), [['b','stationary'], ['c','stationary']])
    assert.equal(first.ambient, 1)

    const rest = await page.evaluate(async () => {
      const m = window.controller
      const first = m.update(true)
      m.seek(m.duration)
      m.play()
      const scrub = await first
      const instant = await m.update(false, {instant:true})
      const skipped = await m.update(false)
      const second = m.update(group => group.id === 'a')
      m.finish()
      const third = m.update(true)
      m.cancel()
      const fourth = m.update(false)
      document.querySelector('.leaf').getAnimations()[0].cancel()
      const canceled = await fourth
      const last = m.update(true)
      m.destroy()
      return [scrub, instant, skipped, await second, await third, canceled, await last, await m.update(false), stops.length]
    })
    assert.deepEqual(rest, ['finished','skipped','skipped','skipped','cancelled','cancelled','cancelled','cancelled',1])

    const adopted = await page.evaluate(async () => {
      const root = document.querySelector('main')
      const m = Playroom.coordinateMotion(root, { groups:'div', parts:'.leaf', activeClass:'raised' })
      const from = m.update(false)
      m.seek(48)
      const to = m.update(group => group.id === 'b')
      const state = await Promise.race([
        Promise.all([from, to]),
        new Promise(resolve => setTimeout(() => resolve('timeout'), 2500)),
      ])
      m.destroy()
      return state
    })
    assert.deepEqual(adopted, ['cancelled', 'finished'], 'Unchanged paused leaves resume under the new request')

    const cleanup = await page.evaluate(async () => {
      const root = document.querySelector('main')
      const life = new AbortController()
      const m = Playroom.coordinateMotion(root, {
        groups:'div', parts:'.leaf', activeClass:'raised', signal:life.signal,
        onStop:() => window.stops.push('unexpected'),
      })
      const sweep = m.update(true)
      m.pause()
      life.abort()
      return [await sweep, await m.update(false), root.getAnimations({subtree:true}).length]
    })
    assert.deepEqual(cleanup, ['cancelled','cancelled',1], 'Abort detaches the controller and preserves ambient CSS')

    await page.evaluate(() => {
      const m = window.controller = Playroom.coordinateMotion(document.querySelector('main'), {
        groups:'div', parts:'.leaf', activeClass:'raised', onStop:() => window.stops.push('unexpected'),
      })
      window.pending = m.update(false)
      m.pause()
    })
    await page.emulateMedia({ reducedMotion:'reduce' })
    assert.equal(await page.evaluate(() => window.pending), 'skipped')
    assert.deepEqual(await page.evaluate(async () => {
      const result = await window.controller.update(true)
      const count = document.querySelectorAll('.raised').length
      window.controller.destroy()
      return [result, count, window.stops.length]
    }), ['skipped',3,1])

    // Real SVG groups, including split leaves and unrelated CSS animations.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto(new URL('after-school/sector-v/', base).href)
    await page.waitForSelector('html.online')
    const tree = await page.evaluate(async () => {
      const latches = []
      Transit.latch = active => latches.push(active)
      document.querySelector('[data-view=inside]').click()
      const duration = hatches.duration
      hatches.seek(72)
      document.querySelector('[data-view=outside]').click()
      await hatches.update(false)
      const early = latches.splice(0)
      document.querySelector('[data-view=inside]').click()
      await hatches.update(true)
      return { duration, early, latches }
    })
    assert.ok(Math.abs(tree.duration - 835) < .1)
    assert.deepEqual(tree.early,[false], 'No ghost latches on delayed doors')
    assert.deepEqual(tree.latches,Array(6).fill(true), 'A whole sweep has six stops for eight leaves')
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
}

const theme = process.env.PLAYROOM_CONSUMER
  ? new URL('node_modules/playroom-theme/', pathToFileURL(resolve(process.env.PLAYROOM_CONSUMER) + '/'))
  : undefined
const { server, base } = await exampleServer(theme)
try {
  for (const engine of engines) {
    if (requested && requested !== engine.name()) continue
    const browser = await engine.launch()
    try {
      await check(browser, base)
      console.log(engine.name() + ' · reversible motion, cue ownership, interruption and the treehouse passed')
    } finally {
      await browser.close()
    }
  }
} finally {
  server.close()
}
