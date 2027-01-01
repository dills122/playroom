// A lone click should reach exactly one choice or command, even across redraws.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium, firefox, webkit } from 'playwright'
const pkg = process.env.PLAYROOM_CONSUMER
  ? resolve(process.env.PLAYROOM_CONSUMER, 'node_modules/playroom-theme')
  : process.cwd()

for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    for (const test of [
      ownership, worlds, remount, scene, held, nested, staged, omitted,
      late, newer, moved, follows, outside, settled, unheard, forgotten,
    ]) {
      const page = await browser.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.setDefaultTimeout(5000)
      await page.setContent('<main></main>')
      for (const file of ['elements', 'auto-links', 'links', 'worlds', 'scene-links'])
        await page.addScriptTag({ path: resolve(pkg, 'dist', file + '.js') })
      await test(page)
      assert.deepEqual(errors, [], test.name)
      await page.close()
    }
    console.log(
      engine.name(),
      'ownership, redraws, typed host events, navigation cleanup, scoped progress and 96 state transitions passed'
    )
  } finally {
    await browser.close()
  }
}

async function ownership(p) {
  await p.evaluate(async () => {
    const root = document.querySelector('main')
    root.innerHTML = `<pr-picker id="parentChoice" data-pr-link="outer">
      <button data-key="a">A</button><button data-key="b">B</button>
      <button data-pr-command id="help">Help</button>
      <section data-pr-scope><pr-picker id="childChoice" data-pr-link="inner">
        <button data-key="a">A</button><button data-key="b">B</button>
      </pr-picker><output data-pr-output="inner"></output></section>
    </pr-picker><output data-pr-output="outer"></output>
    <pr-picker id="solo"><div><button data-key="red">Red</button><button data-key="blue">Blue</button></div></pr-picker>`
    window.calls = []
    window.ready = []
    window.life = new AbortController()
    Playroom.whenReady([parentChoice, childChoice, childChoice], (parent, child, again) => {
      ready.push(parent === parentChoice.controller, child === childChoice.controller, child === again)
    })
    Playroom.onHost(parentChoice, 'pr-change', ({ value }) => calls.push('press ' + value), life)
    window.owner = Playroom.autoLinks(root, { onChange: (e) => calls.push(e.name + ' ' + e.value) })
  })
  await p.locator('#childChoice [data-key=b]').press('Enter')
  await p.click('#help')
  assert.deepEqual(
    await p.evaluate(() => [
      ...ready,
      calls,
      help.getAttribute('aria-pressed'),
      parentChoice.controller.index,
      childChoice.controller.index,
    ]),
    [true, true, true, ['inner b'], null, 0, 1]
  )
  await p.locator('#parentChoice > [data-key=b]').press('Space')
  assert.deepEqual(await p.evaluate(() => calls), ['inner b', 'press 1', 'outer b'])
  await p.evaluate(() => {
    life.abort()
    solo.controller.selectKey('blue')
    solo.firstElementChild.innerHTML =
      '<button data-key="blue">Blue</button><button data-key="red">Red</button>'
  })
  assert.equal(await p.getAttribute('#solo [data-key=blue]', 'aria-pressed'), 'true')
  await p.locator('#solo [data-key=red]').press('Enter')
  await p.click('#parentChoice > [data-key=a]')
  assert.deepEqual(await p.evaluate(() => [solo.controller.index, calls]), [
    1,
    ['inner b', 'press 1', 'outer b', 'outer a'],
  ])
}

// A framework redraw must not strand a controller the page already holds.
async function held(p) {
  const result = await p.evaluate(async () => {
    const root = document.querySelector('main')
    const tick = () => new Promise((resolve) => setTimeout(resolve, 30))
    root.innerHTML = `<pr-picker id="one"><button data-key="a">A</button><button data-key="b">B</button></pr-picker>
      <pr-picker id="plain"><button>A</button><button>B</button></pr-picker>
      <pr-picker id="fixed"><button data-key="a">A</button><button data-key="b">B</button></pr-picker>
      <select id="fixedMenu"><option>a</option><option>b</option></select>`
    const events = []
    let controller
    one.addEventListener('pr-ready', () => events.push('ready'))
    one.addEventListener('pr-redraw', () => events.push('redraw'))
    Playroom.whenReady([one], (choices) => (controller = choices))
    await tick()
    const explicit = Playroom.linkControls({ station: [fixed, fixedMenu] })
    controller.select(1)
    plain.controller.select(1)
    one.insertAdjacentHTML('afterbegin', '<button data-key="c">C</button>')
    plain.insertAdjacentHTML('beforeend', '<button>C</button>')
    fixed.prepend(fixed.lastElementChild)
    await tick()
    const kept = [controller === one.controller, controller.index, plain.controller.index]
    controller.selectKey('c')
    const pressed = one.querySelector('[data-key=c]').getAttribute('aria-pressed')
    fixed.querySelector('[data-key=b]').click()
    const linked = [fixedMenu.value, explicit.value.station]
    explicit.destroy()

    root.innerHTML = `<pr-picker id="auto" data-pr-link="flavor"><button data-key="x">X</button>
      <button data-key="y">Y</button></pr-picker><output data-pr-output="flavor"></output>`
    await tick()
    const owner = Playroom.autoLinks(root)
    const automatic = auto.controller
    auto.innerHTML = '<button data-key="y">Y</button><button data-key="z">Z</button>'
    const now = owner.refresh('flavor')
    const survived = [automatic === auto.controller, now.status, now.value]
    await tick()
    auto.querySelector('[data-key=z]').click()
    survived.push(automatic.index, root.querySelector('output').value)
    return { events, kept, pressed, linked, survived }
  })
  assert.deepEqual(result, {
    events: ['ready', 'redraw'],
    kept: [true, 2, 1],
    pressed: 'true',
    linked: ['b', 'b'],
    survived: [true, 'ready', 'y', 1, 'z'],
  })
}

