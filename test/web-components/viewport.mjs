// Keep the probe bounded. A frame sizing its parent can grow exponentially.
import { chromium, firefox, webkit } from 'playwright'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const url = (file) => pathToFileURL(resolve(process.argv[2] || '.', file)).href
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    for (const plain of [true, false])
      for (const fixed of [false, true]) {
        const p = await browser.newPage({ viewport: { width: 390, height: 844 }, offline: true })
        const errors = []
        p.on('pageerror', (e) => errors.push(e.message))
        await p.goto(pathToFileURL(resolve('example.html')).href)
        await p.setContent(
          '<!doctype html><link rel="stylesheet" href="' +
            url('dist/native.css') +
            '"><body data-playroom="midnight" style="margin:0"><pr-viewport ' +
            (fixed ? 'style="height:220px"' : '') +
            '><iframe title="Map"></iframe></pr-viewport><p>After</p></body>'
        )
        if (plain) {
          await p.evaluate(() => {
            const stage = document.createElement('div')
            const host = document.querySelector('pr-viewport')
            stage.style.height = host.style.height
            stage.id = 'plain'
            stage.append(host.firstElementChild)
            host.replaceWith(stage)
          })
          await p.addScriptTag({ url: url('dist/viewport.js') })
          await p.evaluate(() => {
            const stage = document.getElementById('plain')
            stage.controller = Playroom.viewport(stage.firstElementChild)
          })
        } else await p.addScriptTag({ url: url('dist/elements.js') })
        const observed = await p.evaluate(async () => {
          const el = document.querySelector('#plain,pr-viewport'),
            heights = [],
            tick = () => new Promise(requestAnimationFrame)
          for (let i = 0; i < 12; i++) {
            await tick()
            heights.push(el.clientHeight)
            if (el.clientHeight > 5000) break
          }
          let replaced = null
          if (el.clientHeight <= 5000) {
            const original = el.controller
            original.open('about:blank', 'Updated')
            await tick()
            replaced = {
              controllerReplaced: el.controller !== original,
              current: el.control === el.firstElementChild,
            }
            original.open('about:blank', 'Again')
            await tick()
            replaced.secondOpen = el.firstElementChild.title
          }
          if (el.id) el.controller.destroy()
          el.remove()
          // Teardown follows by a microtask, so that a move is not a removal.
          await null
          const restored =
            !el.firstElementChild.style.transform && !el.firstElementChild.style.width
          return { heights, replaced, restored }
        })
        console.log(
          JSON.stringify({
            engine: engine.name(),
            plain,
            fixed,
            ...observed,
            errors: errors.slice(0, 2),
          })
        )
        if (
          Math.max(...observed.heights) > 5000 ||
          !observed.restored ||
          (!plain && (!observed.replaced?.current || observed.replaced?.controllerReplaced)) ||
          observed.heights.some((h) => Math.abs(h - (fixed ? 220 : 244)) > 1) ||
          errors.length ||
          observed.replaced?.secondOpen !== 'Again'
        )
          process.exitCode = 1
        await p.close()
      }
  } finally {
    await browser.close()
  }
}
