// Exercise the built scripts (or the exact npm archive in CI).
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium, firefox, webkit } from 'playwright'

const dist = resolve(process.env.PLAYROOM_THEME || '.', 'dist')
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.setContent('<main></main>')
    for (const name of ['elements', 'links', 'auto-links'])
      await page.addScriptTag({ path: resolve(dist, name + '.js') })

    // #49 Both observers see the same mutation batch. Exercise each callback
    // order, both tablist shapes, and redrawn buttons without aria-selected.
    for (const nested of [true, false]) {
      const rows = await page.evaluate(async nested => {
        const root = document.querySelector('main')
        const tab = key => '<button role="tab" aria-controls="panel-' + key + '" data-key="' + key + '">' + key + '</button>'
        const pick = key => '<button data-key="' + key + '">' + key + '</button>'
        const keys = ['a','b','c']
        const rows = []
        const settle = () => new Promise(resolve => setTimeout(resolve))
        for (const mode of ['move', 'clone', 'new']) for (const first of ['tabs', 'picker']) {
          const markup = keys.map(tab).join('')
          root.innerHTML = '<pr-tabs>' + (nested ? '<div role="tablist">' + markup + '</div>' : markup) +
            '</pr-tabs><pr-picker>' + keys.map(pick).join('') + '</pr-picker>' +
            keys.map(key => '<section id="panel-' + key + '" role="tabpanel"></section>').join('')
          const tabs = root.querySelector('pr-tabs')
          const list = nested ? tabs.firstElementChild : tabs
          const picker = root.querySelector('pr-picker')
          const drawn = [], saved = []
          tabs.options = { change: (_, panel) => drawn.push(panel.id) }
          await settle()
          const links = Playroom.linkControls({ k: [tabs, picker] }, {
            initial: { k: 'b' }, onChange: state => saved.push(state.k),
          })
          drawn.length = 0
          const order = ['c','a','b']
          for (const target of first === 'tabs' ? [list,picker] : [picker,list]) {
            if (mode === 'new') target.innerHTML = order.map(target === list ? tab : pick).join('')
            else target.replaceChildren(...order.map(key => {
              const button = target.querySelector('[data-key=' + key + ']')
              return mode === 'clone' ? button.cloneNode(true) : button
            }))
          }
          await settle()
          rows.push({ mode, first, drawn, saved, value: links.value.k,
            tab: list.querySelector('[aria-selected=true]')?.dataset.key, picker: picker.controller.index })
          links.destroy()
        }
        root.replaceChildren()
        return rows
      }, nested)
      for (const { mode, first, ...row } of rows)
        assert.deepEqual(row, { drawn: ['panel-b'], saved: [], value: 'b', tab: 'b', picker: 2 },
          [engine.name(), 'nested=' + nested, mode, first].join(' '))
    }

    // #54 Only the grid is transparent to the enclosing picker.
    await page.evaluate(async () => {
      const root = document.querySelector('main')
      root.innerHTML = '<form><pr-picker data-pr-link="color"><pr-grid manual>' +
        '<button type="button" data-key="red">Red</button><button type="button" data-key="blue">Blue</button></pr-grid>' +
        ['command','toast','inspector','actions','path'].map(tag =>
          '<pr-' + tag + ' manual><button type="button">Help</button></pr-' + tag + '>').join('') +
        '</pr-picker><select data-pr-link="color"><option>red</option><option>blue</option></select>' +
        '<button type="reset">Reset</button></form><output data-pr-output="color"></output>'
      const picker = root.querySelector('pr-picker')
      const menu = root.querySelector('select')
      await new Promise(resolve => setTimeout(resolve))
      menu.addEventListener('change', () => picker.controller.selectKey(menu.value))
      menu.addEventListener('input', () => picker.controller.selectKey(menu.value))
      root.querySelector('[type=reset]').onclick = () => picker.controller.select(0)
      window.saves = []
      window.owner = Playroom.autoLinks(root, { onChange: d => saves.push(d) })
    })
    const state = () => page.evaluate(() => [
      owner.groups[0].status, owner.groups[0].value, document.querySelector('output').value,
      saves.map(d => [d.value, d.signal.aborted]),
    ])
    for (const helper of await page.getByText('Help', { exact: true }).all()) await helper.click()
    assert.deepEqual(await state(), ['ready', 'red', 'red', []])
    await page.locator('[data-key=blue]').press('Enter')
    await page.evaluate(() => document.querySelector('form').append(document.querySelector('pr-picker')))
    assert.deepEqual(await state(), ['ready', 'blue', 'blue', [['blue',false]]])
    await page.getByText('Reset').click()
    await page.waitForFunction(() => owner.groups[0].value === 'red')
    assert.deepEqual(await state(), ['ready', 'red', 'red', [['blue',true],['red',false]]])
    await page.selectOption('select','blue')
    assert.deepEqual(await state(), ['ready', 'blue', 'blue', [['blue',true],['red',true],['blue',false]]])
    await page.evaluate(() => {
      document.querySelector('[type=reset]').onclick = null
      document.querySelector('form').onreset = () => document.querySelector('pr-picker').controller.select(0)
    })
    await page.getByText('Reset').click()
    await page.waitForFunction(() => owner.groups[0].value === 'red', null, { timeout: 3000 })
    assert.deepEqual(await page.evaluate(() => saves.map(s => s.value)), ['blue','red','blue','red'])
    await page.selectOption('select','blue')
    await page.evaluate(() => { document.querySelector('form').onreset = e => e.preventDefault() })
    await page.getByText('Reset').click()
    await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 20)))
    assert.deepEqual(await page.evaluate(() => [owner.groups[0].value, saves.length, saves.at(-1).signal.aborted]), ['blue',5,false])
    await page.evaluate(async () => {
      const menu = document.querySelector('select')
      menu.form.onreset = null
      menu.add(new Option('green'))
      const green = document.createElement('button')
      green.dataset.key = 'green'
      document.querySelector('pr-grid').append(green)
      await new Promise(resolve => setTimeout(resolve))
      owner.restore('color', 'green')
      if (owner.groups[0].value !== 'green') throw Error('Failed to restore newly added green')
      menu.options[0].defaultSelected = true
      menu.options[0].disabled = true
      menu.form.reset()
    })
    await page.waitForFunction(() => owner.groups[0].value === 'blue', null, { timeout: 3000 })
    await page.evaluate(() => owner.destroy())

    // The active pager button can disable itself. Keep a keyboard user on
    // the remaining button, unless the page already chose a destination.
    await page.evaluate(async () => {
      const root = document.querySelector('main')
      root.innerHTML = '<pr-sequence><button id="before">Back</button><button id="after">Next</button></pr-sequence>' +
        '<button id="elsewhere">Return to shelf</button>'
      const pages = root.querySelector('pr-sequence')
      pages.options = { items: [1, 2], previous: pages.firstElementChild, next: pages.lastElementChild }
      await new Promise(resolve => setTimeout(resolve))
    })
    const focused = () => page.evaluate(() => document.activeElement.id)
    await page.press('#after', 'Space')
    assert.equal(await focused(), 'before')
    await page.press('#before', 'Enter')
    assert.equal(await focused(), 'after')
    await page.evaluate(() => {
      const pages = document.querySelector('pr-sequence')
      pages.addEventListener('pr-change', () => document.querySelector('#elsewhere').focus(), { once: true })
    })
    await page.press('#after', 'Enter')
    assert.equal(await focused(), 'elsewhere')
    await page.evaluate(() => document.querySelector('pr-sequence').controller.reset())
    assert.equal(await focused(), 'elsewhere')

    // A listener on a real button outside the custom element can call select
    // before the link hears the original choice. Check actual user input here.
    await page.evaluate(async () => {
      const root = document.querySelector('main')
      root.innerHTML = '<pr-sequence></pr-sequence><button id="next">Next</button>' +
        '<pr-connected style="display:block;width:480px"></pr-connected><nav id="directory"><button data-key="a">A</button><button data-key="b">B</button></nav>' +
        '<pr-picker><button data-key="a">A</button><button data-key="b">B</button></pr-picker>' +
        '<select><option>a</option><option>b</option></select>'
      const steps = root.querySelector('pr-sequence')
      const picker = root.querySelector('pr-picker')
      const map = root.querySelector('pr-connected')
      const menu = root.querySelector('select')
      window.saves = []
      // Explicit links may mount before options are assigned.
      window.group = Playroom.linkControls({ k: [steps, picker, map, menu] }, {
        onChange: value => saves.push(value.k),
      })
      steps.options = { items: ['a','b'], next: root.querySelector('#next'),
        change: key => picker.controller?.selectKey(key) }
      map.options = {
        directory: { root: root.querySelector('#directory') },
        activate: key => map.controller.select(key),
        project: { format: 'playroom-connected', version: 1, title: 'Bay', parameter: 'Day',
          value: 0, wide: { width: 480, height: 180, layers: ['a','b'].map((key, i) =>
            ({ type: 'control', key, label: key, x: 80 + i * 160, y: 90, width: 90, height: 70 })) } },
      }
    })
    await page.locator('#next').click({ timeout: 3000 })
    assert.deepEqual(await page.evaluate(() => saves), ['b'])
    await page.locator('#directory [data-key=a]').click({ timeout: 3000 })
    assert.deepEqual(await page.evaluate(() => saves), ['b','a'])
    assert.deepEqual(await page.evaluate(() => {
      const picker = document.querySelector('pr-picker')
      const old = picker.controller
      picker.refresh()
      picker.controller.select(1)
      old.select(0)
      const result = [group.value.k, picker.controller.index, saves]
      group.destroy()
      return result
    }), ['b', 1, ['b','a']])

    await page.evaluate(async () => {
      const root = document.querySelector('main')
      const marks = '<pr-picker><button data-key="a">A</button><button data-key="b">B</button></pr-picker>'
      root.innerHTML = marks + marks
      const [one, two] = root.querySelectorAll('pr-picker')
      one.options = { change: (i, button) => two.controller.selectKey(button.dataset.key) }
      await new Promise(resolve => setTimeout(resolve))
      saves.length = 0
      window.group = Playroom.linkControls({ x: one, y: two }, {
        onChange: (_, detail) => { window.work = detail.signal; saves.push(detail.changed) },
      })
    })
    await page.locator('pr-picker [data-key=b]').first().click()
    await page.waitForFunction(() => group.value.y === 'b', null, { timeout: 3000 })
    assert.deepEqual(await page.evaluate(() => [group.value, saves, work.aborted]), [{ x: 'b', y: 'b' }, [['x']],false])
    await page.evaluate(() => group.destroy())
    // A browser can run microtasks between listeners on the same trusted
    // click. Test both reset paths without using HTMLElement.click().
    for (const auto of [false, true]) {
      await page.evaluate(async auto => {
        const root = document.querySelector('main')
        root.innerHTML = '<form><select data-pr-link="n"><option>a</option><option>b</option></select>' +
          '<button type="reset">Reset</button></form>' +
          '<pr-picker data-pr-link="n"><button data-key="a">A</button><button data-key="b">B</button></pr-picker>'
        await new Promise(resolve => setTimeout(resolve))
        saves.length = 0
        const picker = root.querySelector('pr-picker')
        const menu = root.querySelector('select')
        menu.form.onreset = () => picker.controller.select(0)
        window.group = auto ? Playroom.autoLinks(root, { onChange: d => saves.push(d.value) })
          : Playroom.linkControls({ n: [picker,menu] }, { onChange: v => saves.push(v.n) })
      }, auto)
      await page.selectOption('select', 'b')
      await page.getByText('Reset').click()
      await page.waitForFunction(() => saves.length >= 2, null, { timeout: 3000 })
      for (const event of ['onclick', 'onreset']) {
        await page.evaluate(event => {
          const form = document.querySelector('form')
          const button = form.querySelector('button')
          form.onreset = button.onclick = null
          const target = event === 'onclick' ? button : form
          target[event] = () => document.querySelector('pr-picker').controller.select(1)
        }, event)
        await page.getByText('Reset').click()
        assert.deepEqual(await page.evaluate(async () => {
          await new Promise(resolve => setTimeout(resolve, 20))
          return [document.querySelector('pr-picker').controller.index, saves.length]
        }), [0,2])
      }
      await page.selectOption('select', 'b')
      await page.evaluate(() => {
        document.querySelector('form').onreset = event => event.preventDefault()
      })
      await page.getByText('Reset').click()
      assert.deepEqual(await page.evaluate(async () => {
        await new Promise(resolve => setTimeout(resolve, 20))
        const value = [saves, document.querySelector('select').value, document.querySelector('pr-picker').controller.index]
        group.destroy()
        return value
      }), [['b','a','b'],'b',1])
    }
    assert.deepEqual(await page.evaluate(async () => {
      const root = document.querySelector('main')
      const picker = root.querySelector('pr-picker')
      const links = Playroom.autoLinks(root)
      picker.refresh()
      picker.controller.select(0)
      await new Promise(resolve => setTimeout(resolve))
      const result = [links.groups[0].value, picker.controller.index, root.querySelector('select').value]
      links.destroy()
      return result
    }), ['a',0,'a'])
    for (const auto of [false, true]) {
      await page.evaluate(auto => {
        const root = document.querySelector('main')
        const picker = root.querySelector('pr-picker')
        const menu = root.querySelector('select')
        menu.onchange = () => {
          menu.dispatchEvent(new Event('input', { bubbles: true }))
          picker.controller.selectKey(menu.value)
        }
        saves.length = 0
        function record(signal) {
          saves.push(signal)
          picker.controller.select(0)
          picker.controller.select(1)
        }
        window.group = auto ? Playroom.autoLinks(root, { onChange: d => record(d.signal) })
          : Playroom.linkControls({ n: [picker,menu] }, { onChange: (_,d) => record(d.signal) })
      }, auto)
      await page.selectOption('select','b')
      assert.deepEqual(await page.evaluate(async () => {
        await new Promise(resolve => setTimeout(resolve, 20))
        const result = [document.querySelector('pr-picker').controller.index, document.querySelector('select').value,
          saves.map(signal => signal.aborted)]
        group.destroy()
        document.querySelector('select').value = 'a'
        return result
      }), [1,'b',[false]])
    }
    // An adoption across documents must rebind even within the same task.
    assert.deepEqual(await page.evaluate(async () => {
      const picker = document.querySelector('pr-picker')
      const controller = picker.controller
      const frame = document.body.appendChild(document.createElement('iframe'))
      let mounts = 0
      picker.addEventListener('pr-ready', () => mounts++)
      frame.contentDocument.body.appendChild(picker)
      await new Promise(resolve => setTimeout(resolve))
      return [mounts, !!picker.controller, picker.controller !== controller]
    }), [1, true, true])
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'joint redraws, nested helper ownership, input and reorder passed')
  } finally {
    await browser.close()
  }
}