// A component owns its controls, whichever owner mounts first.
async function nested(p) {
  for (const order of ['child first', 'parent first', 'child later']) {
    const result = await p.evaluate(async (order) => {
      const root = document.querySelector('main')
      const tick = () => new Promise((resolve) => setTimeout(resolve, 30))
      root.innerHTML = `<div id="outer"><pr-picker id="lead" data-pr-link="flavor">
          <button data-key="x">X</button><button data-key="y">Y</button></pr-picker>
        <section data-pr-panel="flavor" data-key="x"><div id="inner">
          <pr-picker id="child" data-pr-link="flavor"><button data-key="mint">Mint</button>
            <button data-key="berry">Berry</button></pr-picker><output data-pr-output="flavor"></output>
        </div></section>
        <div id="aside"><select data-pr-link="size"><option>s</option></select>
          <output data-pr-output="size"></output><output id="mirror" data-pr-output="flavor"></output></div>
      </div>`
      const log = []
      const options = (name) => ({
        onChange: (e) => log.push(name + ' ' + e.value),
        onError: (e) => log.push(name + ' error ' + e.message),
      })
      const owners = {}
      const mount = (name, node) => (owners[name] = Playroom.autoLinks(node, options(name)))
      if (order === 'child first') mount('child', inner)
      mount('parent', outer)
      if (order === 'child later') {
        // Until the child mounts, these are the parent's controls.
        await tick()
        log.length = 0
      }
      if (order !== 'child first') mount('child', inner)
      mount('aside', aside)
      await tick()
      child.querySelector('[data-key=berry]').click()
      child.innerHTML = child.innerHTML
      await tick()
      child.querySelector('[data-key=mint]').click()
      lead.querySelector('[data-key=y]').click()
      await tick()
      const result = {
        log,
        parent: owners.parent.groups.map((g) => [g.name, g.controls.map((c) => c.id), g.value]),
        child: owners.child.groups.map((g) => [g.name, g.value]),
        shown: [inner.querySelector('output').value, mirror.value],
      }
      for (const owner of Object.values(owners)) owner.destroy()
      return result
    }, order)
    assert.deepEqual(
      result,
      {
        log: ['child berry', 'child mint', 'parent y'],
        parent: [['flavor', ['lead'], 'y']],
        child: [['flavor', 'mint']],
        shown: ['mint', 'y'],
      },
      order
    )
  }
}

// Options that arrive one control at a time must not forget the visitor's choice.
async function staged(p) {
  const result = await p.evaluate(async () => {
    const root = document.querySelector('main')
    const tick = () => new Promise((resolve) => setTimeout(resolve, 30))
    const options = (...keys) => keys.map((key) => `<option>${key}</option>`).join('')
    const button = (key) => `<button data-key="${key}">${key}</button>`
    root.innerHTML = `<pr-picker data-pr-link="show">${button('red')}${button('blue')}</pr-picker>
      <select data-pr-link="show">${options('red', 'blue')}</select><output data-pr-output="show"></output>`
    await tick()
    const saves = []
    const owner = Playroom.autoLinks(root, { onChange: (e) => saves.push(e.value) })
    const picker = root.querySelector('pr-picker')
    const menu = root.querySelector('select')
    const chosen = () => [owner.groups[0].value, menu.value, root.querySelector('output').value]
    picker.querySelector('[data-key=blue]').click()

    menu.innerHTML = options('red', 'blue', 'green')
    await tick()
    const between = owner.groups[0].status
    picker.insertAdjacentHTML('beforeend', button('green'))
    await tick()
    const oneAtATime = chosen()

    menu.innerHTML = ''
    const loading = owner.refresh('show').status
    menu.innerHTML = options('red', 'blue', 'green')
    const loaded = owner.refresh('show').value

    picker.querySelector('[data-key=blue]').remove()
    await tick()
    menu.options[1].remove()
    await tick()
    const removed = chosen()

    picker.insertAdjacentHTML('beforeend', button('blue'))
    menu.add(new Option('blue'))
    await tick()
    const returned = chosen()
    owner.destroy()
    return { saves, between, oneAtATime, loading, loaded, removed, returned }
  })
  assert.deepEqual(result, {
    saves: ['blue'],
    between: 'error',
    oneAtATime: ['blue', 'blue', 'blue'],
    loading: 'error',
    loaded: 'blue',
    removed: ['red', 'red', 'red'],
    returned: ['red', 'red', 'red'],
  })
}

