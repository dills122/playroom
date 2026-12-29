// The same four user journeys through the built helpers and custom elements.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium, firefox, webkit } from 'playwright'

const dist = resolve(process.argv[2] ?? 'dist')
const failures = []
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    for (const elements of [false, true]) {
      const context = engine.name() + (elements ? ' elements' : ' helpers')
      const page = await browser.newPage({ reducedMotion: 'reduce' })
      page.on('pageerror', (error) => failures.push(context + ' ' + error.message))
      await page.setContent('<!doctype html><html data-playroom="arcade"><body></body></html>')
      for (const name of ['playroom', 'scene', 'connected', 'collection'])
        await page.addStyleTag({ path: resolve(dist, name + '.css') })
      for (const name of elements ? ['elements'] : ['playroom', 'sequence', 'atlas', 'connected', 'collection'])
        await page.addScriptTag({ path: resolve(dist, name + '.js') })
      const issues = await page.evaluate(async (elements) => {
        const errors = []
        const check = (ok, detail) => { if (!ok) errors.push(detail) }
        const settle = async () => {
          for (let i = 0; i < 5; ++i) await new Promise(requestAnimationFrame)
        }
        async function mount(name, html, setup, start) {
          const root = document.createElement(elements ? 'pr-' + name : 'div')
          root.innerHTML = html
          const options = setup(root)
          let api
          if (elements) {
            const ready = new Promise((resolve, reject) => {
              const timer = setTimeout(() => reject(Error('Missing pr-ready for ' + name)), 5000)
              root.addEventListener('pr-ready', () => {
                clearTimeout(timer)
                resolve(root.controller)
              }, { once: true })
            })
            if (options) root.options = options
            document.body.append(root)
            api = await ready
          } else {
            document.body.append(root)
            api = start(root, options)
          }
          return { root, api, remove() {
            if (!elements) api.destroy()
            root.remove()
          } }
        }

        let icon
        const seq = await mount('sequence',
          '<button aria-label="Next"><svg width="18" height="18"><path d="M1 2L16 8 1 15Z"/></svg></button>',
          (root) => {
            icon = root.querySelector('svg')
            return { items: ['TV', 'Guide'], next: root.firstChild, end: 'wrap' }
          }, (_, options) => Playroom.sequence(options))
        const button = seq.root.firstChild
        button.focus()
        for (const index of [0, 1, 0]) {
          check(button.contains(icon) && button.getAttribute('aria-label') === 'Next' &&
            document.activeElement === button && seq.api.index === index, 'Sequence lost its arrow, name, focus or index')
          button.click()
        }
        seq.remove()
        const replay = await mount('sequence',
          '<button><svg></svg><span data-pr-label>Next</span></button>',
          (root) => ({ items: ['A','B'], next: root.firstChild, end: 'replay', last: 'Again' }),
          (_, options) => Playroom.sequence(options))
        const glyph = replay.root.querySelector('svg')
        for (const label of ['Again', 'Next']) {
          replay.api.next()
          check(replay.root.contains(glyph) && replay.root.querySelector('span')?.textContent === label,
            'Sequence displaced the illustration or label')
        }
        replay.remove()

        const layer = (key, x) => ({ key, x, y: 60, type: 'control', bare: true, label: key, width: 100, height: 70 })
        const project = {
          format: 'playroom-connected', version: 1, title: 'Room', parameter: 'Light',
          value: 0, selected: 'a', wide: { width: 480, height: 120, layers: [layer('a',90), layer('b',290)] },
        }
        const activations = []
        const board = await mount('connected', '', (root) => {
          root.style.cssText = 'display:block;width:480px'
          return { project, activate(key, control) {
            activations.push([key, control.active, board.api.report.selected])
          } }
        }, (root, options) => Playroom.connected(root, project, options))
        for (const key of ['b','a']) {
          const target = board.root.querySelector('[data-key=' + key + ']')
          target.click()
          const state = activations.at(-1)
          check(state?.[0] === key && state[1] && state[2] === key &&
            target.getAttribute('aria-pressed') === 'true', 'Connected reported stale selection ' + key)
        }
        board.remove()

        async function catalog(params) {
          const select = document.createElement('select')
          select.innerHTML = '<option>Patterns</option><option value="">All games</option>'
          const host = await mount('catalog', '<ul></ul>', () => ({
            items: [{ category: 'Patterns' }, { category: 'Numbers' }], filters: { category: select }, params,
            render(item) { const li = document.createElement('li'); li.textContent = item.category; return li },
          }), (root, { items, ...options }) => {
            const c = Playroom.catalog(items, {list: root.firstChild, ...options})
            c.update()
            return c
          })
          return { select, ...host }
        }
        const params = new URLSearchParams()
        const first = await catalog(params)
        check(first.select.value === 'Patterns', 'Catalog lost default')
        first.select.value = ''
        first.select.dispatchEvent(new Event('change'))
        check(params.toString() === 'category=' && first.api.visible.length === 2, 'Catalog lost filter in URL')
        first.remove()
        const second = await catalog(new URLSearchParams(params))
        check(second.select.value === '' && second.api.visible.length === 2, 'Catalog lost All games on return')
        second.remove()

        const map = await mount('atlas',
          '<img alt="" src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22650%22 height=%22380%22/%3E">' +
          '<a class="pr-hotspot" href="#one" data-at="50,50"><strong>House</strong></a>' +
          '<a class="pr-hotspot" href="#two" data-at="50,50" hidden>Tent</a>', (root) => {
            root.style.cssText = 'display:block;width:650px'
            if (!elements) root.className = 'pr-scene'
          }, (root) => Playroom.atlas(root, 'room', () => {}))
        await map.root.querySelector('img').decode()
        const [house, tent] = map.root.querySelectorAll('a')
        const mark = house.firstChild
        for (const hidden of [true,false,true]) {
          tent.hidden = hidden
          await settle()
          check(map.root.hasAttribute('data-crowded') === !hidden, 'Atlas missed hidden=' + hidden)
        }
        map.api.mark([0], {suffix: ' ✓'})
        check(house.contains(mark) && house.textContent === 'House ✓', 'Atlas lost nested artwork')
        map.api.mark([], {suffix: ' ✓'})
        check(house.contains(mark) && house.textContent === 'House', 'Atlas did not restore label')
        map.remove()
        tent.hidden = false
        await settle()
        check(!map.root.hasAttribute('data-ready'), 'Atlas updated after unmount')
        return [...new Set(errors)]
      }, elements)
      console.log(context, issues.length ? issues.join(', ') : 'passed all four cases')
      failures.push(...issues.map(issue => context + ': ' + issue))
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
assert.deepEqual(failures, [])
