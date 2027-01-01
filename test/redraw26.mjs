// Exercise trusted browser events. Scripted clicks miss microtask checkpoints
// between event listeners. Use the same packed scripts as the release checks.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium, firefox, webkit } from 'playwright'

const dist = resolve(process.env.PLAYROOM_THEME || '.', 'dist')
const failures = []
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.setContent('<main></main>')
    for (const name of ['elements', 'links', 'auto-links'])
      await page.addScriptTag({ path: resolve(dist, name + '.js') })

    for (const auto of [false, true]) {
      async function check(mode, button, final, saves) {
        await page.evaluate(async ({ auto, mode }) => {
          const root = document.querySelector('main')
          const keys = ['a', 'b', 'c']
          root.innerHTML = '<form><select data-pr-link="k"><option selected>a</option><option>b</option><option>c</option></select>' +
            '<button type="reset">Reset</button></form><pr-picker data-pr-link="k">' +
            keys.map(k => '<button data-key="' + k + '">' + k + '</button>').join('') +
            '</pr-picker><pr-tabs role="tablist" data-pr-link="k">' +
            keys.map(k => '<button role="tab" aria-controls="panel-' + k + '" data-key="' + k + '">' + k + '</button>').join('') +
            '</pr-tabs>' + keys.map(k => '<section role="tabpanel" id="panel-' + k + '"></section>').join('') +
            '<output data-pr-output="k"></output>'
          const picker = root.querySelector('pr-picker')
          const tabs = root.querySelector('pr-tabs')
          const menu = root.querySelector('select')
          const output = root.querySelector('output')
          await new Promise(resolve => setTimeout(resolve))
          const saves = []
          const replace = host => host.replaceChildren(...Array.from(host.children, b => b.cloneNode(true)))
          function change(key, { signal }) {
            saves.push({ key, signal })
            if (key !== 'b') return
            if (mode === 'move') picker.prepend(picker.lastElementChild)
            if (mode === 'joint') replace(tabs)
            if (['follow', 'joint', 'replace', 'newer', 'stop'].includes(mode)) replace(picker)
            if (['follow', 'joint', 'newer', 'stop'].includes(mode)) {
              if (!picker.controller.selectKey('c')) throw Error('controller rejected c')
              if (mode === 'newer') picker.controller.selectKey('b')
              if (mode === 'stop') owner.destroy()
            }
          }
          const owner = auto
            ? Playroom.autoLinks(root, { onChange: detail => change(detail.value, detail) })
            : Playroom.linkControls({ k: [picker, tabs, menu] }, {
                render: value => { output.value = value.k },
                onChange: (value, detail) => change(value.k, detail),
              })
          if (mode.startsWith('reset')) {
            if (auto) owner.restore('k', 'c')
            else owner.restore({ k: 'c' })
            const disable = () => { menu.options[0].disabled = true }
            if (mode === 'reset-before') disable()
            if (mode === 'reset-click') menu.form.querySelector('button').onclick = disable
            if (mode === 'reset-handler') menu.form.onreset = disable
            if (mode === 'reset-reenable') menu.form.onreset = () => {
              disable()
              setTimeout(() => { menu.options[0].disabled = false })
            }
            if (mode === 'reset-canceled') menu.form.onreset = e => { disable(); e.preventDefault() }
            if (mode === 'reset-shared') {
              disable()
              picker.querySelector('[data-key=b]').disabled = true
            }
          }
          window.read = async () => {
            // Settle the form's native action, deferred selection and observer scan.
            for (let i = 0; i < 4; i++) await new Promise(resolve => setTimeout(resolve))
            if (mode === 'reset-reenable') {
              if (menu.value !== 'b') throw Error('expected the fallback before redraw')
              picker.prepend(picker.lastElementChild)
              await new Promise(resolve => setTimeout(resolve))
            }
            const values = [menu.value, output.value]
            if (mode !== 'stop') values.push(auto ? owner.groups[0].value : owner.value.k,
              ...Array.from(picker.querySelectorAll('[aria-pressed=true]'), b => b.dataset.key),
              ...Array.from(tabs.querySelectorAll('[aria-selected=true]'), b => b.dataset.key),
              ...Array.from(root.querySelectorAll('[role=tabpanel]:not([hidden])'), p => p.id.slice(-1)))
            const result = { values, saves: saves.map(s => [s.key, s.signal.aborted]) }
            owner.destroy()
            if (saves.some(s => !s.signal.aborted)) throw Error('owner leaked a save')
            return result
          }
        }, { auto, mode })
        await page.locator(button).click({ timeout: 3000 })
        const actual = await page.evaluate(() => window.read())
        const expected = { values: Array(mode === 'stop' ? 2 : 6).fill(final), saves }
        try { assert.deepEqual(actual, expected) } catch {
          failures.push({ engine: engine.name(), auto, mode, button, actual, expected })
        }
      }
      for (const type of ['pr-picker', 'pr-tabs']) {
        const button = type + ' [data-key=b]'
        for (const mode of ['move', 'replace', 'newer']) await check(mode, button, 'b', [['b', false]])
        for (const mode of ['follow', 'joint']) await check(mode, button, 'c', [['b', true]])
        await check('stop', button, 'b', [['b', true]])
      }
      for (const mode of ['before', 'click', 'handler', 'reenable', 'shared', 'canceled', 'normal'])
        await check('reset-' + mode, '[type=reset]', mode === 'normal' ? 'a' :
          ['shared', 'canceled'].includes(mode) ? 'c' : 'b', mode === 'normal' ? [['a', false]] : [])
    }
    // Only the real reset belongs in changed when another member of the
    // same form needs a fallback. The menu controls the fallback order.
    const mixed = await page.evaluate(async () => {
      const root = document.querySelector('main')
      root.innerHTML = '<form><select id="one"><optgroup label="First"><option selected>a</option></optgroup>' +
        '<option>b</option><option>c</option></select><select id="two"><option>x</option><option>y</option></select></form>' +
        '<pr-picker><button data-key="c">C</button><button data-key="b">B</button><button data-key="a">A</button></pr-picker>'
      await new Promise(resolve => setTimeout(resolve))
      const [one, two] = root.querySelectorAll('select')
      const picker = root.querySelector('pr-picker')
      const changes = []
      const owner = Playroom.linkControls({ station: [picker, one], show: two }, {
        initial: { station: 'c', show: 'y' },
        onChange: (state, detail) => changes.push([state, detail.changed, detail.source.id]),
      })
      one.querySelector('optgroup').disabled = true
      one.form.reset()
      await new Promise(resolve => setTimeout(resolve))
      const result = [one.value, two.value, picker.controller.index, changes]
      owner.destroy()
      return result
    })
    assert.deepEqual(mixed, ['b', 'x', 1, [[{ station: 'b', show: 'x' }, ['show'], 'two']]])
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'completed 39 redraw, signal and reset cases')
  } finally { await browser.close() }
}
for (const failure of failures) console.error(JSON.stringify(failure))
assert.equal(failures.length, 0, 'linked control regressions')