// Leaving out the scope finds the only group of that name, or says why not.
async function omitted(p) {
  const result = await p.evaluate(async () => {
    const root = document.querySelector('main')
    const tick = () => new Promise((resolve) => setTimeout(resolve, 30))
    const warnings = []
    const warn = console.warn
    console.warn = (message) => warnings.push(message)
    const menu = (name) => `<select data-pr-link="${name}"><option>red</option><option>blue</option></select>
      <output data-pr-output="${name}"></output>`
    const scoped = (id, name) => `<section data-pr-scope id="${id}">${menu(name)}</section>`
    const shown = (id) => document.querySelector(`#${id} output`).value

    root.innerHTML = scoped('tv', 'channel')
    const owner = Playroom.autoLinks(root)
    let seen
    owner.whenReady('channel', (group) => (seen = group.scope.id))
    const one = [seen, owner.restore('channel', 'blue'), shown('tv'), owner.refresh('channel').status]
    const quiet = warnings.length

    root.insertAdjacentHTML('beforeend', scoped('copy', 'channel'))
    await tick()
    let fired = 0
    owner.whenReady('channel', () => fired++)
    const restored = owner.restore('channel', 'red')
    const now = owner.refresh('channel')
    await tick()
    const two = [restored, fired, now.status, /more than one scope/.test(now.message), shown('tv'), shown('copy')]
    const explicit = [owner.restore('channel', 'red', document.querySelector('#tv')), shown('tv')]
    const said = warnings.map((text) => /"channel" is in more than one scope/.test(text))

    // An ambiguous wait is over. The copy that outlives it must not answer.
    owner.whenReady('channel', ({ scope }) => {
      fired++
      owner.restore('channel', 'blue', scope)
    })
    document.querySelector('#tv').remove()
    await tick()
    const outlived = [fired, shown('copy')]

    root.innerHTML = ''
    await tick()
    let late
    owner.whenReady('episode', (group) => (late = group.scope.id))
    root.innerHTML = scoped('strip', 'episode')
    await tick()

    root.innerHTML = `<div id="own">${menu('station')}</div>` + scoped('inner', 'station')
    await tick()
    const nearest = [owner.restore('station', 'blue'), shown('own'), shown('inner')]
    // A lookup that missed is not an omitted scope. Nothing else may answer for it.
    let stray = 0
    owner.whenReady('station', () => stray++, null)
    const missed = [owner.restore('station', 'red', null), owner.refresh('station', null).status, stray]
    owner.destroy()
    console.warn = warn
    return { one, quiet, two, explicit, said, outlived, late, nearest, missed }
  })
  assert.deepEqual(result, {
    one: ['tv', true, 'blue', 'ready'],
    quiet: 0,
    two: [false, 0, 'waiting', true, 'blue', 'red'],
    explicit: [true, 'red'],
    said: [true, true],
    outlived: [0, 'red'],
    late: 'strip',
    nearest: [true, 'blue', 'red'],
    missed: [false, 'waiting', 0],
  })
}

// A picker can fill after it mounts. It still applies its options and choice.
async function late(p) {
  const result = await p.evaluate(async () => {
    const root = document.querySelector('main')
    const tick = () => new Promise((resolve) => setTimeout(resolve, 30))
    const button = (key) => `<button data-key="${key}">${key}</button>`
    const keys = button('a') + button('b')
    root.innerHTML = `<pr-picker active="1"></pr-picker><pr-picker>${keys}</pr-picker>
      <pr-picker>${keys}</pr-picker>`
    await tick()
    const [empty, reload, cleared] = root.children
    reload.controller.select(1)
    cleared.controller.select(-1)
    empty.innerHTML = button('a')
    reload.innerHTML = '<p>Loading</p>'
    await tick()
    empty.insertAdjacentHTML('beforeend', button('b'))
    reload.innerHTML = keys
    cleared.innerHTML = keys
    await tick()
    return [empty, reload, cleared].map((picker) => picker.controller.index)
  })
  assert.deepEqual(result, [1, 1, -1])
}

