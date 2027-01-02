// A second real anchor can be clicked synchronously from callbacks during cleanup.
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const theme = process.env.PLAYROOM_THEME
const { base, server } = await exampleServer(theme && pathToFileURL(resolve(theme) + '/'))
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage()
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.route(base + 'retry.html', route => route.fulfill({ contentType: 'text/html',
        body: '<!doctype html><main></main><script src="dist/travel.js"></script>' }))
      await page.goto(base + 'retry.html')
      for (const phase of ['leaving', 'waiting', 'arriving']) {
        for (const trigger of ['abort', 'focus', 'reset', 'idle', 'destroy', 'remove']) {
          const result = await page.evaluate(async ({ phase, trigger }) => {
            const root = document.querySelector('main')
            root.innerHTML = '<a id="a" href="?room=a" data-trip>A</a><a id="b" href="?room=b" data-trip>B</a>'
            const [a, b] = root.children
            const states = [], left = [], issues = [], events = []
            const lifecycle = new AbortController()
            root.addEventListener('pr-travel-state', e => events.push(e.detail), {signal:lifecycle.signal})
            let finish, signalB, resets = 0, tried = false
            function retry() {
              if (tried) return
              tried = true
              b.click()
              if (trigger === 'destroy') trip.destroy()
              if (trigger === 'remove') b.remove()
            }
            function hold(where) {
              return ({ link, signal }) => {
                if (where === 'leaving') left.push(link.id)
                if (link === b) {
                  signalB = signal
                  return new Promise(() => {})
                }
                if (where !== phase) return
                if (trigger === 'abort') signal.addEventListener('abort', retry, {once:true})
                return new Promise((resolve, reject) => { finish = () => reject(new Error('stale')) })
              }
            }
            const trip = Playroom.travel(root, {
              enabled: () => true,
              leave: hold('leaving'), navigate: hold('waiting'), arrive: hold('arriving'),
              onError: e => issues.push(e.message),
              onState(state) { states.push(state); if (state === 'idle' && trigger === 'idle') retry() },
              reset() { resets++; if (['reset','destroy','remove'].includes(trigger)) retry() },
            })
            const tick = () => new Promise(resolve => setTimeout(resolve))
            a.focus()
            a.click()
            await tick()
            if (trigger === 'focus') a.addEventListener('focus', retry, {once:true})
            trip.cancel()
            finish()
            await tick()
            const active = document.querySelector('dialog[open]')
            const before = [trip.state, !!active, !!active?.contains(document.activeElement), resets,
              left.join(''), signalB?.aborted ?? null, tried]
            if (active) await Promise.resolve().then(() => trip.cancel())
            await tick()
            const after = [trip.state, resets, document.activeElement === b, signalB?.aborted ?? null]
            trip.destroy()
            lifecycle.abort()
            return { before, after, states, events, issues }
          }, {phase, trigger})
          const discarded = ['destroy','remove'].includes(trigger)
          const label = engine.name() + ' ' + phase + ' ' + trigger
          assert.deepEqual(result.before, discarded
            ? ['idle', false, false, 1, 'a', null, true]
            : ['leaving', true, true, 1, 'ab', false, true], label)
          assert.deepEqual(result.after, discarded ? ['idle', 1, false, null] : ['idle', 2, true, true], label)
          const phases = ['leaving','waiting','arriving']
          assert.deepEqual(result.states, [...phases.slice(0, phases.indexOf(phase) + 1), 'idle',
            ...(discarded ? [] : ['leaving','idle'])], label)
          assert.deepEqual(result.events, result.states, label)
          assert.deepEqual(result.issues, [], label)
        }
      }
      assert.deepEqual(errors, [])
      console.log(engine.name(), '18 synchronous travel handoffs passed')
      // A fast frame navigation can skip pagehide. Simulate that loss on the
      // real example, then verify a vetoed native trip leaves no marker.
      if (await page.evaluate(() => !!window.navigation?.addEventListener)) {
        await page.addInitScript(() => {
          addEventListener('pagehide', event => event.stopImmediatePropagation(), true)
        })
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.goto(base + 'after-school/sector-v/?room=command')
        await page.waitForSelector('html.online')
        const entry = page.locator('.enter-room')
        const read = () => page.evaluate(() => sessionStorage.getItem('sv.arrival.return:' + location.pathname))
        await entry.press('Enter')
        await page.waitForURL('**/command.html')
        await page.goBack()
        await page.waitForFunction(() => document.activeElement.matches('.enter-room'), null, { timeout: 2500 })
        assert.equal(await read(), null, 'the return marker is single use')
        const vetoed = await page.evaluate(() => new Promise(resolve => {
          const timeout = setTimeout(() => resolve(false), 2000)
          navigation.addEventListener('navigate', event => {
            event.preventDefault()
            clearTimeout(timeout)
            resolve(event.defaultPrevented)
          }, { once: true })
          document.querySelector('.enter-room').click()
        }))
        assert.ok(vetoed)
        assert.equal(await read(), null, 'canceled navigation must leave no marker')
        assert.deepEqual(errors, [])
        console.log(engine.name(), 'Treehouse Back without pagehide passed')
      }
    } finally { await browser.close() }
  }
} finally { server.close() }
