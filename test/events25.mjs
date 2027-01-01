// The contract in docs/events.md, for every interactive element and both linking helpers.
// pr-change is the visitor choosing something new. pr-update goes with every `change` call.
import { chromium, firefox, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createFixtures } from './web-components/fixtures.mjs'

const engine = process.argv.includes('--webkit')
  ? webkit
  : process.argv.includes('--firefox')
    ? firefox
    : chromium
const pkg = process.env.PLAYROOM_THEME || process.cwd()
const url = (file) => pathToFileURL(resolve(file.startsWith('dist/') ? pkg : '.', file)).href
const { elements } = JSON.parse(readFileSync(resolve(pkg, 'catalog.json'), 'utf8'))
const bound = Object.fromEntries(Object.entries(elements).filter(([, spec]) => spec.binding))
const styles = ['playroom', 'studio', 'art', 'collection', 'activities', 'direction',
  'composition', 'stage', 'world', 'connected', 'scene']
  .map((name) => url('dist/' + name + '.css'))

// Elements that draw, and so report pr-update, as soon as they mount.
const drawsOnMount = ['activity', 'catalog', 'composition', 'connected', 'direction', 'fit-screen',
  'inspector', 'pages', 'route', 'routes', 'scene-dial', 'sequence', 'split', 'tabs']

const failures = []
function expect(label, actual, wanted) {
  try {
    assert.deepStrictEqual(actual, wanted)
  } catch {
    failures.push((label + ': expected ' + JSON.stringify(wanted) + ', got ' + JSON.stringify(actual)).slice(0, 220))
  }
}

