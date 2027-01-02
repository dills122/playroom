// A changing grid must stay reachable through the same keyboard path in both APIs.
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
      page.on('pageerror', e => errors.push(e.message))
      await page.route(base + 'trial.html', route => route.fulfill({ contentType: 'text/html', body:
        '<!doctype html><main></main><script src="dist/playroom.js"></script><script src="dist/elements.js"></script>' }))
      await page.goto(base + 'trial.html')
      for (const element of [false, true]) {
        const step = async (key, expected) => {
          await page.keyboard.press(key)
          assert.equal(await page.evaluate(() => document.activeElement.textContent), expected, key + ' to ' + expected)
        }
        for (const [action, expected] of [
          ['default', 'A'], ['initial', 'B'], ['disabled', 'B'], ['fieldset', 'B'], ['hidden', 'B'],
          ['inert', 'B'], ['style', 'B'], ['remove', 'B'], ['redraw', 'D'], ['reopen', 'C'], ['empty', null],
        ]) {
          const stop = await page.evaluate(async ({ element, action }) => {
            window.owner?.destroy()
            const tag = element ? 'pr-grid' : 'div'
            document.querySelector('main').innerHTML = '<button tabindex="0" id="before">Before</button><' + tag +
              ' columns="3" id="box"><fieldset><button>A</button></fieldset><button>B</button><button>C</button></' +
              tag + '><button tabindex="0" id="after">After</button>'
            const box = document.querySelector('#box')
            const [a, b, c] = box.querySelectorAll('button')
            if (action === 'initial') a.disabled = true
            if (action === 'reopen') a.disabled = b.disabled = c.disabled = true
            window.owner = element ? null : Playroom.grid(box, 3)
            await Promise.resolve()
            a.focus()
            switch (action) {
              case 'disabled': a.disabled = true; break
              case 'fieldset': a.parentNode.disabled = true; break
              case 'hidden': a.parentNode.hidden = true; break
              case 'inert': a.parentNode.inert = true; break
              case 'style': a.style.display = 'none'; break
              case 'remove': a.remove(); break
              case 'redraw': box.innerHTML = '<button>D</button><button>E</button>'; break
              case 'reopen': c.disabled = false; break
              case 'empty': a.disabled = b.disabled = c.disabled = true; break
            }
            const before = document.querySelector('#before')
            before.focus()
            await new Promise(requestAnimationFrame)
            return {
              kept: document.activeElement === before,
              entries: [...box.querySelectorAll('button')].filter(b => b.tabIndex === 0).map(b => b.textContent),
            }
          }, { element, action })
          assert.deepEqual(stop, { kept: true, entries: expected ? [expected] : [] }, [engine.name(), element, action].join(' '))
          if (expected) await step('Tab', expected)
          await step('Tab', 'After')
          await step('Shift+Tab', expected || 'Before')
        }
        await page.evaluate(async element => {
          window.owner?.destroy()
          const tag = element ? 'pr-grid' : 'div'
          document.querySelector('main').innerHTML = '<' + tag + ' id="box" columns="4" skip-unavailable>' +
            '<button>A</button><button disabled>B</button><button hidden>C</button><button aria-disabled="true">D</button>' +
            '<button disabled>E</button><button>F</button><button>G</button><button>H</button><button>I</button></' + tag + '>'
          const box = document.querySelector('#box')
          window.owner = element ? null : Playroom.grid(box, 4, { skipUnavailable: true })
          await Promise.resolve()
          box.firstChild.focus()
        }, element)
        await step('ArrowRight', 'D')
        await step('ArrowRight', 'D')
        await step('ArrowLeft', 'A')
        await step('ArrowDown', 'I')
        await step('ArrowLeft', 'I')
        await step('ArrowRight', 'I')
        await step('ArrowUp', 'A')
        await page.evaluate(element => {
          const box = document.querySelector('#box')
          if (element) box.removeAttribute('skip-unavailable')
          else {
            window.owner.destroy()
            window.owner = Playroom.grid(box, 4)
          }
        }, element)
        await step('ArrowRight', 'A')
        const ownership = await page.evaluate(async element => {
          window.owner?.destroy()
          const tag = element ? 'pr-grid' : 'div'
          const main = document.querySelector('main')
          main.innerHTML = '<fieldset><' + tag + ' columns="3"><button tabindex="4">A</button>' +
            '<button>B</button><section><button>C</button><button tabindex="1">D</button></section></' + tag + '></fieldset>'
          const outer = main.querySelector(tag), inner = main.querySelector('section')
          const [a, b, c, d] = main.querySelectorAll('button')
          const instance = element ? null : Playroom.grid(outer, 3)
          const tick = () => new Promise(requestAnimationFrame)
          await tick()
          const child = Playroom.grid(inner, 2)
          await tick()
          const stops = () => [a,b,c,d].filter(x => x.tabIndex === 0).map(x => x.textContent).join('')
          const nested = stops()
          d.focus()
          await tick()
          const focus = stops()
          main.firstChild.disabled = true
          await tick()
          const blocked = stops()
          main.firstChild.disabled = false
          await tick()
          const restored = stops()
          // Transfer a button without ever handing the authored tab index to either owner.
          outer.prepend(d)
          await tick()
          child.destroy()
          await tick()
          if (element) outer.remove()
          else instance.destroy()
          await tick()
          a.disabled = true
          await tick()
          return { nested, focus, blocked, restored, original: [a,b,c,d].map(b => b.getAttribute('tabindex')) }
        }, element)
        assert.deepEqual(ownership, {
          nested: 'AC', focus: 'AD', blocked: '', restored: 'AC', original: ['4', null, null, '1'],
        })
      }
      await page.goto(base + 'examples/cinema/')
      await page.locator('#seats button').first().focus()
      await page.keyboard.press('ArrowRight')
      assert.equal(await page.evaluate(() => document.activeElement.textContent), 'A4')
      await page.keyboard.press('ArrowLeft')
      await page.keyboard.press('Space')
      assert.equal(await page.textContent('#picked'), 'Seats · A1')
      await page.locator('#show').focus()
      await page.selectOption('#show', '5 pm')
      assert.equal(await page.textContent('#price'), '$0')
      assert.equal(await page.textContent('#seats button[tabindex="0"]'), 'A2')
      await page.keyboard.press('Shift+Tab')
      assert.equal(await page.evaluate(() => document.activeElement.textContent), 'A2')
      await page.keyboard.press('Space')
      await page.click('#preview')
      assert.equal(await page.textContent('#time'), '5 pm')
      assert.equal(await page.textContent('#slips'), 'Seat A2')
      await page.keyboard.press('Escape')
      await page.selectOption('#show', '2 pm')
      assert.equal(await page.textContent('#picked'), 'Seats · A1')
      await page.goto(base + 'examples/garden/')
      await page.click('#seeds button:nth-child(2)')
      await page.locator('#plot button').nth(1).focus()
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('Space')
      assert.equal(await page.evaluate(() => document.activeElement.ariaLabel), 'Square 3, Tomato')
      assert.match(await page.textContent('#count'), /Tomato · 3/)
      assert.equal(await page.locator('#plot button[tabindex="0"]').count(), 1)
      assert.deepEqual(errors, [])
      console.log(engine.name(), 'grid keyboard checks passed')
    } finally { await browser.close() }
  }
} finally { server.close() }
