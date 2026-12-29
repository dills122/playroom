// Exercise the public browser entry point locally or from an installed package.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const theme = process.env.PLAYROOM_CONSUMER &&
  pathToFileURL(resolve(process.env.PLAYROOM_CONSUMER, 'node_modules/playroom-theme') + '/')
const engines = [chromium, firefox, webkit]
const requested = process.argv.slice(2)
for (const name of requested) assert.ok(engines.some(e => e.name() === name), name)
const { server, base } = await exampleServer(theme)

// Isolate controller behavior from any particular site's art and layout.
async function exercise(browser) {
  const p = await browser.newPage({ reducedMotion: 'no-preference' })
  p.setDefaultTimeout(5000)
  const errors = []
  p.on('pageerror', error => errors.push(error.message))
  const url = base + 'travel-test.html'
  try {
    await p.route('**/travel-test.html*', route => route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html lang="en" data-playroom="shelf"><head>
        <title>Travel</title><link rel="stylesheet" href="dist/playroom.css">
        <script src="dist/progress.js"></script>
        <script src="dist/travel.js"></script>
        <script>
          window.log = []
          if (location.search === '?next') Playroom.travel(document, {
            onState(state) { log.push(state) },
            arrive({ link }) { log.push(link === null ? 'new page' : 'same page') }
          })
        </script></head><body>
        <main><a id="open" href="?next" data-trip><b>Continue</b></a>
        <button id="background">Behind the cover</button></main></body></html>`,
    }))
    await p.goto(url)
    const open = p.locator('#open')
    const dialog = p.locator('dialog[data-pr-travel][open]')
    const state = s => p.waitForFunction(s => controller.state === s, s)
    const active = s => p.evaluate(s => document.activeElement.matches(s), s)
    await p.evaluate(() => {
      window.preference = matchMedia('(prefers-reduced-motion: reduce)')
      window.options = {
        leave: () => log.push('close'),
        navigate({ signal }) {
          window.tripSignal = signal
          return new Promise(resolve => { window.complete = resolve })
        },
        arrive: () => log.push('reveal'),
        onState: state => log.push(state),
        reset: () => log.push('reset'),
      }
      window.controller = Playroom.travel(document.querySelector('main'), options)
    })

    // A stalled host router keeps focus out of underlying controls.
    await open.press('Enter')
    await state('waiting')
    assert.ok(await active('dialog button'))
    for (const key of ['Tab', 'Shift+Tab']) {
      await p.keyboard.press(key)
      assert.ok(!await active('main *'), 'Underlying page remains inert')
    }
    await p.keyboard.press('Escape')
    await state('idle')
    assert.ok(await active('#open'))
    assert.equal(await p.evaluate(() => tripSignal.aborted), true)
    await p.evaluate(() => complete())
    assert.deepEqual(await p.evaluate(() => log.splice(0)), ['leaving', 'close', 'waiting', 'reset', 'idle'])

    await open.click()
    await state('waiting')
    await dialog.getByRole('button').click()
    assert.ok(await active('#open'))
    await p.evaluate(() => log.splice(0))
    await open.click()
    await state('waiting')
    await p.evaluate(() => complete())
    await state('idle')
    assert.deepEqual(await p.evaluate(() => log.splice(0)),
      ['leaving', 'close', 'waiting', 'arriving', 'reveal', 'reset', 'idle'])

    // Only the deliberate, unmodified travel link belongs to the controller.
    assert.deepEqual(await p.evaluate(() => {
      const main = document.querySelector('main')
      const attempts = []
      for (const [attributes, opts] of [
        [{ href: '#here' }], [{ href: 'https://example.org/room' }], [{ target: '_blank' }],
        [{ download: '' }], [{ rel: 'external' }], [{ referrerpolicy: 'origin' }],
        [{}, { ctrlKey: true }], [{}, { metaKey: true }], [{}, { shiftKey: true }],
        [{}, { altKey: true }], [{}, { button: 1 }],
      ]) {
        const a = document.querySelector('#open').cloneNode(true)
        a.removeAttribute('id')
        for (const [key, value] of Object.entries(attributes)) a.setAttribute(key, value)
        main.append(a)
        window.addEventListener('click', event => {
          if (event.defaultPrevented) attempts.push(a.outerHTML)
          event.preventDefault()
        }, { once: true })
        a.firstChild.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...opts }))
        a.remove()
      }
      return attempts
    }), [])

    await p.emulateMedia({ reducedMotion: 'reduce' })
    await p.waitForFunction(() => preference.matches)
    await open.press('Enter')
    await state('waiting')
    await p.evaluate(() => complete())
    await state('idle')
    assert.deepEqual(await p.evaluate(() => log.splice(0)), ['leaving', 'waiting', 'arriving', 'reset', 'idle'])
    await p.emulateMedia({ reducedMotion: 'no-preference' })
    await p.waitForFunction(() => !preference.matches)

    // Turning off movement skips the effect without canceling the trip.
    await p.evaluate(() => {
      controller.destroy()
      window.controller = Playroom.travel(document, {
        ...options,
        leave({ signal }) {
          signal.addEventListener('abort', () => log.push('visual stopped'), { once: true })
          return new Promise(() => {})
        },
      })
    })
    await open.click()
    await state('leaving')
    await p.emulateMedia({ reducedMotion: 'reduce' })
    await state('waiting')
    await p.evaluate(() => complete())
    await state('idle')
    assert.deepEqual(await p.evaluate(() => log.splice(0)),
      ['leaving', 'visual stopped', 'waiting', 'arriving', 'reset', 'idle'])
    await p.emulateMedia({ reducedMotion: 'no-preference' })
    await p.waitForFunction(() => !preference.matches)

    // Cancellation during a save invalidates a late result. An explicit false
    // or failed save leaves the draft on this page, regardless of motion.
    await p.evaluate(() => {
      controller.destroy()
      window.controller = Playroom.travel(document, {
        ...options, save: () => new Promise(resolve => { window.saved = resolve }),
      })
    })
    await open.click()
    await state('leaving')
    await p.evaluate(() => { controller.cancel(); saved(true) })
    await open.click()
    await p.evaluate(() => saved(false))
    await state('idle')
    assert.deepEqual(await p.evaluate(() => log.splice(0)), ['leaving', 'reset', 'idle', 'leaving', 'reset', 'idle'])

    // The real same-click batch must be honored, even if the trip itself is short.
    const locked = await p.evaluate(async () => {
      controller.destroy()
      window.controller = Playroom.travel(document, { navigate: () => log.push('host') })
      if (!navigator.locks) return false
      const slot = Playroom.saveSlot('travel-test', { step: 0, other: 0 })
      await new Promise(started => {
        navigator.locks.request('playroom:travel-test', () => new Promise(resolve => {
          window.release = resolve
          started()
        }))
      })
      document.querySelector('#open').addEventListener('click', () => {
        slot.data.step = 1
        slot.saveAsync().then(() => log.push('written'))
      }, { once: true })
      return true
    })
    if (locked) {
      await open.click()
      await p.waitForTimeout(160)
      assert.equal(await p.evaluate(() => controller.state), 'leaving')
      await p.evaluate(() => {
        localStorage.setItem('travel-test', JSON.stringify({ step: 0, other: 1 }))
        release()
      })
      await state('idle')
      assert.deepEqual(await p.evaluate(() => log.splice(0)), ['written', 'host'])
    }

    // A failure or a never-settling callback must never strand the visitor.
    await p.evaluate(() => {
      controller.destroy()
      window.controller = Playroom.travel(document, {
        navigate: () => Promise.reject(new Error('offline')), onError: e => log.push(e.message),
      })
    })
    await open.click()
    await state('idle')
    assert.deepEqual(await p.evaluate(() => log.splice(0)), ['offline'])
    await p.evaluate(() => {
      controller.destroy()
      window.controller = Playroom.travel(document, {
        timeout: 120, navigate: () => new Promise(() => {}), onError: e => log.push(e.message),
      })
    })
    await open.click()
    await state('idle')
    assert.deepEqual(await p.evaluate(() => log.splice(0)), ['Page transition timed out'])
    assert.ok(await active('#open'))
    await p.evaluate(() => {
      controller.destroy()
      window.controller = Playroom.travel(document)
    })
    assert.equal(await p.locator('dialog[data-pr-travel]').count(), 1)
    await open.click()
    await p.waitForURL(url + '?next')
    await p.waitForFunction(() => log.includes('idle'))
    assert.deepEqual(await p.evaluate(() => log), ['arriving', 'new page', 'idle'])
    await p.reload()
    assert.deepEqual(await p.evaluate(() => log), [], 'The token must be consumed exactly once')
    await p.evaluate(() => sessionStorage.setItem('playroom.travel', JSON.stringify({
      destination: location.pathname + location.search, until: Date.now() - 100,
    })))
    await p.reload()
    assert.deepEqual(await p.evaluate(() => log), [], 'Expired arrival must not cover a page')
    assert.deepEqual(errors, [])
  } finally { await p.close() }
}

try {
  for (const engine of engines) {
    if (requested.length && !requested.includes(engine.name())) continue
    const browser = await engine.launch()
    try {
      await exercise(browser)
      console.log(engine.name() + ' travel: focus, recovery, saves, links, cancellation and arrival passed')
    } finally { await browser.close() }
  }
} finally { server.close() }
