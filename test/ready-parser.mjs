import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'

const sources = {
  '/runtime.mjs': 'src/elements/runtime.mjs',
  '/ready.mjs': 'src/elements/ready.mjs',
  '/sequence.mjs': 'src/showtime/sequence.mjs',
  '/playroom.js': 'dist/playroom.js',
}

for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage()
    await page.route('**/*', route => {
      const path = sources[new URL(route.request().url()).pathname]
      return route.fulfill(path
        ? { path, contentType: 'text/javascript' }
        : { body: '<!doctype html>', contentType: 'text/html' })
    })
    await page.goto('http://localhost/')
    const result = await page.evaluate(async () => {
      const { register } = await import('/runtime.mjs')
      const { whenReady } = await import('/ready.mjs')
      const { sequence } = await import('/sequence.mjs')
      await import('/playroom.js')

      // Keep the parser open while upgrading hosts with preassigned options.
      document.open()
      document.write(`<!doctype html>
        <pr-picker><button>A</button><button>B</button></pr-picker>
        <pr-sequence></pr-sequence>`)
      const picker = document.querySelector('pr-picker')
      const reel = document.querySelector('pr-sequence')
      picker.options = { active: 0 }
      reel.options = { items: ['A', 'B'], initial: false }
      const ready = [], loading = document.readyState
      document.addEventListener('pr-ready', event => ready.push(event.target.localName))
      register('pr-picker', '', '', (node, options) => Playroom.picker(node, options.active))
      register('pr-sequence', '', '', (_, options) => sequence(options))
      let restores = 0
      whenReady([picker, reel], () => {
        restores++
        picker.controller.select(1)
        reel.controller.select(1, { silent: true })
      })
      await Promise.resolve()
      const parsed = new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve))
      document.close()
      await parsed
      await Promise.resolve()
      return { loading, ready, restores, indexes: [picker.controller.index, reel.controller.index] }
    })
    assert.deepEqual(result, {
      loading: 'loading', ready: ['pr-picker', 'pr-sequence'], restores: 1, indexes: [1, 1],
    }, engine.name())
    console.log(engine.name(), 'synchronous registration preserves restored selections')
  } finally {
    await browser.close()
  }
}