const browser = await engine.launch()
async function open(scripts = ['dist/elements.js']) {
  const page = await browser.newPage({ viewport: { width: 970, height: 820 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(5000)
  page.errors = []
  page.on('pageerror', (error) => page.errors.push(error.message))
  await page.goto(url('example.html'))
  // Keep the navigated document. Reopening it with setContent breaks native
  // mouse capture in Linux Chromium, even on a plain div with no Playroom code.
  await page.evaluate(() => {
    document.head.replaceChildren()
    document.body = document.createElement('body')
  })
  await Promise.all(styles.map(url => page.addStyleTag({ url })))
  for (const file of scripts) await page.addScriptTag({ url: url(file) })
  await page.evaluate(() => {
    window.tick = () => new Promise((done) => setTimeout(done, 40))
  })
  return page
}

async function perElement() {
  const page = await open([])
  await page.evaluate(({ factory, elements }) => {
    const hosts = Function('return (' + factory + ')')()({ elements, kind: 'valid', preset: 'midnight' })
    const add = (name = 'button') => document.createElement(name)
    const host = (id) => document.querySelector('pr-' + id)
    const button = (text) => Object.assign(add(), { type: 'button', textContent: text })
    host('sequence').replaceChildren(button('Previous'), button('Next'))
    host('match').innerHTML = '<button data-pair="a">One</button><button data-pair="b">Odd</button><button data-pair="a">Twin</button>'
    host('routes').innerHTML = '<nav class="pr-nav"><a href="#home">Home</a><a href="#about">About</a></nav>' +
      '<div data-page="home">Home</div><div data-page="about">About</div>'
    host('viewer').querySelector('dialog').insertAdjacentHTML('beforeend', '<button data-view="next">Next</button>')
    const form = add('form')
    form.innerHTML = '<input type="search" aria-label="Filter"><button type="reset">Clear</button>'
    document.body.append(form)
    const layer = (key, x) => ({ type: 'control', key, label: key, x, y: 40, width: 72, height: 54 })
    const extra = {
      activity: (h) => ({ start: h.querySelector('button') }),
      catalog: () => ({ items: [{ id: 'a', name: 'One' }, { id: 'b', name: 'Two' }], search: form.firstChild }),
      connected: () => ({ project: { title: 'Map', format: 'playroom-connected', version: 1,
        parameter: 'Time', value: 0, wide: { width: 800, height: 500, layers: [layer('a', 40), layer('b', 300)] } } }),
      route: (h) => {
        const reset = Object.assign(button('Reset'), { id: 'restart' })
        h.after(reset) // The button stays behind when the move test takes the route.
        return { reset }
      },
      sequence: (h) => ({ items: ['First', 'Second', 'Third'], previous: h.firstChild, next: h.lastChild }),
    }
    window.tags = hosts
    window.log = {}
    window.seen = (h) => log[h.localName.slice(3)]
    window.clear = () => {
      for (const entry of Object.values(log)) Object.assign(entry, { change: [], update: 0, ready: 0, callback: 0 })
    }
    for (const h of hosts) {
      const id = h.localName.slice(3)
      log[id] = { change: [], update: 0, ready: 0, callback: 0 }
      h.options = { ...h.options, ...extra[id]?.(h), change: () => log[id].callback++ }
      h.addEventListener('pr-change', (e) => e.target === h && log[id].change.push(e.detail.value))
      h.addEventListener('pr-update', (e) => e.target === h && log[id].update++)
      h.addEventListener('pr-ready', (e) => e.target === h && log[id].ready++)
    }
    const thread = host('thread')
    const board = add('div')
    board.dataset.prRoot = ''
    board.setAttribute('data-arranged', '')
    board.append(...thread.children)
    thread.append(board)
    host('viewport').style.height = '220px'
    host('viewer').querySelector('iframe').parentElement.style.height = '220px'
  }, { factory: String(createFixtures), elements: bound })
  await page.addScriptTag({ url: url('dist/elements.js') })
  await page.evaluate(async () => {
    await tick()
    await tick()
  })

  const mounted = await page.evaluate(() => tags.map((h) => [h.localName.slice(3), seen(h).change, seen(h).update, !!h.controller]))
  expect('element count', mounted.length, 40)
  for (const [id, change, update, ready] of mounted) {
    expect(id + ' mounts', ready, true)
    expect(id + ' pr-change on mount', change, [])
    expect(id + ' pr-update on mount', update, drawsOnMount.includes(id) ? 1 : 0)
  }

  const moved = await page.evaluate(async () => {
    const results = []
    for (const h of tags) {
      clear()
      const before = h.controller
      document.querySelector('aside').append(h)
      await tick()
      results.push([h.localName.slice(3), { kept: h.controller === before, ...seen(h) }])
    }
    return results
  })
  for (const [id, result] of moved)
    expect(id + ' move', result, { kept: true, change: [], update: 0, ready: 0, callback: 0 })

  // Every programmatic method an element offers. None of them is the visitor.
  const coded = await page.evaluate(async () => {
    const dialog = (h) => h.querySelector('dialog')
    const calls = {
      activity: (c) => { c.start(); c.pause(); c.resume(); c.finish(); c.reset() },
      catalog: (c) => { c.update({ query: 'one' }); c.reset(); c.replace([{ id: 'c', name: 'Three' }]); c.replace([{ id: 'a', name: 'One' }, { id: 'b', name: 'Two' }]) },
      command: (c, h) => { c.open(); dialog(h).close() },
      composition: (c, h) => { h.style.width = '320px'; c.refresh() },
      connect: (c) => c.refresh(),
      connected: (c) => { c.select('b'); c.set(50); c.refresh() },
      dialog: (c) => { c.open(); c.close() },
      direction: (c) => c.refresh(),
      drawer: (c) => { c.show('Mail', 'A letter'); c.close() },
      favorite: (c) => c.toggle(),
      'fit-screen': (c) => { c.set(false); c.refresh() },
      guide: (c) => c.say('Hello'),
      inspector: (c) => { c.select(1); c.select(0) },
      match: (c) => c.reset(),
      movable: (c) => { c.place(10, 10); c.reset() },
      pages: (c) => { c.select(1); c.select(0) },
      path: (c) => { c.select(1) },
      pattern: (c) => c.play(),
      picker: (c) => { c.select(1); c.selectKey('missing') },
      place: (c) => { c.move(30, 40); c.stack.undo(); c.stack.redo(); c.stack.reset() },
      question: (c, h) => { c.open(); dialog(h).close() },
      route: (c) => c.reset(),
      routes: () => { location.hash = 'about' },
      'scene-dial': (c) => { c.select(1); c.select(0) },
      sequence: (c) => { c.select(1); c.next(); c.previous(); c.reset() },
      split: (c) => c.set(40),
      tabs: (c) => { c.select(1); c.select(0) },
      thread: (c) => c.refresh(),
      toast: (c) => c.push('Saved'),
      viewer: (c, h) => { c.select(0); dialog(h).close() },
      viewport: (c) => c.fit(320, 180),
    }
    const results = []
    for (const h of tags) {
      const id = h.localName.slice(3)
      clear()
      calls[id]?.(h.controller, h)
      await tick()
      results.push([id, seen(h).change, seen(h).update])
    }
    return results
  })
  const drawsFromCode = ['activity', 'catalog', 'connected', 'favorite', 'inspector', 'pages', 'path',
    'route', 'routes', 'scene-dial', 'sequence', 'split', 'tabs', 'viewer']
  for (const [id, change, update] of coded) {
    expect(id + ' pr-change from code', change, [])
    if (drawsFromCode.includes(id)) expect(id + ' pr-update from code', update > 0, true)
  }

  // One visitor action each. `steps` run in order, then the element's pr-change values are compared.
  const act = async (id, steps, wanted) => {
    await page.evaluate(() => clear())
    for (const step of [steps].flat()) {
      await page.evaluate(step).catch((error) => {
        throw new Error(id + ': ' + String(step).slice(0, 80) + ' ' + error.message.split('\n')[0])
      })
      await page.evaluate(() => tick())
    }
    const got = await page.evaluate((id) => log[id].change, id)
    expect(id + ' pr-change ' + String(steps).replace(/\s+/g, ' ').slice(0, 90), got, wanted)
  }
  const click = (selector) => 'document.querySelector(' + JSON.stringify(selector) + ').click()'
  const key = (selector, name) => 'document.querySelector(' + JSON.stringify(selector) +
    ').dispatchEvent(new KeyboardEvent("keydown", { key: "' + name + '", bubbles: true }))'

  await act('activity', click('pr-activity button'), ['playing'])
  await page.evaluate(() => document.querySelector('pr-activity').controller.reset())
  await act('atlas', click('pr-atlas button'), [0])
  await act('atlas', click('pr-atlas button'), [0]) // A pin has no selected state.
  const search = page.locator('input[aria-label=Filter]')
  await page.evaluate(() => clear())
  await search.fill('two')
  await search.fill('tw')
  expect('catalog typing', await page.evaluate(() => log.catalog.change.map((rows) => rows.map((row) => row.id))), [['b']])
  await page.evaluate(() => clear())
  await page.click('button[type=reset]')
  await page.evaluate(() => tick())
  expect('catalog reset button', await page.evaluate(() => log.catalog.change.length), 1)

  await page.evaluate(() => document.querySelector('pr-connected').controller.select('b'))
  await page.evaluate(() => clear())
  await page.evaluate(() => document.querySelector('pr-connected [data-key=b]').click())
  await page.evaluate(() => tick())
  expect('connected same place', await page.evaluate(() => log.connected.change.length), 0)
  await page.evaluate(() => document.querySelector('pr-connected [data-key=a]').click())
  await page.evaluate(() => tick())
  expect('connected other place', await page.evaluate(() => log.connected.change.map((r) => r.selected)), ['a'])
  await page.evaluate(() => clear())
  await page.setViewportSize({ width: 700, height: 820 })
  await page.evaluate(() => tick())
  await page.evaluate(() => tick())
  expect('connected resize', await page.evaluate(() => [log.connected.change.length, log.connected.update > 0]), [0, true])
  expect('layout reports on resize', await page.evaluate(() =>
    ['composition', 'direction', 'fit-screen'].map((id) => log[id].change.length)), [0, 0, 0])
  await page.setViewportSize({ width: 970, height: 820 })

  await act('favorite', click('pr-favorite button'), [false]) // The code toggle left it pressed.
  await act('inspector', click('pr-inspector button:last-child'), [1])
  await act('inspector', click('pr-inspector button:last-child'), [])
  await act('match', [click('pr-match button:nth-child(1)'), click('pr-match button:nth-child(2)')], [])
  await page.evaluate(() => {
    const board = document.querySelector('pr-match')
    window.pairs = []
    board.addEventListener('pr-change', (e) => pairs.push(e.detail.args[2]))
  })
  await page.evaluate(() => document.querySelector('pr-match button:nth-child(1)').click())
  await page.evaluate(() => document.querySelector('pr-match button:nth-child(3)').click())
  expect('match new pair', await page.evaluate(() => pairs), [true])
  await act('pages', click('pr-pages [data-next]'), [1])
  await act('path', click('pr-path button:first-child'), [0])
  await act('path', click('pr-path button:first-child'), [])
  await page.evaluate(() => document.querySelector('pr-picker').controller.select(1))
  await act('picker', click('pr-picker button:first-child'), [0])
  await act('picker', click('pr-picker button:first-child'), [])
  expect('picker repeat still calls change', await page.evaluate(() => log.picker.callback), 1)
  await page.evaluate(() => clear())
  await page.evaluate(() => document.querySelector('pr-place').options.items[0].click())
  expect('place sticker', await page.evaluate(() => log.place.change.length), 1)
  await act('route', click('pr-route [data-key=a]'), [1])
  await act('route', click('pr-route [data-key=a]'), []) // Wrong stop. Nothing advanced.
  await act('route', click('#restart'), [0])
  await act('route', click('#restart'), [])
  await page.evaluate(() => { location.hash = 'home' })
  await page.evaluate(() => tick())
  await act('routes', click('pr-routes a[href="#about"]'), [])
  await page.evaluate(() => document.querySelector('pr-scene-dial').controller.select(0))
  await act('scene-dial', click('pr-scene-dial button:last-child'), [1])
  await act('scene-dial', click('pr-scene-dial button:last-child'), [])
  await act('scene-dial', key('pr-scene-dial button:last-child', 'ArrowRight'), [0])
  await act('sequence', click('pr-sequence button:last-child'), ['Second'])
  await act('sequence', click('pr-sequence button:first-child'), ['First'])
  await act('split', key('pr-split [role=separator]', 'ArrowRight'), [42])
  await page.evaluate(() => document.querySelector('pr-split').controller.set(62))
  await act('split', key('pr-split [role=separator]', 'ArrowRight'), [])
  await act('tabs', click('pr-tabs [role=tab]:last-child'), [1])
  await act('tabs', click('pr-tabs [role=tab]:last-child'), [])
  await act('tabs', key('pr-tabs [role=tab]:last-child', 'ArrowLeft'), [0])

  // The viewer: code opens it, the visitor moves through it and closes it.
  await page.evaluate(() => {
    const viewer = document.querySelector('pr-viewer')
    viewer.options = { items: [{ name: 'Home' }, { name: 'Away' }], url: () => 'about:blank', change: () => {} }
    return tick()
  })
  const openViewer = async () => {
    await page.evaluate(() => document.querySelector('pr-viewer').controller.select(0))
    await page.evaluate(() => { clear() })
  }
  await openViewer()
  await act('viewer', click('pr-viewer [data-view=next]'), [{ name: 'Away' }])
  await act('viewer', click('pr-viewer [data-view=close]'), [null])
  await openViewer()
  await page.keyboard.press('Escape')
  await page.evaluate(() => tick())
  expect('viewer Escape', await page.evaluate(() => log.viewer.change), [null])

  // Everything else never emits pr-change, whatever the visitor does.
  await page.evaluate(() => clear())
  await page.evaluate(async () => {
    const press = (selector) => document.querySelector(selector)?.click()
    press('pr-actions button')
    document.querySelector('pr-command').controller.open()
    press('pr-command [data-command]')
    press('pr-data th button')
    press('pr-dialog button')
    document.querySelector('pr-directory').options.toggle.click()
    document.querySelector('pr-drawer').controller.show('Mail', 'A letter')
    press('pr-drawer button')
    document.querySelector('pr-grid button').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    document.querySelector('pr-movable').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    document.querySelector('pr-question').controller.open()
    press('pr-question [data-correct]')
    press('pr-storyboard button')
    await tick()
    for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close()
  })
  const silent = await page.evaluate(() => ['actions', 'arch', 'command', 'connect', 'data', 'dialog',
    'directory', 'drawer', 'grid', 'guide', 'movable', 'pattern', 'picture', 'question', 'scene',
    'storyboard', 'thread', 'toast', 'viewport'].filter((id) => log[id].change.length))
  expect('elements without pr-change', silent, [])

  // Redraws and rebinds are not choices.
  const redraw = await page.evaluate(async () => {
    const tabs = document.querySelector('pr-tabs')
    const picker = document.querySelector('pr-picker')
    const sequence = document.querySelector('pr-sequence')
    clear()
    tabs.setAttribute('active', '1')
    picker.innerHTML = '<button type="button">Three</button><button type="button">Four</button>'
    sequence.options = { ...sequence.options, initial: 2 }
    await tick()
    return [log.tabs.change, log.picker.change, log.sequence.change, sequence.controller.index]
  })
  expect('rebinds and redraws', redraw, [[], [], [], 2])

  // Removal still tears down, and a later return mounts afresh.
  const removal = await page.evaluate(async () => {
    const tabs = document.querySelector('pr-tabs')
    const first = tabs.controller
    clear()
    tabs.remove()
    const gone = [tabs.controller === undefined, tabs.control === undefined]
    await tick()
    document.querySelector('main').append(tabs)
    await tick()
    return [...gone, tabs.controller !== first, log.tabs.ready, log.tabs.change.length]
  })
  expect('removal and return', removal, [true, true, true, 1, 0])

  // Options set while an element is out of the page still apply after a move.
  const swapped = await page.evaluate(async () => {
    const sequence = document.querySelector('pr-sequence')
    sequence.remove()
    sequence.options = { ...sequence.options, initial: 1 }
    document.querySelector('main').append(sequence)
    await tick()
    return sequence.controller.index
  })
  expect('options set mid-move', swapped, 1)

  // Removed by its own first change: it never becomes ready. A click right after remove() is silent.
  const gone = await page.evaluate(async () => {
    const steps = document.createElement('pr-sequence')
    let ready = 0
    steps.addEventListener('pr-ready', () => ready++)
    steps.options = { items: ['a', 'b'], change: () => steps.remove() }
    document.body.append(steps)
    await tick()
    const favorite = document.querySelector('pr-favorite')
    const button = favorite.querySelector('button')
    clear()
    favorite.remove()
    button.click()
    const heard = [log.favorite.callback, log.favorite.change.length, log.favorite.update]
    document.querySelector('main').append(favorite)
    await tick()
    return [ready, !!steps.controller, heard]
  })
  expect('removed elements', gone, [0, false, [0, 0, 0]])

  // A modal loses its backdrop when it moves, so an open one still closes.
  const modal = await page.evaluate(async () => {
    const dialog = document.querySelector('pr-dialog')
    dialog.controller.open()
    document.querySelector('aside').append(dialog)
    await tick()
    return [dialog.querySelector('dialog').open, !!dialog.controller]
  })
  expect('moved open dialog', modal, [false, true])

  // A movable panel measures the parent it is in now.
  const bounds = await page.evaluate(async () => {
    const host = document.querySelector('pr-movable')
    const box = document.createElement('div')
    box.style.cssText = 'position:relative;width:300px;height:200px'
    document.body.append(box)
    box.append(host)
    await tick()
    const panel = host.control
    panel.style.cssText += ';position:absolute;width:50px;height:50px'
    host.controller.place(1000, 1000)
    const parent = panel.parentElement
    return [
      [parseFloat(panel.style.left), parseFloat(panel.style.top)],
      [parent.clientWidth - panel.offsetWidth, parent.clientHeight - panel.offsetHeight],
    ]
  })
  expect('moved movable bounds', bounds[0], bounds[1])
  expect('page errors', page.errors, [])
  await page.close()
}

// The long fixture above can scroll between measuring the separator and
// pressing it. Give this real pointer gesture a stable, visible pane of its own.
async function splitDrag() {
  const page = await open()
  await page.evaluate(() => {
    document.body.dataset.playroom = 'midnight'
    document.body.innerHTML = '<pr-split class="pr-split" style="width:600px;height:160px">' +
      '<div>Left</div><div role="separator" tabindex="0"></div><div>Right</div></pr-split>'
  })
  const pane = page.locator('pr-split')
  const grip = pane.getByRole('separator')
  await page.waitForFunction(() => !!document.querySelector('pr-split').controller)
  await pane.evaluate(split => {
    split.controller.set(35)
    window.drag = { updates: 0, choices: [], captured: false }
    split.addEventListener('pr-update', () => drag.updates++)
    split.addEventListener('pr-change', e => drag.choices.push(e.detail.value))
    split.addEventListener('pointerdown', e => { drag.captured = e.target.hasPointerCapture(e.pointerId) })
  })
  await grip.hover()
  await page.mouse.down()
  expect('split captured the pointer', await page.evaluate(() => drag.captured), true)
  const box = await pane.boundingBox()
  for (const percent of [0.4, 0.45, 0.5])
    await page.mouse.move(box.x + box.width * percent, box.y + box.height / 2)
  expect('split while dragging', await page.evaluate(() => [drag.choices.length, drag.updates > 1]), [0, true])
  await page.mouse.up()
  expect('split on release', await page.evaluate(() => drag.choices), [50])
  expect('split page errors', page.errors, [])
  await page.close()
}

const buttons = ['a', 'b', 'c'].map((k) => '<button type="button" data-key="' + k + '">' + k + '</button>').join('')
const menu = '<option>a</option><option>b</option><option>c</option>'

async function automaticLinks() {
  const page = await open(['dist/elements.js', 'dist/auto-links.js'])
  const result = await page.evaluate(async ({ buttons, choices }) => {
    document.body.innerHTML = '<main><pr-picker id="pick" data-pr-link="n">' + buttons + '</pr-picker>' +
      '<select id="menu" data-pr-link="n">' + choices + '</select><output data-pr-output="n"></output></main><aside></aside>'
    const heard = [], renders = []
    const owner = Playroom.autoLinks(document, {
      onChange: (d) => heard.push('onChange ' + d.previous + '>' + d.value),
      render: ({ value, source }) => renders.push(value + ':' + (source?.id ?? null)),
    })
    await tick()
    const parent = document.querySelector('main')
    parent.addEventListener('pr-link-change', (e) => heard.push('parent ' + e.detail.value))
    Playroom.onHost(pick, 'pr-link-change', (d) => heard.push('picker ' + d.value + ' from ' + d.source.id))
    Playroom.onHost(menu, 'pr-link-change', (d) => heard.push('menu ' + d.value + ' from ' + d.source.id))
    pick.addEventListener('pr-change', () => heard.push('pr-change, menu ' + document.getElementById('menu').value))
    const out = {}
    const step = async (name, run) => {
      heard.splice(0)
      renders.splice(0)
      run()
      await tick()
      const select = document.getElementById('menu')
      out[name] = { menu: select.value, output: document.querySelector('output').value,
        picker: pick.controller.index, heard: [...heard], renders: [...renders] }
    }
    const select = document.getElementById('menu')
    await step('code', () => pick.controller.select(1))
    await step('codeKey', () => pick.controller.selectKey('c'))
    await step('press', () => pick.querySelector('[data-key=a]').click())
    await step('again', () => pick.querySelector('[data-key=a]').click())
    await step('menu', () => { select.value = 'b'; select.dispatchEvent(new Event('change', { bubbles: true })) })
    await step('move', () => document.querySelector('aside').before(pick))
    owner.destroy()
    return out
  }, { buttons, choices: menu })
  // The group is still painting inside onChange. A select there moves it right after.
  const redirected = await page.evaluate(async () => {
    const host = document.getElementById('pick')
    const owner = Playroom.autoLinks(document, {
      onChange: (d) => d.value === 'a' && host.controller.select(2),
    })
    await tick()
    host.querySelector('[data-key=a]').click()
    await tick()
    const out = [host.controller.index, document.getElementById('menu').value]
    owner.destroy()
    return out
  })
  expect('select inside onChange', redirected, [2, 'c'])
  expect('autoLinks code select', result.code, { menu: 'b', output: 'b', picker: 1, heard: [], renders: ['b:null'] })
  expect('autoLinks selectKey', result.codeKey, { menu: 'c', output: 'c', picker: 2, heard: [], renders: ['c:null'] })
  expect('autoLinks press', result.press, { menu: 'a', output: 'a', picker: 0, renders: ['a:pick'],
    heard: ['picker a from pick', 'parent a', 'menu a from pick', 'onChange c>a', 'pr-change, menu a'] })
  expect('autoLinks repeat press', result.again, { menu: 'a', output: 'a', picker: 0, heard: [], renders: ['a:pick'] })
  expect('autoLinks menu choice', result.menu, { menu: 'b', output: 'b', picker: 1, renders: ['b:menu'],
    heard: ['menu b from menu', 'parent b', 'picker b from menu', 'onChange a>b'] })
  expect('autoLinks move', { ...result.move, renders: [] }, { menu: 'b', output: 'b', picker: 1, heard: [], renders: [] })
  expect('autoLinks page errors', page.errors, [])
  await page.close()
}

async function explicitLinks() {
  const page = await open(['dist/elements.js', 'dist/links.js'])
  const result = await page.evaluate(async ({ buttons }) => {
    const layer = (key, x) => ({ type: 'control', key, label: key, x, y: 40, width: 72, height: 54 })
    document.body.innerHTML = '<pr-picker id="pick">' + buttons + '</pr-picker>' +
      '<pr-sequence id="steps"><button type="button">Back</button><button type="button">Next</button></pr-sequence>' +
      '<pr-tabs id="tabs" role="tablist">' + ['a', 'b', 'c'].map((k) =>
        '<button role="tab" data-key="' + k + '" aria-controls="panel-' + k + '">' + k + '</button>').join('') + '</pr-tabs>' +
      ['a', 'b', 'c'].map((k) => '<div role="tabpanel" id="panel-' + k + '">' + k + '</div>').join('') +
      '<div style="width:800px"><pr-connected id="map"></pr-connected></div><aside></aside>'
    const heard = [], drawn = []
    steps.options = { items: ['a', 'b', 'c'], previous: steps.firstElementChild, next: steps.lastElementChild,
      change: (value) => drawn.push(value) }
    map.options = { project: { title: 'Map', format: 'playroom-connected', version: 1, parameter: 'Time',
      value: 0, wide: { width: 800, height: 500, layers: [layer('a', 40), layer('b', 300), layer('c', 560)] } } }
    await tick()
    for (const host of [pick, steps, tabs, map])
      host.addEventListener('pr-change', () => heard.push('pr-change ' + host.id))
    const radio = Playroom.linkControls({ n: [pick, steps, tabs, map] }, {
      hash: 'trail',
      onChange: (value) => heard.push('onChange ' + value.n),
    })
    await tick()
    const out = {}
    const step = async (name, run) => {
      heard.splice(0)
      drawn.splice(0)
      run()
      await tick()
      out[name] = { value: radio.value.n, picker: pick.controller.index, steps: steps.controller.index,
        tab: tabs.querySelector('[aria-selected=true]').dataset.key, map: map.controller.report.selected,
        hash: location.hash, heard: [...heard], drawn: [...drawn] }
    }
    await step('sequence', () => steps.controller.select(1))
    await step('tabs', () => tabs.controller.select(2))
    await step('map', () => map.controller.select('a'))
    await step('picker', () => pick.controller.select(1))
    await step('clear', () => pick.controller.select(-1))
    await step('silentTab', () => tabs.controller.select(0, { silent: true }))
    await step('silentSeq', () => steps.controller.select(1, { silent: true }))
    await step('press', () => map.querySelector('[data-key=c]').click())
    await step('next', () => steps.firstElementChild.click())
    await step('move', () => document.querySelector('aside').append(steps))
    radio.destroy()
    return out
  }, { buttons })
  const all = (key, index, extra) => ({ value: key, picker: index, steps: index, tab: key, map: key, ...extra })
  // Nothing from code reaches onChange, pr-change or the address.
  expect('linkControls sequence select', result.sequence, all('b', 1, { hash: '', heard: [], drawn: ['b'] }))
  expect('linkControls tabs select', result.tabs, all('c', 2, { hash: '', heard: [], drawn: [] }))
  expect('linkControls map select', result.map, all('a', 0, { hash: '', heard: [], drawn: [] }))
  expect('linkControls picker select', result.picker, all('b', 1, { hash: '', heard: [], drawn: [] }))
  expect('linked picker requires a shared key', result.clear, all('b', 1, { hash: '', heard: [], drawn: [] }))
  expect('silent tab moves group', result.silentTab, all('a', 0, { hash: '', heard: [], drawn: [] }))
  expect('silent sequence moves group', result.silentSeq, all('b', 1, { hash: '', heard: [], drawn: [] }))
  expect('linkControls map press', result.press,
    all('c', 2, { hash: '#trail/c', heard: ['onChange c', 'pr-change map'], drawn: [] }))
  expect('linkControls previous button', result.next,
    // A listener added before the link hears pr-change first, as it did in 0.24.
    all('b', 1, { hash: '#trail/b', heard: ['pr-change steps', 'onChange b'], drawn: ['b'] }))
  expect('linkControls moved sequence', result.move, all('b', 1, { hash: '#trail/b', heard: [], drawn: [] }))
  expect('linkControls page errors', page.errors, [])
  await page.close()
}

try {
  for (const run of [perElement, splitDrag, automaticLinks, explicitLinks]) {
    try {
      await run()
    } catch (error) {
      failures.push(run.name + ' crashed: ' + error.message.split('\n')[0])
    }
  }
} finally {
  await browser.close()
}
assert.equal(failures.length, 0, '\n' + failures.join('\n'))
console.log('Change events follow docs/events.md in ' + engine.name() + '.')