// What a visitor does while a group is out of step beats what it remembers.
async function newer(p) {
  const result = await p.evaluate(async () => {
    const root = document.querySelector('main')
    const tick = () => new Promise((resolve) => setTimeout(resolve, 30))
    const button = (key) => `<button type="button" data-key="${key}">${key}</button>`
    root.innerHTML = `<form><pr-picker data-pr-link="show">${button('red')}${button('blue')}</pr-picker>
      <select data-pr-link="show"><option>red</option><option>blue</option></select></form>
      <output data-pr-output="show"></output>`
    await tick()
    const saves = []
    const owner = Playroom.autoLinks(root, { onChange: (e) => saves.push(e.value) })
    const form = root.querySelector('form')
    const picker = root.querySelector('pr-picker')
    const menu = root.querySelector('select')
    const press = (key) => picker.querySelector(`[data-key=${key}]`).click()
    const choose = (key) => {
      menu.value = key
      menu.dispatchEvent(new Event('change', { bubbles: true }))
    }
    // A framework re-render of the menu. The browser selects its first option.
    const rerender = () => {
      menu.innerHTML = [...menu.options].map((o) => `<option>${o.value}</option>`).join('')
    }
    const reset = (cancel) => {
      if (cancel) form.addEventListener('reset', (e) => e.preventDefault(), { once: true })
      form.reset()
    }
    const during = async (key, act) => {
      press('blue')
      menu.add(new Option(key))
      await tick()
      act()
      picker.insertAdjacentHTML('beforeend', button(key))
      await tick()
      return [owner.groups[0].value, menu.value, root.querySelector('output').value]
    }
    const result = {
      menu: await during('green', () => choose('red')),
      arriving: await during('pink', () => choose('pink')),
      picker: await during('gold', () => press('red')),
      reset: await during('teal', () => reset()),
      canceled: await during('plum', () => (rerender(), reset(true))),
      resetThenPress: await during('lime', () => (reset(), press('red'), press('blue'))),
      resetThenCanceled: await during('rose', () => (reset(), reset(true))),
      rescanned: await during('sand', () => (reset(), owner.refresh('show'))),
      // A reset that was used up must not count against the next choice.
      spent: await during('navy', rerender),
      rescannedThenPress: await during('jade', () => (reset(), owner.refresh('show'), press('blue'))),
      saves,
    }
    owner.destroy()
    return result
  })
  assert.deepEqual(result, {
    menu: ['red', 'red', 'red'],
    arriving: ['pink', 'pink', 'pink'],
    picker: ['red', 'red', 'red'],
    reset: ['red', 'red', 'red'],
    canceled: ['blue', 'blue', 'blue'],
    resetThenPress: ['blue', 'blue', 'blue'],
    resetThenCanceled: ['red', 'red', 'red'],
    rescanned: ['red', 'red', 'red'],
    rescannedThenPress: ['blue', 'blue', 'blue'],
    spent: ['blue', 'blue', 'blue'],
    saves: Array(7).fill('blue'),
  })
}

// A reset is applied after its event. A rescan in between must not undo or split it.
async function settled(p) {
  await p.evaluate(() => {
    const main = document.querySelector('main')
    window.tick = () => new Promise((resolve) => setTimeout(resolve, 30))
    window.button = (key) => `<button type="button" data-key="${key}">${key}</button>`
    window.supply = (key) =>
      main.querySelector('pr-picker').insertAdjacentHTML('beforeend', button(key))
    window.offer = (key) => main.querySelector('select').add(new Option(key))
    window.start = async (menus) => {
      window.owner?.destroy()
      main.innerHTML = `<pr-picker data-pr-link="g">${button('red')}${button('blue')}</pr-picker>
        ${menus}<output data-pr-output="g"></output>`
      await tick()
      window.saves = []
      window.owner = Playroom.autoLinks(main, { onChange: (e) => saves.push(e.value) })
      main.querySelector('[data-key=blue]').click()
    }
    window.read = () => [
      owner.groups[0].status,
      owner.groups[0].value,
      main.querySelector('pr-picker').controller.index,
      ...Array.from(main.querySelectorAll('select'), (el) => el.value),
    ]
    const options = '<option>red</option><option>blue</option>'
    window.inForm = `<form><select data-pr-link="g">${options}</select>
      <button type="reset" id="wipe">Reset</button></form>`
    window.beside = `<select data-pr-link="g">${options}</select>
      <form><select data-pr-link="g">${options}</select></form>`
  })
  const result = {}
  // Timers set during a real click can fire late, and the rescan waits on them.
  const read = async () => {
    await p.evaluate(() => new Promise((resolve) => setTimeout(resolve, 200)))
    return p.evaluate(() => read())
  }

  // The app redraws from its own reset listener, before the fields are reset.
  await p.evaluate(async () => {
    await start(inForm)
    const form = document.querySelector('form')
    form.addEventListener('reset', () => queueMicrotask(() => (offer('green'), supply('green'))))
  })
  await p.click('#wipe')
  result.redrawn = await read()

  await p.evaluate(async () => {
    await start(inForm)
    offer('green')
    await tick()
    document.querySelector('form').addEventListener('reset', () => supply('green'))
  })
  await p.click('#wipe')
  result.completed = await read()

  await p.evaluate(async () => {
    await start(inForm)
    document.querySelector('form').reset()
    offer('green')
    await tick()
    supply('green')
  })
  result.staged = await read()

  await p.evaluate(async () => {
    await start(inForm)
    document.querySelector('form').reset()
    offer('green')
    supply('green')
  })
  result.together = await read()

  // The form that was reset need not own the group's first menu.
  await p.evaluate(async () => {
    await start(beside)
    document.querySelectorAll('select')[1].add(new Option('green'))
    await tick()
    document.querySelector('form').reset()
    offer('green')
    supply('green')
  })
  result.second = await read()
  await p.evaluate(() => owner.destroy())

  assert.deepEqual(result, {
    redrawn: ['ready', 'red', 0, 'red'],
    completed: ['ready', 'red', 0, 'red'],
    staged: ['ready', 'red', 0, 'red'],
    together: ['ready', 'red', 0, 'red'],
    second: ['ready', 'red', 0, 'red', 'red'],
  })
}

