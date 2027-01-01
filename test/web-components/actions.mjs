// Focused, real bindings. A controller existing is insufficient evidence of working behavior.
import { chromium, firefox, webkit } from 'playwright'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { createFixtures } from './fixtures.mjs'
const url = (f) => pathToFileURL(resolve(process.argv[2] || '.', f)).href
const { elements, presets } = JSON.parse(
  readFileSync(resolve(process.argv[2] || '.', 'catalog.json'))
)
const active = Object.fromEntries(Object.entries(elements).filter(([, s]) => s.binding))
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    for (const preset of presets) {
      const timer = setTimeout(() => {
        console.error(engine.name(), 'stalled')
        process.exit(2)
      }, 45000)
      try {
        const p = await browser.newPage({
          offline: true,
          viewport: { width: 970, height: 820 },
          reducedMotion: 'reduce',
        })
        const errors = []
        p.on('pageerror', (e) => errors.push(e.message))
        await p.goto(pathToFileURL(resolve('example.html')).href)
        await p.setContent(
          '<!doctype html>' +
            [
              'playroom',
              'studio',
              'art',
              'collection',
              'activities',
              'direction',
              'composition',
              'stage',
              'world',
              'connected',
              'scene',
            ]
              .map((n) => '<link rel="stylesheet" href="' + url('dist/' + n + '.css') + '">')
              .join('') +
            '<body></body>'
        )
        await p.evaluate(
          ({ factory, elements, preset }) => {
            const hosts = Function('return (' + factory + ')')()({
              elements,
              kind: 'valid',
              preset,
            })
            // Keep generated SVG inside a separate root. Direct thread and intrinsic viewport
            // sizes are deliberately isolated in audit.mjs and viewport.mjs.
            const t = document.querySelector('pr-thread')
            const board = document.createElement('div')
            board.dataset.prRoot = ''
            board.setAttribute('data-arranged', '')
            board.append(...t.children)
            t.append(board)
            document.querySelector('pr-viewport').style.height = '220px'
            document.querySelector('pr-viewer iframe').parentElement.style.height = '220px'
            window.tags = hosts
            window.setup = []
            window.calls = {}
            window.updates = {}
            for (const h of hosts) {
              const key = h.localName
              calls[key] = []
              h.addEventListener('pr-error', (e) => setup.push([key, e.detail.error.message]))
              h.addEventListener('pr-change', (e) => calls[key].push(e.detail.value))
              updates[key] = []
              h.addEventListener('pr-update', (e) => updates[key].push(e.detail.value))
            }
          },
          { factory: String(createFixtures), elements: active, preset }
        )
        await p.addScriptTag({ url: url('dist/elements.js') })
        const outcome = await p.evaluate(async () => {
          const tick = () =>
            new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
          const check = (v, m = 'unexpected result') => {
            if (!v) throw Error(m)
          }
          await document.fonts.ready
          await tick()
          const tests = {
            actions(c, q) {
              q('button').click()
              check(q('button').ariaPressed === 'true')
            },
            activity(c) {
              c.start()
              check(c.state === 'playing')
              c.pause()
              check(c.state === 'paused')
              c.resume()
              c.finish()
              check(c.state === 'complete')
            },
            arch(c, q) {
              check(q('svg textPath')?.textContent === 'The Moon')
            },
            atlas(c, q) {
              q('button').click()
              check(calls['pr-atlas'].at(-1) === 0)
            },
            catalog(c, q, h) {
              check(h.textContent === 'One')
              c.update()
              check(h.textContent === 'One')
            },
            command(c, q) {
              c.open()
              check(q('dialog').open)
              q('button').click()
              check(!q('dialog').open)
            },
            composition(c, q, h) {
              h.style.width = '320px'
              c.refresh()
              check(h.dataset.fallback === 'width')
            },
            connect(c, q, h) {
              h.setAttribute('data-arranged', '')
              c.progress(1)
              c.refresh()
              check(q('svg'))
            },
            connected(c, q, h) {
              c.select('star')
              c.refresh()
              check(q('button')?.textContent.includes('Star'))
            },
            data(c, q) {
              q('th button').click()
              check(q('td').textContent === 'Crane' && q('th').ariaSort === 'ascending')
            },
            dialog(c, q) {
              c.open()
              check(q('dialog').open)
              c.close()
              check(!q('dialog').open)
            },
            direction(c) {
              c.refresh()
              check(c.report)
            },
            directory(c, q, h) {
              c.show(true)
              check(h.options.toggle.ariaPressed === 'true' && q('[data-key]'))
              c.show(false)
            },
            drawer(c, q) {
              c.show('Mail', 'A letter')
              check(q('dialog').open && q('h2').textContent === 'Mail')
              c.close()
            },
            favorite(c, q) {
              q('button').click()
              check(q('button').ariaPressed === 'true')
              c.toggle()
              check(q('button').ariaPressed === 'false')
            },
            'fit-screen'(c, q) {
              c.set(false)
              c.refresh()
              check(c.state !== undefined)
            },
            grid(c, q) {
              q('button').focus()
              q('button').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }))
              check(document.activeElement === q('button:last-child'))
            },
            guide(c, q) {
              c.say('Hello')
              check(q('output').textContent === 'Hello')
            },
            inspector(c, q) {
              q('button:last-child').click()
              check(q('button:last-child').ariaPressed === 'true')
            },
            match(c, q) {
              q('button').click()
              q('button:last-child').click()
              check(q('button').disabled)
              c.reset()
              check(!q('button').disabled)
            },
            movable(c, q, h) {
              h.style.position = 'absolute'
              c.place(10, 10)
              check(h.style.left)
              c.reset()
              check(!h.style.left)
            },
            pages(c, q) {
              q('[data-next]').click()
              check(c.index === 1 && q('[data-page]').hidden)
            },
            path(c, q) {
              q('button:last-child').click()
              check(c.current === 1)
            },
            pattern(c, q, h) {
              c.play()
              check(h.options.start.disabled && h.options.message.textContent)
            },
            picker(c, q) {
              q('button:last-child').click()
              check(
                q('button:last-child').ariaPressed === 'true' && calls['pr-picker'].length === 1
              )
            },
            picture(c, q, h) {
              check(h.dataset.image === 'ready' && q('img').naturalWidth > 0)
            },
            place(c, q, h) {
              h.options.items[0].click()
              const start = q('[data-decal]').style.left
              c.move(30, 40)
              check(q('[data-decal]').style.left === '30%')
              c.stack.undo()
              check(q('[data-decal]').style.left === start)
              c.stack.undo()
              check(!q('[data-decal]'))
            },
            question(c, q) {
              c.open()
              check(q('dialog').open)
              q('[data-correct]').click()
              check(q('[role=status]').textContent.includes('Correct'))
              q('dialog').close()
            },
            route(c, q) {
              q('button').click()
              check(q('button').hasAttribute('data-earned'))
              c.reset()
              check(!q('button').hasAttribute('data-earned'))
            },
            routes(c, q, h) {
              // The first page is something to show, not a choice by the visitor.
              check(updates[h.localName].at(-1) === 'home' && !calls[h.localName].length)
              check(!q('[data-page]').hidden)
            },
            scene(c, q, h) {
              check(h.hasAttribute('data-ready'))
            },
            'scene-dial'(c, q) {
              q('button:last-child').click()
              check(c.index === 1)
            },
            sequence(c) {
              c.next()
              check(c.index === 1)
              c.previous()
              check(c.index === 0)
            },
            split(c, q) {
              c.set(40)
              check(q('[role=separator]').getAttribute('aria-valuenow') === '40')
            },
            storyboard(c, q, h) {
              q('button').click()
              check(h.options.strip.querySelector('[data-frame]'))
              c.clear()
              check(!h.options.strip.querySelector('[data-frame]'))
            },
            tabs(c, q) {
              c.select(1)
              check(
                q('button:last-child').ariaSelected === 'true' &&
                  !document.getElementById('second').hidden
              )
            },
            thread(c, q) {
              c.refresh()
              check(q('svg path')?.getAttribute('d')?.includes('Q'))
            },
            toast(c, q) {
              let undone = false
              c.push('Hi', { action: { label: 'Undo', run: () => (undone = true) } })
              q('[data-toast-action]').click()
              check(undone)
            },
            viewer(c, q) {
              c.select(0)
              check(q('dialog').open && q('[data-view=title]').textContent === 'Home')
              q('[data-view=close]').click()
              check(!q('dialog').open)
            },
            viewport(c, q) {
              c.fit(320, 180)
              check(q('iframe').style.width === '320px')
            },
          }
          const passed = [],
            failed = []
          for (const h of tags) {
            const key = h.localName.slice(3)
            try {
              check(h.controller, 'missing controller')
              await tests[key](h.controller, (s) => h.querySelector(s), h)
              passed.push(key)
            } catch (e) {
              failed.push([key, e.message])
              h.querySelector('dialog[open]')?.close()
            }
          }
          // A disconnected control must not keep emitting, even after repeated reconnects.
          const churn = {}
          for (const id of ['pr-favorite', 'pr-picker', 'pr-tabs']) {
            const h = document.querySelector(id),
              // Pressing the chosen button again is not a change, so a press after
              // a reconnect uses a second button where there is one.
              [b, other = b] = h.querySelectorAll('button')
            let connected = 0,
              detached = 0
            for (let n = 0; n < 300; n++) {
              h.remove()
              const before = calls[id].length
              b.click()
              detached += calls[id].length - before
              document.body.append(h)
              await Promise.resolve()
              const bound = calls[id].length
              other.click()
              connected += calls[id].length - bound
            }
            churn[id] = { connected, detached }
            if (connected !== 300 || detached) failed.push([id, 'churn'])
          }
          for (const h of tags) h.remove()
          await tick()
          // Every controller must also survive being removed by its own ready listener.
          for (const h of tags) {
            h.options = { ...h.options, debug: true }
            h.addEventListener('pr-ready', () => h.remove(), { once: true })
            document.querySelector('main').append(h)
          }
          await tick()
          for (const h of tags)
            if (h.isConnected || h.control || h.controller)
              failed.push([h.localName, 'ready removal'])
          return { passed, failed, setup, churn }
        })
        console.log(JSON.stringify({ engine: engine.name(), preset, ...outcome, errors }))
        if (
          outcome.failed.length ||
          outcome.setup.length ||
          errors.length ||
          outcome.passed.length !== Object.keys(active).length
        )
          process.exitCode = 1
        await p.close()
      } finally {
        clearTimeout(timer)
      }
    }
  } finally {
    await browser.close()
  }
}