// A reset voids the remembered choice, however the group is linked or rebuilt afterwards.
async function forgotten(p) {
  const result = await p.evaluate(async () => {
    const main = document.querySelector('main')
    const tick = () => new Promise((resolve) => setTimeout(resolve, 30))
    const list = (...keys) => keys.map((key) => `<option>${key}</option>`).join('')
    const menu = (id, ...keys) => `<select id="${id}" data-pr-link="g">${list(...keys)}</select>`
    const result = {}
    let owner, menus, form
    const start = async (html, root = main) => {
      owner?.destroy()
      root.innerHTML = html
      owner = Playroom.autoLinks(root)
      menus = [...root.querySelectorAll('select')]
      form = root.querySelector('form')
    }
    const choose = (key) => {
      menus[0].value = key
      menus[0].dispatchEvent(new Event('change', { bubbles: true }))
    }
    const read = async () => {
      await tick()
      return [owner.groups[0].status, owner.groups[0].value, ...menus.map((el) => el.value)]
    }
    const pair = menu('a', 'red', 'blue') + `<form>${menu('b', 'red', 'blue')}</form>`
    const both = `<form>${menu('a', 'red', 'blue')}${menu('b', 'red', 'blue')}</form>`

    // A group that never linked still takes the choice made after a reset.
    await start(menu('a', 'red', 'blue') + `<form>${menu('b', 'red', 'blue', 'green')}</form>`)
    form.reset()
    await tick()
    choose('blue')
    menus[0].add(new Option('green'))
    result.never = await read()

    // The default is the reset field's, not whatever the first control lists first.
    await start(menu('a', 'blue', 'red') + `<form>${menu('b', 'red', 'blue')}</form>`)
    menus[1].add(new Option('green'))
    await tick()
    form.reset()
    await tick()
    menus[0].add(new Option('green'))
    result.ordered = await read()

    // A field in a shadow tree. Its event keeps no target once dispatch ends.
    const host = document.body.appendChild(document.createElement('div'))
    await start(pair, host.attachShadow({ mode: 'open' }))
    choose('blue')
    menus[1].add(new Option('green'))
    await tick()
    form.reset()
    await tick()
    menus[0].add(new Option('green'))
    result.shadow = await read()

    // The app asks for a rescan from its own reset listener.
    await start(both)
    choose('blue')
    form.addEventListener('reset', () => {
      for (const el of menus) el.add(new Option('green'))
      owner.refresh()
    })
    form.reset()
    result.refreshed = await read()

    // The lists are reloaded before the old link can apply the reset.
    for (const [name, keys] of [['reloaded', ['red', 'blue']], ['redefaulted', ['green', 'red', 'blue']]]) {
      await start(both)
      choose('blue')
      form.reset()
      for (const el of menus) el.innerHTML = '<option value="">Loading</option>'
      await tick()
      for (const el of menus) el.innerHTML = list(...keys)
      result[name] = await read()
    }
    // Once reset() has returned, refresh() checks at once and restore() works.
    const reload = (...keys) => {
      for (const el of menus) el.innerHTML = list(...keys)
    }
    await start(both)
    choose('blue')
    form.reset()
    reload('red', 'blue', 'green')
    const status = owner.refresh('g').status
    const restored = owner.restore('g', 'green')
    result.restored = [status, restored, ...(await read())]

    // A restore made after a reset is newer than it.
    await start(both)
    choose('blue')
    form.reset()
    owner.refresh('g')
    owner.restore('g', 'blue')
    await tick()
    for (const el of menus) el.add(new Option('green'))
    result.restoredLater = await read()

    // A new default that the old link does not know, loaded in the reset's task.
    await start(both)
    choose('blue')
    form.reset()
    reload('green', 'red', 'blue')
    result.atOnce = await read()

    // The link missed a reset while its root was away. A later choice still wins.
    const box = document.createElement('div')
    main.replaceChildren(box)
    await start(both, box)
    choose('blue')
    box.remove()
    form.reset()
    main.replaceChildren(box)
    choose('red')
    choose('blue')
    await tick()
    for (const el of menus) el.add(new Option('green'))
    result.afterMissed = await read()

    // A reset with nothing to change leaves the choice to later list updates.
    await start(both)
    form.reset()
    await tick()
    for (const el of menus) el.prepend(new Option('green'))
    result.unchanged = await read()

    // A disabled first option is not the default.
    const button = (key, off = '') => `<button type="button" data-key="${key}"${off}>${key}</button>`
    await start(`<pr-picker data-pr-link="g">${button('blue')}${button('red')}${button('gold', ' disabled')}</pr-picker>
      <form><select id="a" data-pr-link="g"><option disabled>gold</option>${list('red', 'blue')}</select></form>`)
    choose('blue')
    menus[0].add(new Option('green'))
    await tick()
    form.reset()
    await tick()
    main.querySelector('pr-picker').insertAdjacentHTML('beforeend', button('green'))
    result.disabledFirst = await read()

    owner.destroy()
    host.remove()
    return result
  })
  assert.deepEqual(result, {
    never: ['ready', 'blue', 'blue', 'blue'],
    ordered: ['ready', 'red', 'red', 'red'],
    shadow: ['ready', 'red', 'red', 'red'],
    refreshed: ['ready', 'red', 'red', 'red'],
    reloaded: ['ready', 'red', 'red', 'red'],
    redefaulted: ['ready', 'green', 'green', 'green'],
    restored: ['ready', true, 'ready', 'green', 'green', 'green'],
    restoredLater: ['ready', 'blue', 'blue', 'blue'],
    atOnce: ['ready', 'green', 'green', 'green'],
    afterMissed: ['ready', 'blue', 'blue', 'blue'],
    unchanged: ['ready', 'red', 'red', 'red'],
    disabledFirst: ['ready', 'red', 'red'],
  })
}

// The owner keeps hearing resets when its root moves, and stops when it is destroyed.
async function unheard(p) {
  const result = await p.evaluate(async () => {
    const main = document.querySelector('main')
    const tick = () => new Promise((resolve) => setTimeout(resolve, 30))
    const button = (key) => `<button type="button" data-key="${key}">${key}</button>`
    const heard = new Set()
    const add = document.addEventListener
    const remove = document.removeEventListener
    document.addEventListener = function (type, fn, options) {
      // A link's own listener leaves with its signal. Count the owner's.
      if (type === 'reset' && !options?.signal) heard.add(fn)
      return add.call(this, type, fn, options)
    }
    document.removeEventListener = function (type, fn, options) {
      if (type === 'reset') heard.delete(fn)
      return remove.call(this, type, fn, options)
    }
    const markup = `<div id="widget"><form id="f">
      <select data-pr-link="g"><option>red</option><option>blue</option></select>
      <select data-pr-link="g"><option>red</option><option>blue</option></select></form></div>`

    main.innerHTML = markup
    let owner = Playroom.autoLinks(widget)
    const box = widget
    const [first, second] = box.querySelectorAll('select')
    first.value = 'blue'
    first.dispatchEvent(new Event('change', { bubbles: true }))
    second.add(new Option('green'))
    await tick()
    box.remove()
    box.querySelector('form').reset()
    main.append(box)
    first.add(new Option('green'))
    await tick()
    const moved = [owner.groups[0].status, owner.groups[0].value, first.value, second.value]
    owner.destroy()

    main.innerHTML = `<div id="widget"><pr-picker data-pr-link="g">${button('red')}</pr-picker>
      <select data-pr-link="g"><option>red</option></select></div>`
    await tick()
    owner = Playroom.autoLinks(widget)
    const picker = widget.querySelector('pr-picker')
    picker.addEventListener('pr-redraw', () => owner.destroy())
    picker.insertAdjacentHTML('beforeend', button('blue'))
    owner.refresh()
    await tick()
    const left = heard.size
    document.addEventListener = add
    document.removeEventListener = remove
    return { moved, left }
  })
  assert.deepEqual(result, { moved: ['ready', 'red', 'red', 'red'], left: 0 })
}

// A field can belong to a form outside the root, whose reset never enters it.
async function outside(p) {
  const result = await p.evaluate(async () => {
    const main = document.querySelector('main')
    const tick = () => new Promise((resolve) => setTimeout(resolve, 30))
    const button = (key) => `<button type="button" data-key="${key}">${key}</button>`
    main.innerHTML = `<div id="widget"><pr-picker data-pr-link="show">${button('red')}${button('blue')}</pr-picker>
      <select data-pr-link="show" form="far"><option>red</option><option>blue</option></select>
      <output data-pr-output="show"></output></div><form id="far"></form>`
    await tick()
    const saves = []
    const owner = Playroom.autoLinks(widget, { onChange: (e) => saves.push(e.value) })
    const picker = widget.querySelector('pr-picker')
    const menu = widget.querySelector('select')
    picker.querySelector('[data-key=blue]').click()
    menu.add(new Option('green'))
    await tick()
    far.reset()
    picker.insertAdjacentHTML('beforeend', button('green'))
    await tick()
    const result = [owner.groups[0].value, menu.value, widget.querySelector('output').value, saves]
    owner.destroy()
    return result
  })
  assert.deepEqual(result, ['red', 'red', 'red', ['blue']])
}

// A control that changes owners lands in the new one, in either mount order.
async function moved(p) {
  for (const order of ['parent first', 'child first']) {
    const result = await p.evaluate(async (order) => {
      const root = document.querySelector('main')
      const tick = () => new Promise((resolve) => setTimeout(resolve, 30))
      const menu = (id) =>
        `<select id="${id}" data-pr-link="f"><option>a</option><option>b</option></select>`
      root.innerHTML = `<div id="inner">${menu('c1')}<output data-pr-output="f"></output></div>
        <div id="slot">${menu('p1')}<output data-pr-output="f"></output></div>`
      let parent, child
      const mount = [
        () => (parent = Playroom.autoLinks(root)),
        () => (child = Playroom.autoLinks(inner)),
      ]
      if (order === 'child first') mount.reverse()
      for (const start of mount) start()
      await tick()
      const state = (owner) =>
        owner.groups.map((g) => [g.status, g.controls.map((c) => c.id).sort().join()])
      root.append(c1)
      await tick()
      const out = [state(parent), state(child)]
      inner.append(c1, p1)
      await tick()
      const into = [state(parent), state(child)]
      child.destroy()
      await tick()
      c1.value = 'b'
      c1.dispatchEvent(new Event('change', { bubbles: true }))
      const back = [state(parent), p1.value]
      parent.destroy()
      return { out, into, back }
    }, order)
    assert.deepEqual(
      result,
      {
        out: [[['ready', 'c1,p1']], [['waiting', '']]],
        into: [[['waiting', '']], [['ready', 'c1,p1']]],
        back: [[['ready', 'c1,p1']], 'b'],
      },
      order
    )
  }
}

// An output follows the outer choice unless its own component group has a control.
async function follows(p) {
  const result = await p.evaluate(async () => {
    const root = document.querySelector('main')
    const tick = () => new Promise((resolve) => setTimeout(resolve, 30))
    const menu = (...keys) =>
      `<select data-pr-link="f">${keys.map((key) => `<option>${key}</option>`).join('')}</select>`
    root.innerHTML = `${menu('a', 'b')}
      <div id="card"><output data-pr-output="f">fallback</output>
        <section data-pr-scope>${menu('x')}<output data-pr-output="f"></output></section>
        <div id="part">${menu('y')}<output data-pr-output="f"></output></div>
      </div>`
    await tick()
    const mounted = [card, part, root].map((node) => Playroom.autoLinks(node))
    await tick()
    const select = root.querySelector('select')
    select.value = 'b'
    select.dispatchEvent(new Event('change', { bubbles: true }))
    const result = [...root.querySelectorAll('output')].map((output) => output.value)
    for (const owner of mounted) owner.destroy()
    return result
  })
  assert.deepEqual(result, ['b', 'x', 'y'])
}

async function worlds(p) {
  const result = await p.evaluate(() => {
    const root = document.querySelector('main')
    const results = []
    for (const flag of ['data-pr-scope', 'data-pr-world'])
      for (const reverse of [true, false]) {
        root.innerHTML = `<section data-pr-room id="house">
        <section data-pr-scope><button id="exitRoom" data-pr-go="yard">Exit</button></section>
        <article ${flag} id="child">
          <section data-pr-room id="hall"><button data-pr-go="tower">Up</button></section>
          <section data-pr-room id="tower">Tower</section><nav data-pr-directory></nav>
        </article></section><section data-pr-room id="yard">Yard</section>`
        const life = new AbortController()
        const make = (node) => Playroom.worlds(node, { history: false, signal: life.signal })
        const [first, last] = reverse ? [make(child), make(root)] : [make(root), make(child)]
        const [parent, embedded] = reverse ? [last, first] : [first, last]
        const initial = !hall.hidden && tower.hidden && !parent.go('tower')
        child.querySelector('button').click()
        const up = parent.current === 'house' && embedded.current === 'tower' && !tower.hidden
        exitRoom.click()
        const count = child.querySelectorAll('nav a').length
        life.abort()
        results.push([initial, up, parent.current, count, child.querySelectorAll('nav a').length])
      }
    root.innerHTML = '<section id="loft" data-pr-room></section><select><option>a</option></select>'
    const top = Playroom.worlds(root)
    let collision = ''
    const link = () =>
      Playroom.linkControls({ station: root.querySelector('select') }, { hash: 'station' })
    try {
      link()
    } catch (e) {
      collision = e.message
    }
    top.destroy()
    const owner = link()
    let reverse = ''
    try {
      Playroom.worlds(root)
    } catch (e) {
      reverse = e.message
    }
    owner.destroy()
    Playroom.worlds(root).destroy()
    return [results, collision, reverse]
  })
  assert.deepEqual(result[0], Array(4).fill([true, true, 'yard', 2, 0]))
  for (const message of result.slice(1)) assert.match(message, /hash.*history: false/)
}

async function remount(p) {
  // Generated actions against an independent two-copy model. Keys intentionally repeat.
  const report = await p.evaluate(async () => {
    const root = document.querySelector('main')
    root.innerHTML = ['left', 'right']
      .map(
        (id) => `<section data-pr-scope id="${id}"><select data-pr-link="x">
      <option>a</option><option>b</option><option>c</option></select>
      <pr-picker data-pr-link="x"><button data-key="a">A</button><button data-key="b">B</button><button data-key="c">C</button></pr-picker>
      <output data-pr-output="x"></output></section>`
      )
      .join('')
    await Promise.resolve()
    let effects = [],
      expected = [],
      seed = 2541
    const random = (n) => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      return seed % n
    }
    const mount = () =>
      Playroom.autoLinks(root, {
        onChange({ scope, value }) {
          effects.push(scope.id + value)
        },
      })
    let links = mount()
    const state = { left: 'a', right: 'a' }
    for (let i = 0; i < 96; i++) {
      const scope = root.children[random(2)]
      const picker = scope.querySelector('pr-picker')
      const key = 'abc'[random(3)]
      const step = random(5)
      if (step === 0) {
        links.restore('x', key, scope)
        state[scope.id] = key
      } else if (step === 1) {
        links.destroy()
        links = mount()
      } else if (step === 2) {
        picker.replaceChildren(
          ...Array.from(picker.children)
            .reverse()
            .map((node) => node.cloneNode(true))
        )
      } else {
        if (state[scope.id] !== key) expected.push(scope.id + key)
        state[scope.id] = key
        if (step === 3) picker.querySelector('[data-key="' + key + '"]').click()
        else {
          const menu = scope.querySelector('select')
          menu.value = key
          menu.dispatchEvent(new Event('change', { bubbles: true }))
        }
      }
      await new Promise((r) => setTimeout(r, 0))
      for (const copy of root.children) {
        const actual = [
          copy.querySelector('select').value,
          copy.querySelector('[aria-pressed=true]')?.dataset.key,
          copy.querySelector('output').textContent,
        ]
        if (!actual.every((x) => x === state[copy.id]) || expected.join() !== effects.join())
          return { i, step, key, state, actual, expected, effects }
      }
    }
    return 'ok'
  })
  assert.equal(JSON.stringify(report), '"ok"')
}

async function scene(p) {
  await p.evaluate(async () => {
    const root = document.querySelector('main')
    root.innerHTML =
      '<section id="home" data-pr-room><pr-connected id="bay" style="display:block;width:480px"></pr-connected></section><dialog id="cave"><button data-pr-close>Done</button></dialog>'
    const project = {
      format: 'playroom-connected',
      version: 1,
      title: 'Bay',
      parameter: 'Day',
      value: 0,
      wide: {
        width: 480,
        height: 180,
        layers: [
          {
            key: 'coral',
            destination: 'cave',
            type: 'control',
            label: 'Coral',
            x: 150,
            y: 90,
            width: 90,
            height: 70,
          },
        ],
      },
    }
    const world = Playroom.worlds(root, { history: false })
    window.binding = Playroom.bindScene(bay, { project, world })
  })
  await p.click('#bay [data-key=coral]')
  await p.evaluate(() =>
    document
      .querySelector('main')
      .insertAdjacentHTML(
        'beforeend',
        '<section><output data-pr-progress="bay">Waiting</output><input data-pr-parameter="bay" type="range"></section>'
      )
  )
  await p.getByText('1 of 1 visited').waitFor()
  assert.equal(await p.locator('input').inputValue(), '0')
  await p.evaluate(() => binding.destroy())
  assert.equal(await p.locator('output').textContent(), 'Waiting')
}
