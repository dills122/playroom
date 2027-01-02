// Compose the interactive elements inside one another, then move, redraw, remount,
// disable and register them. One visitor input must reach only the part that owns it.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium, firefox, webkit } from 'playwright'

const consumer = process.env.PLAYROOM_CONSUMER
const pkg = consumer ? resolve(consumer, 'node_modules/playroom-theme') : process.cwd()
const script = (name) => ({ path: resolve(pkg, 'dist', name + '.js') })
const engines = { chromium, firefox, webkit }
const requested = process.argv.slice(2).filter((name) => !name.startsWith('--'))
const only = process.argv.find((arg) => arg.startsWith('--only='))?.slice(7)
const parents = ['picker', 'grid', 'tabs', 'dialog', 'catalog']
const children = ['picker', 'grid', 'tabs', 'select', 'sequence', 'connected']

for (const name of requested.length ? requested : ['chromium', 'firefox', 'webkit']) {
  const browser = await engines[name].launch()
  const failures = []
  const jobs = []
  let passed = 0
  const check = (title, run, late) => {
    if (!only || title.includes(only)) jobs.push({ title, run, late })
  }
  async function perform({ title, run, late }) {
    const page = await browser.newPage({ viewport: { width: 900, height: 700 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(2500)
    page.step = 'start'
    const started = Date.now()
    let stuck
    try {
      // A redraw that feeds itself never lets the page answer. Name it instead of hanging.
      const limit = new Promise((_, reject) => {
        stuck = setTimeout(() => reject(new Error('the page stopped responding')), 60000)
      })
      await Promise.race([limit, (async () => {
      await page.setContent('<main></main>')
      await page.addStyleTag({ path: resolve(pkg, 'dist/connected.css') })
      await page.addScriptTag(script('auto-links'))
      await page.addScriptTag(script('dialogs'))
      if (!late) await page.addScriptTag(script('elements'))
      await page.evaluate(fixtures)
      await run(page)
      assert.deepEqual(errors, [], 'page errors')
      })()])
      passed++
    } catch (error) {
      failures.push(title + ' [' + page.step + ']\n    ' + error.message.split('\n').slice(0, 14).join('\n    '))
    } finally {
      clearTimeout(stuck)
      if (process.env.PLAYROOM_QA_TRACE) console.log(name, title, Date.now() - started)
      await page.close()
    }
  }
  try {
    for (const parent of parents)
      for (const child of children)
        check(parent + ' > ' + child, (page) => nested(page, parent, child))
    for (const parent of parents)
      for (const child of children)
        check('late ' + parent + ' > ' + child, (page) => nested(page, parent, child, true), true)
    for (const part of ['dialog', 'command', 'catalog', 'favorite'])
      for (const parent of ['picker', 'grid'])
        check(parent + ' > ' + part + ' button', (page) => helperButtons(page, parent, part))
    for (const child of ['picker', 'tabs', 'select', 'sequence', 'connected']) {
      for (const order of ['one owner', 'inner first', 'outer first', 'inner later'])
        check('linked ' + child + ', ' + order, (page) => linked(page, child, order))
      check('linked late ' + child, (page) => linked(page, child, 'outer first', true), true)
    }
    for (const run of [
      pendingSave, pausedWhileSaving, resetWhilePaused, startsDisabled, retried, movedScope, redrawnWrapper,
      detachedChanges, movedDialog, optionsWhileMounting, disabledMember, explicitDisabledMember,
      disabledOption, movedPanel, choicesInHelpers, manualDialogMoves, replacedCatalog,
      savedValue, loadedWhileOff, failingGroup, brokenControl,
    ]) check(run.name, run)
    // Each composition has its own page, so several can wait on the browser at once.
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let job; (job = jobs.shift());) await perform(job)
    }))
  } finally {
    await browser.close()
  }
  if (failures.length) {
    console.error(name, failures.length + ' failed, ' + passed + ' passed\n  ' + failures.join('\n  '))
    process.exitCode = 1
  } else console.log(name, 'matrix 25 ·', passed, 'compositions kept one owner per input and their selections')
}

// Runs in the page. Each kind knows its markup, its options and what it has selected.
function fixtures() {
  const button = (key) => `<button type="button" data-key="${key}">${key}</button>`
  const layer = (key, x) => ({
    type: 'control', key, label: key, x, y: 40, width: 60, height: 50,
  })
  const project = {
    format: 'playroom-connected', version: 1, title: 'Bay', parameter: 'Day', value: 0,
    wide: { width: 200, height: 80, layers: [layer('a', 40), layer('b', 140)] },
  }
  window.log = []
  window.tick = () => new Promise((resolve) => setTimeout(resolve, 40))
  window.kinds = {
    picker: {
      html: (id, slot, link) => `<pr-picker id="${id}"${link}>${button('a')}${button('b')}${slot}</pr-picker>`,
      options: (id) => ({ change: () => log.push(id) }),
      selected: (host) => host.querySelector(':scope > [aria-pressed="true"]')?.dataset.key,
      redraw: (host) => {
        const own = [...host.children].filter((el) => el.localName === 'button')
        const copy = host.ownerDocument.createElement('div')
        copy.innerHTML = own.map((el) => el.outerHTML).join('').replace(/ aria-pressed="\w+"/g, '')
        own[0].before(...copy.children)
        for (const el of own) el.remove()
      },
    },
    tabs: {
      html: (id, slot, link) => `<pr-tabs id="${id}"${link}><div role="tablist" id="${id}-list">
        <button type="button" role="tab" data-key="a" aria-controls="${id}-a">a</button>
        <button type="button" role="tab" data-key="b" aria-controls="${id}-b">b</button></div>
        <div id="${id}-a">${slot}</div><div id="${id}-b">Second</div></pr-tabs>`,
      options: (id) => ({ change: () => log.push(id) }),
      selected: (host) => host.querySelector(`#${host.id}-list > [aria-selected="true"]`)?.dataset.key,
      redraw: (host) => {
        const list = host.querySelector(`#${host.id}-list`)
        list.innerHTML = list.innerHTML.replace(/ (aria-selected|tabindex)="[^"]*"/g, '')
      },
    },
    grid: {
      html: (id, slot, link) => `<pr-grid id="${id}" columns="2"${link}>
        <button type="button" data-cell="a">a</button><button type="button" data-cell="b">b</button>${slot}</pr-grid>`,
      options: () => undefined,
      selected: (host) => host.querySelector(':scope > [tabindex="0"]')?.dataset.cell,
      redraw: (host) => {
        const own = [...host.children].filter((el) => el.localName === 'button')
        const copy = host.ownerDocument.createElement('div')
        copy.innerHTML = own.map((el) => el.outerHTML).join('').replace(/ tabindex="[^"]*"/g, '')
        own[0].before(...copy.children)
        for (const el of own) el.remove()
      },
    },
    select: {
      html: (id, slot, link) => `<pr-select id="${id}"><select id="${id}-field"${link}>
        <option>a</option><option>b</option></select></pr-select>`,
      options: () => undefined,
      selected: (host) => host.querySelector('select').value,
      redraw: (host) => {
        const field = host.querySelector('select')
        const value = field.value
        field.innerHTML = field.innerHTML
        field.value = value
      },
    },
    sequence: {
      html: (id, slot, link) => `<pr-sequence id="${id}"${link}><button type="button" id="${id}-back">Back</button>
        <button type="button" id="${id}-next">Next</button></pr-sequence>`,
      options: (id, link, host) => ({
        items: ['a', 'b'], initial: link ? false : 0, end: 'wrap',
        previous: host.querySelector('#' + id + '-back'), next: host.querySelector('#' + id + '-next'),
        change: () => log.push(id),
      }),
      selected: (host) => host.options.items[host.controller?.index],
    },
    connected: {
      html: (id, slot, link) => `<pr-connected id="${id}" style="display:block;width:200px"${link}></pr-connected>`,
      options: (id) => ({ project, activate: () => log.push(id) }),
      selected: (host) => host.controller?.report.selected,
    },
    dialog: {
      html: (id, slot, link) => `<pr-dialog id="${id}"${link}><dialog aria-label="Inside">${slot}
        <button type="button" data-pr-close>Close</button></dialog></pr-dialog>`,
      options: () => undefined,
    },
    command: {
      html: (id) => `<pr-command id="${id}"><dialog aria-label="Commands"><input type="search" aria-label="Find">
        <button type="button" data-command="go">Go</button></dialog></pr-command>`,
      options: (id) => ({ run: () => log.push(id) }),
    },
    catalog: {
      html: (id, slot, link) => `<pr-catalog id="${id}"${link}><ul></ul></pr-catalog><template id="${id}-slot">${slot}</template>`,
      options: (id) => {
        let tile
        return {
          items: ['one'],
          render() {
            if (!tile) {
              tile = document.createElement('li')
              const slot = document.getElementById(id + '-slot').innerHTML
              tile.innerHTML = slot || '<button type="button" data-action="remove">Remove</button>'
              tile.querySelector('[data-action]')?.addEventListener('click', () => log.push(id))
              setUp(tile)
            }
            return tile
          },
        }
      },
    },
    favorite: {
      html: (id) => `<pr-favorite id="${id}"><button type="button">Keep</button></pr-favorite>`,
      options: (id) => ({ change: () => log.push(id) }),
    },
  }
  // Assign options from ids, before or after the tags register.
  window.setUp = (root) => {
    for (const host of root.querySelectorAll('[id]')) {
      const kind = kinds[host.localName.replace('pr-', '')]
      if (!host.localName.startsWith('pr-') || !kind || host.options) continue
      const options = kind.options(host.id, host.matches('[data-pr-link]'), host)
      if (options) host.options = options
    }
  }
  window.mount = (html) => {
    const main = document.querySelector('main')
    main.innerHTML = html
    setUp(main)
  }
  window.state = (...ids) => ids.map((id) => {
    const host = document.getElementById(id)
    return kinds[host.localName.slice(3)].selected?.(host)
  })
}

// One visitor input on one part.
async function use(page, kind, id, key = 'b') {
  if (kind === 'picker') await page.click(`#${id} > [data-key="${key}"]`)
  else if (kind === 'tabs') await page.click(`#${id}-list > [data-key="${key}"]`)
  else if (kind === 'connected') await page.click(`#${id} button[data-key="${key}"]`)
  else if (kind === 'select') await page.selectOption(`#${id}-field`, key)
  else if (kind === 'sequence') await page.click(`#${id}-next`)
  else if (kind === 'grid') {
    await page.locator(`#${id} > [data-cell="a"]`).focus()
    await page.keyboard.press(key === 'a' ? 'Home' : 'ArrowRight')
  }
}
// What this part reports for one input. Grids and plain selects report through native events.
function reports(kind, id) {
  return kind === 'grid' || kind === 'select' ? [] : [id]
}

async function open(page, id) {
  await page.evaluate((id) => {
    const dialog = document.querySelector(`#${id} dialog`)
    if (!dialog.open) dialog.showModal()
  }, id)
}

async function ready(page, ids) {
  await page.waitForFunction((ids) => ids.every((id) => {
    const host = document.getElementById(id)
    return host && (host.localName === 'pr-select' ? host.control : host.controller)
  }), ids)
  await page.evaluate(() => tick())
}

// Press the child, then the parent. Each reports once and leaves the other alone.
async function inputs(page, parent, child, label, childKey = 'b', parentKey = 'b') {
  const expected = (kind, key) => (kind === 'sequence' ? undefined : kind === 'grid' && key === 'b' ? 'b' : key)
  page.step = label
  await page.evaluate(() => log.splice(0))
  const [was] = parent === 'dialog' || parent === 'catalog' ? [] : await page.evaluate(() => state('p'))
  const before = child === 'sequence' ? (await page.evaluate(() => state('c')))[0] : null
  await use(page, child, 'c', childKey)
  await page.evaluate(() => tick())
  assert.deepEqual(await page.evaluate(() => log.splice(0)), reports(child, 'c'), label + ': child input')
  const [now] = await page.evaluate(() => state('c'))
  if (child === 'sequence') assert.notEqual(now, before, label + ': child moved')
  else assert.equal(now, expected(child, childKey), label + ': child selection')
  if (parent === 'dialog' || parent === 'catalog') return
  // A grid counts the buttons of a picker inside it as cells, so its tab stop follows them.
  if (!(parent === 'grid' && child === 'picker'))
    assert.deepEqual(await page.evaluate(() => state('p')), [was], label + ': child input left the parent alone')
  await use(page, parent, 'p', parentKey)
  await page.evaluate(() => tick())
  assert.deepEqual(await page.evaluate(() => log.splice(0)), reports(parent, 'p'), label + ': parent input')
  if (parent === 'tabs' && child === 'grid' && parentKey === 'b') {
    // The first tab owns the grid. Its Tab stop disappears while hidden,
    // then returns to the same cell when the visitor reopens the panel.
    assert.deepEqual(await page.evaluate(() => state('p', 'c')), ['b', undefined], label + ': hidden grid')
    await use(page, parent, 'p', 'a')
    await page.evaluate(() => tick())
    assert.deepEqual(await page.evaluate(() => state('p', 'c')), ['a', now], label + ': restored grid')
    assert.deepEqual(await page.evaluate(() => log.splice(0)), ['p'], label + ': only the tab reported')
    return
  }
  assert.deepEqual(await page.evaluate(() => state('p', 'c')), [parentKey, now], label + ': both selections')
}

async function hold(page, ids) {
  await page.evaluate((ids) => {
    window.held = Object.fromEntries(ids.map((id) => [id, document.getElementById(id).controller]))
  }, ids)
}
// A controller the page kept still drives its own part, and reports nothing by itself.
async function stillHeld(page, ids, label) {
  const result = await page.evaluate(async (ids) => {
    const out = []
    for (const id of ids) {
      const host = document.getElementById(id)
      const kind = host.localName.slice(3)
      const controller = held[id]
      out.push([id, 'same', controller === host.controller])
      if (kind === 'picker') controller.selectKey('a')
      else if (kind === 'tabs' || kind === 'connected') controller.select(kind === 'tabs' ? 0 : 'a')
      else if (kind === 'sequence') controller.select(0, { silent: true })
      else if (kind === 'dialog') {
        controller.open()
        out.push([id, 'opens', host.querySelector('dialog').open])
        controller.close()
        continue
      } else continue
      await tick()
      out.push([id, 'drives', kinds[kind].selected(host) === 'a'])
    }
    return out
  }, ids)
  assert.deepEqual(result.filter((row) => !row[2]), [], label + ': held controllers')
}

async function nested(page, parent, child, late) {
  await page.evaluate(([parent, child]) => {
    mount('<div id="one"><fieldset id="set">' +
      kinds[parent].html('p', kinds[child].html('c', '', ''), '') +
      '</fieldset></div><div id="two"></div>')
  }, [parent, child])
  if (late) await page.addScriptTag(script('elements'))
  const linkable = parent === 'dialog' || parent === 'catalog' ? [parent === 'dialog' ? 'p' : 'c'] : ['p', 'c']
  const ids = [...new Set(['p', ...linkable, 'c'])]
  await ready(page, ids)
  const dialogs = [parent === 'dialog' && 'p'].filter(Boolean)
  const show = async () => {
    for (const id of dialogs) await open(page, id)
  }
  await show()
  // A grid of picker cells counts them, so the outer arrow keys stay on its own cells.
  await inputs(page, parent, child, 'mounted')
  await hold(page, ids)
  const kept = async () => page.evaluate((ids) => Object.fromEntries(ids.filter((id) => !['dialog', 'catalog'].includes(
    document.getElementById(id).localName.slice(3))).map((id) => [id, state(id)[0]])), ids)
  let selection = await kept()
  const after = async (label) => {
    page.step = 'after ' + label
    await page.evaluate(() => tick())
    assert.deepEqual(await page.evaluate(() => log.splice(0)).then((log) => log.filter((id) => label !== 'redrawn' || id !== 'p' && id !== 'c')), [], label + ': no input, no report')
    // A closed dialog has no available grid cell. Opening it gives the
    // browser's autofocus target the single Tab stop.
    const closedGrid = parent === 'dialog' && child === 'grid' && label !== 'redrawn'
    assert.deepEqual(await kept(), closedGrid ? { c: undefined } : selection, label + ': selection kept')
    await stillHeld(page, ids, label)
    // Checking a held dialog controller closes it.
    await show()
    await page.evaluate(() => tick())
    if (closedGrid) {
      const focused = await page.evaluate(() => document.activeElement.dataset.cell)
      assert.deepEqual(await kept(), { c: focused ?? selection.c }, label + ': dialog entry restored')
    }
    // stillHeld chose the first key. Choose the second again by hand.
    await inputs(page, parent, child, label)
    selection = await kept()
  }

  // A framework keyed reorder moves elements within one task.
  await page.evaluate(() => {
    document.querySelectorAll('dialog[open]').forEach((d) => d.close())
    log.splice(0)
    document.querySelector('#two').append(document.querySelector('#set'))
  })
  await after('moved')

  await page.evaluate(() => {
    log.splice(0)
    for (const id of ['c', 'p']) {
      const host = document.getElementById(id)
      kinds[host.localName.slice(3)].redraw?.(host)
    }
  })
  await ready(page, ids)
  // A redrawn grid starts its one tab stop on the first cell again.
  for (const id of Object.keys(selection))
    if ((id === 'p' ? parent : child) === 'grid') selection[id] = 'a'
  await after('redrawn')

  // Disabling and enabling again changes nothing the visitor chose.
  await page.evaluate(async () => {
    document.querySelectorAll('dialog[open]').forEach((d) => d.close())
    log.splice(0)
    document.querySelector('#set').disabled = true
    await tick()
    document.querySelector('#set').disabled = false
  })
  await after('disabled and enabled')

  // Removed long enough to release, then put back. Controllers are new, and nothing doubles.
  await page.evaluate(async () => {
    document.querySelectorAll('dialog[open]').forEach((d) => d.close())
    const set = document.querySelector('#set')
    const parent = set.parentElement
    set.remove()
    await tick()
    parent.append(set)
  })
  page.step = 'after removal'
  await ready(page, ids)
  await show()
  // The parent first: its first tab holds the child.
  for (const [id, kind] of [['p', parent], ['c', child]]) {
    if (kind === 'picker' || kind === 'tabs') await use(page, kind, id, 'a')
  }
  await inputs(page, parent, child, 'remounted')

  // The whole markup written again makes new elements. Old controllers stay quiet.
  await hold(page, ids)
  await page.evaluate(() => {
    document.querySelectorAll('dialog[open]').forEach((d) => d.close())
    const set = document.querySelector('#set')
    const html = set.innerHTML.replace(/ (aria-pressed|aria-selected|tabindex|data-pr-host)="[^"]*"/g, '')
    set.innerHTML = ''
    set.innerHTML = html.replace(/<(svg)[\s\S]*?<\/\1>/g, '')
    for (const map of set.querySelectorAll('pr-connected')) map.replaceChildren()
    for (const list of set.querySelectorAll('pr-catalog > ul')) list.replaceChildren()
    setUp(set)
    log.splice(0)
  })
  await ready(page, ids)
  await show()
  await inputs(page, parent, child, 'rewritten')
}

// A Close, command, catalog or favorite button belongs to itself, never to the picker around it.
// A grid counts it as one more cell, so its tab stop may follow the visitor there.
async function helperButtons(page, parent, part) {
  await page.evaluate(([parent, part]) => {
    mount(kinds[parent].html('p', kinds[part].html('h', '', ''), ''))
  }, [parent, part])
  await ready(page, ['p', 'h'])
  await page.evaluate(async () => {
    log.splice(0)
    window.before = [state('p')[0], document.getElementById('p').controller]
  })
  if (part === 'dialog' || part === 'command') await open(page, 'h')
  const target = {
    dialog: '#h [data-pr-close]', command: '#h [data-command]',
    catalog: '#h [data-action]', favorite: '#h button',
  }[part]
  if (part === 'dialog') await page.evaluate(() => Playroom.bindDialogs(document.querySelector('main')))
  await page.click(target)
  await page.evaluate(() => tick())
  assert.deepEqual(await page.evaluate((grid) => [log.splice(0), grid || state('p')[0] === before[0]], parent === 'grid'),
    [part === 'dialog' ? [] : ['h'], true], 'only the ' + part + ' acts')
  assert.equal(await page.getAttribute(target, 'aria-pressed').catch(() => null),
    part === 'favorite' ? 'true' : null, 'the choice around it leaves the button alone')
  // The outer control still works from its own two buttons.
  await use(page, parent, 'p')
  await page.evaluate(() => tick())
  assert.deepEqual(await page.evaluate(() => [log.splice(0), state('p')[0]]),
    [parent === 'picker' ? ['p'] : [], 'b'])
}

// Linked controls inside a component, under one owner or a nested owner of their own.
async function linked(page, child, order, late) {
  await page.evaluate(([child, order]) => {
    const menu = (name, id) => `<select id="${id}" data-pr-link="${name}"><option>a</option><option>b</option></select>
      <output id="${id}-out" data-pr-output="${name}"></output>`
    const name = order === 'one owner' ? 'inner' : 'shared'
    mount(`<div id="one"><pr-picker id="p" data-pr-link="${name === 'shared' ? 'shared' : 'outer'}">
        <button type="button" data-key="a">a</button><button type="button" data-key="b">b</button>
        <fieldset id="card">${kinds[child].html('c', '', ` data-pr-link="${name}"`)}${menu(name, 'm')}</fieldset>
      </pr-picker>${menu(name === 'shared' ? 'shared' : 'outer', 'n')}</div><div id="two"></div>`)
    const owner = (key, node) => (window[key] = Playroom.autoLinks(node, {
      onChange: (e) => log.push(key + ' ' + e.value),
      onError: (e) => log.push(key + ' error ' + e.message),
    }))
    const main = document.querySelector('main')
    window.start = () => {
      if (order === 'one owner') return owner('outer', main)
      if (order === 'inner first') owner('inner', card)
      owner('outer', main)
      if (order === 'outer first') owner('inner', card)
    }
    start()
    window.later = () => order === 'inner later' && !window.inner && owner('inner', card)
  }, [child, order])
  if (late) await page.addScriptTag(script('elements'))
  await ready(page, ['p', 'c'])
  await page.evaluate(() => tick())
  await page.evaluate(async () => {
    later()
    await tick()
  })
  const inner = order === 'one owner' ? 'outer' : 'inner'
  const chosen = () => page.evaluate(() => [state('c')[0], m.value, document.getElementById('m-out').value,
    state('p')[0], n.value, document.getElementById('n-out').value])
  // Start every order from the same choice before counting.
  await page.selectOption('#m', 'a')
  await page.selectOption('#n', 'a')
  await page.evaluate(async () => {
    await tick()
    log.splice(0)
  })
  const round = async (label) => {
    page.step = label
    await page.selectOption('#m', 'a')
    await page.selectOption('#n', 'a')
    await page.evaluate(() => tick())
    await page.evaluate(() => log.splice(0))
    await use(page, child, 'c')
    await page.evaluate(() => tick())
    const own = (await page.evaluate(() => log.splice(0))).filter((line) => line !== 'c')
    assert.deepEqual(own, [inner + ' b'], label + ': one save from the child')
    assert.deepEqual(await chosen(), ['b', 'b', 'b', 'a', 'a', 'a'], label + ': only its group moved')
    await use(page, 'picker', 'p')
    await page.evaluate(() => tick())
    assert.deepEqual((await page.evaluate(() => log.splice(0))).filter((line) => line !== 'p'),
      ['outer b'], label + ': one save from the parent')
    assert.deepEqual(await chosen(), ['b', 'b', 'b', 'b', 'b', 'b'], label + ': both groups')
    await page.selectOption('#m', 'a')
    await page.evaluate(() => tick())
    assert.deepEqual((await page.evaluate(() => log.splice(0))).filter((line) => line !== 'c' && line !== 'p'),
      [inner + ' a'], label + ': one save from the menu')
    await page.selectOption('#m', 'b')
    await page.evaluate(() => tick())
    assert.deepEqual((await page.evaluate(() => log.splice(0))).filter((line) => line !== 'c' && line !== 'p'),
      [inner + ' b'], label + ': again')
  }
  await round('mounted')
  const unchanged = async (label) => {
    page.step = 'after ' + label
    await page.evaluate(() => tick())
    assert.deepEqual((await page.evaluate(() => log.splice(0))).filter((line) => line !== 'c' && line !== 'p'),
      [], label + ': no save and no error without input')
    assert.deepEqual(await chosen(), ['b', 'b', 'b', 'b', 'b', 'b'], label + ': selection kept')
  }
  await hold(page, child === 'select' ? ['p'] : ['p', 'c'])
  const held = async (label) => assert.deepEqual(await page.evaluate(() =>
    Object.entries(held).filter(([id, c]) => document.getElementById(id).controller !== c).map(([id]) => id)),
  [], label + ': held controllers')

  await page.evaluate(() => two.append(one))
  await unchanged('moved')
  await held('moved')
  await round('moved')

  await page.evaluate((child) => {
    kinds[child].redraw?.(document.getElementById('c'))
    kinds.picker.redraw(document.getElementById('p'))
  }, child)
  await unchanged('redrawn')
  await held('redrawn')
  await round('redrawn')

  await page.evaluate(async () => {
    log.splice(0)
    card.disabled = true
    await tick()
    window.inner?.refresh()
    outer.refresh()
    await tick()
    card.disabled = false
  })
  await unchanged('disabled and enabled')
  await held('disabled and enabled')
  await round('disabled and enabled')

  await page.evaluate(async () => {
    window.inner?.destroy()
    outer.destroy()
    delete window.inner
    await tick()
    start()
    await tick()
    later()
  })
  await unchanged('owners remounted')
  await held('owners remounted')
  await round('owners remounted')

  await page.evaluate(async () => {
    const node = document.getElementById('one')
    const parent = node.parentElement
    node.remove()
    await tick()
    parent.append(node)
  })
  await ready(page, ['p', 'c'])
  await page.evaluate(() => tick())
  await page.evaluate(() => log.splice(0))
  await round('elements remounted')
}

function pair() {
  return `<select id="m" data-pr-link="f"><option>a</option><option>b</option></select>
    <output data-pr-output="f"></output>`
}

// Only a new choice, a reconnect or a destroyed owner may stop a save in flight.
async function pendingSave(page) {
  const result = await page.evaluate(async (pair) => {
    mount(`<pr-picker id="p" data-pr-link="f"><button type="button" data-key="a"><span>a</span></button>
      <button type="button" data-key="b">b</button>
      <pr-dialog id="h"><dialog aria-label="Help"><div id="notes"></div></dialog></pr-dialog>
      <pr-catalog id="k"><ul></ul></pr-catalog><section id="own" data-pr-scope></section>
      <pr-favorite id="v"><button type="button">Keep</button></pr-favorite></pr-picker>
      <div id="around">${pair}</div>`)
    const saves = []
    const links = Playroom.autoLinks(document.querySelector('main'), { onChange: e => saves.push(e.signal) })
    await tick()
    p.querySelector('[data-key=b]').click()
    const out = []
    const edit = async (name, act) => {
      act()
      await tick()
      out.push([name, links.groups.find((g) => g.name === 'f').status, saves[0].aborted])
    }
    await edit('label', () => (p.querySelector('span').textContent = 'Saving'))
    await edit('dialog content', () => (notes.innerHTML = '<button type="button">More</button>'))
    await edit('catalog tiles', () => (k.querySelector('ul').innerHTML = '<li><button type="button">x</button></li>'))
    await edit('nested scope', () => (own.innerHTML = '<button type="button">y</button>'))
    await edit('a command', () => p.insertAdjacentHTML('beforeend', '<button type="button" data-pr-command>?</button>'))
    await edit('an unrelated fieldset', () => around.insertAdjacentHTML('beforeend', '<fieldset disabled></fieldset>'))
    // The save that a moved control started goes on.
    await edit('moved into a wrapper', () => {
      const box = document.createElement('div')
      p.before(box)
      box.append(p)
    })
    await edit('another option', () => {
      m.add(new Option('c'))
      p.insertAdjacentHTML('beforeend', '<button type="button" data-key="c">c</button>')
    })
    await edit('saved choice removed', () => {
      m.querySelector('option:checked').remove()
      p.querySelector('[data-key=b]').remove()
    })
    if (saves.length !== 1) throw Error('Unexpected save count after redraw: ' + saves.length)
    return out
  }, pair())
  assert.deepEqual(result, [
    ['label', 'ready', false],
    ['dialog content', 'ready', false],
    ['catalog tiles', 'ready', false],
    ['nested scope', 'ready', false],
    ['a command', 'ready', false],
    ['an unrelated fieldset', 'ready', false],
    ['moved into a wrapper', 'ready', false],
    // Adding an unrelated option preserves the live choice. Losing that
    // choice must still cancel the original write.
    ['another option', 'ready', false],
    ['saved choice removed', 'ready', true],
  ])
}

// Disabling the controls while a save runs is not a new choice.
async function pausedWhileSaving(page) {
  for (const how of ['fieldset', 'buttons', 'menu']) {
    const result = await page.evaluate(async ([how, pair]) => {
      mount(`<fieldset id="set"><pr-picker id="p" data-pr-link="f">
        <button type="button" data-key="a">a</button><button type="button" data-key="b">b</button></pr-picker>
        ${pair}</fieldset>`)
      const signals = []
      const disable = (on) => {
        if (how === 'fieldset') set.disabled = on
        else if (how === 'menu') m.disabled = on
        else for (const el of p.querySelectorAll('button')) el.disabled = on
      }
      const links = Playroom.autoLinks(document.querySelector('main'), {
        onChange: (e) => {
          signals.push(e.signal)
          disable(true)
        },
      })
      await tick()
      p.querySelector('[data-key=b]').click()
      await tick()
      links.refresh()
      const state = () => [links.groups[0].status, links.groups[0].value, m.value, signals.length, signals[0].aborted]
      const during = state()
      disable(false)
      await tick()
      const after = state()
      m.value = 'a'
      m.dispatchEvent(new Event('change', { bubbles: true }))
      await tick()
      const next = [p.querySelector('[aria-pressed=true]').dataset.key, signals.length, signals[0].aborted]
      links.destroy()
      return { during, after, next }
    }, [how, pair()])
    assert.deepEqual(result, {
      during: ['ready', 'b', 'b', 1, false],
      after: ['ready', 'b', 'b', 1, false],
      next: ['a', 2, true],
    }, how)
  }
}

// One disabled choice calls for a silent fallback. A whole paused picker
// follows the menu's real reset when it comes back.
async function resetWhilePaused(page) {
  for (const [how, start] of [['button', 'b'], ['button', 'c'], ['fieldset', 'b']]) {
    const result = await page.evaluate(async ({ how, start }) => {
      mount(`<form><select id="m" data-pr-link="f"><option>a</option><option>b</option><option>c</option></select>
        <fieldset id="set"><pr-picker id="p" data-pr-link="f"><button type="button" data-key="a">a</button>
        <button type="button" data-key="b">b</button><button type="button" data-key="c">c</button></pr-picker></fieldset></form>`)
      const saves = []
      const links = Playroom.autoLinks(document.querySelector('main'), { onChange: ({ value }) => saves.push(value) })
      await tick()
      p.querySelector('[data-key=' + start + ']').click()
      const disable = (on) => {
        if (how === 'fieldset') set.disabled = on
        else p.querySelector('[data-key=a]').disabled = on
      }
      // The reset takes two timers to settle.
      const settled = () => new Promise((done) => setTimeout(done, 50))
      disable(true)
      await tick()
      m.form.reset()
      await settled()
      const reset = m.value
      disable(false)
      await settled()
      const pressed = p.querySelector('[aria-pressed=true]').dataset.key
      const out = [links.groups[0].status, reset, links.groups[0].value, m.value, pressed, saves]
      links.destroy()
      return out
    }, { how, start })
    const key = how === 'button' ? 'b' : 'a'
    const saves = how === 'button' ? [start] : [start, 'a']
    assert.deepEqual(result, ['ready', key, key, key, key, saves], how + ' from ' + start)
  }
}

// A group that mounts disabled must come alive when it is enabled.
async function startsDisabled(page) {
  for (const how of ['fieldset', 'field element']) {
    const result = await page.evaluate(async ([how, pair]) => {
      const inner = `<pr-picker id="p" data-pr-link="f"><button type="button" data-key="a">a</button>
        <button type="button" data-key="b">b</button></pr-picker>`
      mount((how === 'fieldset' ? `<fieldset id="set" disabled>${inner}</fieldset>`
        : `<pr-field id="set" disabled><fieldset>${inner}</fieldset></pr-field>`) + pair)
      await tick()
      const saves = []
      const links = Playroom.autoLinks(document.querySelector('main'), { onChange: (e) => saves.push(e.value) })
      await tick()
      set.disabled = false
      await tick()
      const status = links.groups[0].status
      p.querySelector('[data-key=b]').click()
      links.destroy()
      return [status, m.value, saves]
    }, [how, pair()])
    assert.deepEqual(result, ['ready', 'b', ['b']], how)
  }
}

// A full refresh retries what failed, without a save or a second error for what still fails.
async function retried(page) {
  const result = await page.evaluate(async (pair) => {
    mount(pair)
    const blocker = Playroom.linkControls ? Playroom.linkControls({ other: m }) : null
    let first
    const problems = []
    const main = document.querySelector('main')
    const holder = blocker || Playroom.autoLinks(main)
    const links = Playroom.autoLinks(main, { onError: (e) => problems.push(e.status) })
    first = links.groups[0].status
    main.append(document.createElement('br'))
    await tick()
    links.refresh()
    const quiet = problems.length
    holder.destroy()
    links.refresh()
    return [first, quiet, links.groups[0].status, problems.length]
  }, pair())
  assert.deepEqual(result, ['error', 1, 'ready', 1])
}

// Move a control to another scope and read that scope at once.
async function movedScope(page) {
  const result = await page.evaluate(async () => {
    const side = (id, field) => `<section data-pr-scope id="${id}"><select id="${field}" data-pr-link="f">
      <option>a</option><option>b</option></select><output data-pr-output="f"></output></section>`
    mount(side('one', 'm') + side('two', 'n'))
    const links = Playroom.autoLinks(document.querySelector('main'))
    m.value = 'b'
    m.dispatchEvent(new Event('change', { bubbles: true }))
    two.append(m)
    const now = links.refresh('f', two)
    await tick()
    const later = links.groups.map((g) => [g.scope.id, g.status, g.controls.length])
    n.value = 'b'
    n.dispatchEvent(new Event('change', { bubbles: true }))
    return [now.status, later, m.value]
  })
  assert.deepEqual(result, ['ready', [['one', 'waiting', 0], ['two', 'ready', 2]], 'b'])
}

// A wrapper that is replaced whole keeps the controller and the choice.
async function redrawnWrapper(page) {
  const result = await page.evaluate(async () => {
    mount(`<pr-picker id="p"><div data-pr-root><button type="button" data-key="a">a</button>
      <button type="button" data-key="b">b</button></div></pr-picker>
      <pr-tabs id="t"><div role="tablist"><button type="button" role="tab" aria-controls="x">x</button>
      <button type="button" role="tab" aria-controls="y">y</button></div></pr-tabs><div id="x">X</div><div id="y">Y</div>
      <pr-dialog id="h"><dialog aria-label="Help">Help</dialog></pr-dialog>
      <pr-catalog id="k"><ul></ul></pr-catalog><input type="search" id="q" aria-label="Find">`)
    k.options = { items: [{ name: 'kite' }, { name: 'owl' }], search: q, searchFields: ['name'],
      render: (item) => Object.assign(document.createElement('li'), { textContent: item.name }) }
    await tick()
    const held = [p, t, h, k].map((el) => el.controller)
    p.controller.selectKey('b')
    t.controller.select(1)
    p.innerHTML = '<div data-pr-root><button type="button" data-key="a">a</button><button type="button" data-key="b">b</button></div>'
    t.innerHTML = '<div role="tablist"><button type="button" role="tab" aria-controls="x">x</button><button type="button" role="tab" aria-controls="y">y</button></div>'
    h.innerHTML = '<dialog aria-label="Help">New help</dialog>'
    k.innerHTML = '<ul></ul>'
    await tick()
    const same = [p, t, h, k].map((el, i) => el.controller === held[i])
    const kept = [p.querySelector('[aria-pressed=true]')?.dataset.key,
      t.querySelector('[aria-selected=true]')?.textContent, x.hidden, y.hidden]
    held[0].selectKey('a')
    held[1].select(0)
    held[2].open()
    const opened = h.querySelector('dialog').open
    held[2].close()
    q.value = 'owl'
    q.dispatchEvent(new Event('input'))
    // A bare tablist whose tabs arrive later still sets up.
    document.querySelector('main').insertAdjacentHTML('beforeend', '<pr-tabs id="bare"></pr-tabs><div id="m1">1</div>')
    await tick()
    bare.innerHTML = '<button type="button" role="tab" aria-controls="m1">m</button>'
    await tick()
    // The redraw event names the controller the page already holds.
    let reported
    p.addEventListener('pr-redraw', (event) => (reported = event.detail.controller))
    p.querySelector('[data-pr-root]').insertAdjacentHTML('beforeend', '<button type="button" data-key="c">c</button>')
    await tick()
    return [reported === held[0], same, kept, held[0].index, p.querySelector('[aria-pressed=true]')?.dataset.key, x.hidden, opened,
      [...k.querySelectorAll('li')].map((li) => li.textContent), held[3].visible.map((item) => item.name),
      [bare.getAttribute('role'), typeof bare.controller?.select]]
  })
  assert.deepEqual(result, [true, [true, true, true, true], ['b', 'y', true, false], 0, 'a', false, true,
    ['owl'], ['owl'], ['tablist', 'function']])
}

// Edits made while an element is off the page apply when it returns in the same task.
async function detachedChanges(page) {
  const result = await page.evaluate(async () => {
    mount(`<pr-picker id="p"><button type="button" data-key="a">a</button><button type="button" data-key="b">b</button></pr-picker>
      <pr-button id="z"><button type="button">Go</button></pr-button>`)
    await tick()
    const main = document.querySelector('main')
    const picker = p
    const button = z
    const controller = picker.controller
    picker.remove()
    const gone = [picker.controller, picker.control, picker.hasAttribute('data-pr-host')]
    log.splice(0)
    picker.querySelector('[data-key=b]').click()
    const silent = log.length
    picker.setAttribute('active', '1')
    main.append(picker)
    await tick()
    const applied = [picker.controller.index, picker.hasAttribute('data-pr-host')]
    // A move is not a new element. It announces nothing.
    let ready = 0
    picker.addEventListener('pr-ready', () => ready++)
    const kept = picker.controller
    picker.remove()
    main.append(picker)
    await tick()
    const again = [ready, picker.controller === kept]
    button.remove()
    button.innerHTML = '<button type="button">Again</button>'
    main.append(button)
    await tick()
    const rewrapped = [button.control === button.querySelector('button'), button.control.classList.contains('pr-button')]
    picker.remove()
    await tick()
    const released = [picker.controller, picker.querySelector('[aria-pressed]'), controller.selectKey('b')]
    // Moved while still waiting for load, an element still reports its mistake after load.
    Object.defineProperty(document, 'readyState', { get: () => 'interactive', configurable: true })
    main.insertAdjacentHTML('beforeend', '<div id="aside"></div><pr-catalog id="k"><ul></ul></pr-catalog>')
    let problems = 0
    document.getElementById('k').addEventListener('pr-error', () => problems++)
    await tick()
    aside.append(document.getElementById('k'))
    await tick()
    delete document.readyState
    dispatchEvent(new Event('load'))
    await tick()
    return { gone, silent, applied, again, rewrapped, released, problems }
  })
  assert.deepEqual(result, {
    gone: [undefined, undefined, false],
    silent: 0,
    applied: [1, true],
    again: [0, true],
    rewrapped: [true, true],
    released: [undefined, null, false],
    problems: 1,
  })
}

// New options from an element's own first draw still apply from the start.
async function optionsWhileMounting(page) {
  const result = await page.evaluate(async () => {
    const tabs = document.createElement('pr-tabs')
    tabs.innerHTML = '<div role="tablist"><button type="button" role="tab" aria-controls="one">1</button>' +
      '<button type="button" role="tab" aria-controls="two">2</button></div><div id="one">1</div><div id="two">2</div>'
    let calls = 0
    tabs.options = { active: 0, change: () => {
      if (!calls++) tabs.options = { ...tabs.options, active: 1 }
    } }
    document.querySelector('main').append(tabs)
    await tick()
    return [calls > 0, tabs.querySelector('[aria-selected="true"]').textContent]
  })
  assert.deepEqual(result, [true, '2'])
}

// A control with everything off is passed over. It never puts back what the visitor chose.
async function disabledMember(page) {
  for (const partner of ['picker', 'tabs']) {
    for (const how of ['buttons', 'fieldset']) {
      const result = await page.evaluate(async ([partner, how]) => {
        const buttons = (role) => ['a', 'b'].map((k) =>
          `<button type="button" data-key="${k}"${role ? ` role="tab" aria-controls="t-${k}"` : ''}>${k}</button>`).join('')
        const inner = partner === 'picker' ? `<pr-picker id="p" data-pr-link="f">${buttons()}</pr-picker>`
          : `<pr-tabs id="p" data-pr-link="f"><div role="tablist">${buttons(true)}</div>
             <div id="t-a">A</div><div id="t-b">B</div></pr-tabs>`
        document.querySelector('main').innerHTML = `<form><select id="m" name="m" data-pr-link="f">
          <option>a</option><option>b</option></select><fieldset id="set">${inner}</fieldset></form>`
        const saves = []
        const links = Playroom.autoLinks(document.querySelector('main'), { onChange: (e) => saves.push(e.value) })
        await tick()
        const disable = async (on) => {
          if (how === 'fieldset') set.disabled = on
          else for (const el of p.querySelectorAll('button')) el.disabled = on
          await tick()
        }
        const shown = () => p.querySelector('[aria-pressed="true"], [aria-selected="true"]').dataset.key
        const sent = () => new FormData(m.form).get('m')
        const choose = async (key) => {
          m.value = key
          m.dispatchEvent(new Event('change', { bubbles: true }))
          await tick()
        }
        await disable(true)
        await choose('b')
        const chosen = [sent(), saves.join()]
        await disable(false)
        const back = [sent(), shown()]
        await disable(true)
        m.form.reset()
        await tick()
        const reset = sent()
        await disable(false)
        const after = [sent(), shown(), links.groups[0].status]
        links.destroy()
        return { chosen, back, reset, after }
      }, [partner, how])
      assert.deepEqual(result, {
        chosen: ['b', 'b'], back: ['b', 'b'], reset: 'a', after: ['a', 'a', 'ready'],
      }, partner + ', ' + how)
    }
  }
  // Two pickers with one off, and a group that mounts that way.
  const result = await page.evaluate(async () => {
    const buttons = '<button type="button" data-key="a">a</button><button type="button" data-key="b">b</button>'
    document.querySelector('main').innerHTML = `<pr-picker id="p" data-pr-link="f">${buttons.replaceAll('<button', '<button disabled')}</pr-picker>
      <pr-picker id="q" data-pr-link="f">${buttons}</pr-picker><select id="m" data-pr-link="f"><option>a</option><option selected>b</option></select>`
    await tick()
    const links = Playroom.autoLinks(document.querySelector('main'))
    await tick()
    const pressed = (host) => host.querySelector('[aria-pressed="true"]')?.dataset.key
    const mounted = [links.groups[0].status, m.value, pressed(q)]
    q.querySelector('[data-key="a"]').click()
    const clicked = [pressed(q), m.value]
    for (const el of p.querySelectorAll('button')) el.disabled = false
    await tick()
    const resumed = pressed(p)
    links.destroy()
    return { mounted, clicked, resumed }
  })
  assert.deepEqual(result, { mounted: ['ready', 'b', 'b'], clicked: ['a', 'a'], resumed: 'a' })
  // A disabled select is off too. Its own value is where the group starts.
  for (const how of ['select', 'fieldset']) {
    const result = await page.evaluate(async (how) => {
      document.querySelector('main').innerHTML = `<fieldset id="set"><select id="m" data-pr-link="f">
        <option>a</option><option>b</option></select></fieldset><pr-picker id="p" data-pr-link="f" active="1">
        <button type="button" data-key="a">a</button><button type="button" data-key="b">b</button></pr-picker>`
      const target = how === 'select' ? m : set
      target.disabled = true
      await tick()
      const links = Playroom.autoLinks(document.querySelector('main'))
      await tick()
      const pressed = () => p.querySelector('[aria-pressed="true"]').dataset.key
      const mounted = [links.groups[0].status, links.groups[0].value]
      p.querySelector('[data-key="b"]').click()
      await tick()
      const clicked = pressed()
      target.disabled = false
      await tick()
      const resumed = [m.value, pressed()]
      links.destroy()
      return { mounted, clicked, resumed }
    }, how)
    assert.deepEqual(result, { mounted: ['ready', 'a'], clicked: 'b', resumed: ['b', 'b'] }, 'disabled ' + how)
  }
}

// A link made by hand still refuses a choice that one of its controls cannot take.
async function explicitDisabledMember(page) {
  await page.addScriptTag(script('links'))
  const result = await page.evaluate(async () => {
    document.querySelector('main').innerHTML = `<select id="m"><option>a</option><option>b</option></select>
      <fieldset id="set"><pr-picker id="p"><button type="button" data-key="a">a</button>
      <button type="button" data-key="b">b</button></pr-picker></fieldset>`
    await tick()
    const link = Playroom.linkControls({ f: [m, p] })
    set.disabled = true
    m.value = 'b'
    m.dispatchEvent(new Event('change', { bubbles: true }))
    const off = [m.value, link.restore({ f: 'b' })]
    set.disabled = false
    return { off, on: [link.restore({ f: 'b' }), m.value] }
  })
  assert.deepEqual(result, { off: ['a', false], on: [true, 'b'] })
}

// A movable panel stays inside whichever board holds it now.
async function movedPanel(page) {
  const result = await page.evaluate(async () => {
    document.querySelector('main').innerHTML = `<style>.board{position:relative;width:120px;height:100px}
      #two{width:500px;height:300px} pr-movable{position:absolute;display:block;width:80px;height:40px;left:10px;top:10px}
      </style><div class="board" id="one"><pr-movable id="mv" tabindex="0">panel</pr-movable></div><div class="board" id="two"></div>`
    await tick()
    two.append(mv)
    one.hidden = true
    await tick()
    const at = () => [mv.style.left, mv.style.top]
    mv.controller.place(300, 200)
    const placed = at()
    mv.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    const arrowed = at()
    two.style.width = '200px'
    await tick()
    await tick()
    return { placed, arrowed, resized: at() }
  })
  assert.deepEqual(result, { placed: ['300px', '200px'], arrowed: ['308px', '200px'], resized: ['120px', '200px'] })
}

// Helper buttons step aside only where there are other choices. A grid counts every cell.
async function choicesInHelpers(page) {
  const result = await page.evaluate(async () => {
    const main = document.querySelector('main')
    const tile = (item) => {
      const li = document.createElement('li')
      li.innerHTML = `<button type="button" data-key="${item.id}">${item.id}</button>
        <button type="button" data-action="remove">Remove</button>`
      return li
    }
    const catalog = (id) => {
      document.getElementById(id).options = { items: [{ id: 'a' }, { id: 'b' }], render: tile }
    }
    const pressed = (host) => host.querySelector('[aria-pressed="true"]')?.dataset.key ?? null
    const right = (button) => {
      button.focus()
      button.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
      return document.activeElement.textContent
    }
    // Keyed choices in a catalog, linked.
    main.innerHTML = `<select id="m" data-pr-link="f"><option>a</option><option>b</option></select>
      <pr-picker id="p" data-pr-link="f"><pr-catalog id="c"><ul></ul></pr-catalog></pr-picker>`
    catalog('c')
    await tick()
    const links = Playroom.autoLinks(main)
    await tick()
    p.querySelector('[data-key="b"]').click()
    const linked = [links.groups[0].status, m.value, pressed(p)]
    links.destroy()
    // Choices without keys in a dialog menu.
    main.innerHTML = `<pr-picker id="p"><dialog id="d"><button type="button">x</button><button type="button">y</button></dialog></pr-picker>`
    const seen = []
    p.options = { change: (i) => seen.push(i) }
    await tick()
    d.show()
    d.querySelectorAll('button')[1].click()
    const menu = [seen.join(), p.controller.index]
    // Keyed choices in a dialog menu leave its Close button alone.
    main.innerHTML = `<pr-picker id="p"><dialog id="d"><button type="button" data-key="a">a</button>
      <button type="button" data-key="b">b</button><button type="button" id="shut" data-pr-close>Close</button></dialog></pr-picker>`
    await tick()
    d.show()
    d.querySelector('[data-key="b"]').click()
    shut.click()
    const closing = [p.controller.index, shut.getAttribute('aria-pressed')]
    // Arrow keys cross a catalog and favorite cells.
    main.innerHTML = `<pr-grid id="g" columns="4"><pr-catalog id="c"><ul></ul></pr-catalog></pr-grid>
      <pr-grid id="h" columns="2"><pr-favorite><button type="button">one</button></pr-favorite>
      <pr-favorite><button type="button">two</button></pr-favorite></pr-grid>`
    catalog('c')
    await tick()
    const cells = [right(g.querySelector('[data-key="a"]')), right(h.querySelector('button'))]
    return { linked, menu, closing, cells }
  })
  assert.deepEqual(result, {
    linked: ['ready', 'b', 'b'], menu: ['1', 1], closing: [1, null], cells: ['Remove', 'two'],
  })
}

// A manual dialog is the page's own. A move does not close it.
async function manualDialogMoves(page) {
  const result = await page.evaluate(async () => {
    mount('<pr-dialog id="h" manual><dialog id="d">chat</dialog></pr-dialog><aside id="dock"></aside>')
    await tick()
    let closes = 0
    d.addEventListener('close', () => closes++)
    d.show()
    dock.append(h)
    await tick()
    return [d.open, closes]
  })
  assert.deepEqual(result, [true, 0])
}

// A new catalog appended before the old one goes still has the last word in a shared list.
async function replacedCatalog(page) {
  const result = await page.evaluate(async () => {
    document.querySelector('main').innerHTML = '<ul id="results"><li>loading</li></ul><div id="slot"></div>'
    const make = (name) => {
      const el = document.createElement('pr-catalog')
      el.options = { items: [{ name }], list: results, render: (item) => {
        const li = document.createElement('li')
        li.textContent = item.name
        return li
      } }
      return el
    }
    const first = make('old')
    slot.append(first)
    await tick()
    const next = make('new')
    slot.append(next)
    first.remove()
    await tick()
    const swapped = results.textContent
    next.remove()
    await tick()
    return [swapped, results.textContent]
  })
  assert.deepEqual(result, ['new', 'loading'])
}

// An option that is disabled by itself stays unavailable while its select is disabled.
async function disabledOption(page) {
  await page.addScriptTag({ path: 'dist/links.js' })
  for (const owner of ['automatic', 'by hand']) {
    for (const where of ['option', 'optgroup']) {
      const result = await page.evaluate(async ([owner, where]) => {
        const main = document.querySelector('main')
        const b = where === 'option' ? '<option disabled>b</option>' : '<optgroup label="Gone" disabled><option>b</option></optgroup>'
        main.innerHTML = `<form><select id="m" name="m" data-pr-link="f"><option>a</option>${b}</select>
          <pr-picker id="p" data-pr-link="f"><button type="button" data-key="a">a</button><button type="button" data-key="b">b</button></pr-picker></form>`
        await tick()
        const links = owner === 'automatic' ? Playroom.autoLinks(main) : Playroom.linkControls({ f: [m, p] })
        await tick()
        const now = () => [m.value, p.querySelector('[aria-pressed="true"]').dataset.key]
        const seen = []
        for (const off of [false, true]) {
          m.disabled = off
          await tick()
          p.querySelector('[data-key="b"]').click()
          await tick()
          seen.push(now())
        }
        m.disabled = false
        await tick()
        seen.push(now(), new FormData(m.form).get('m'))
        links.destroy()
        return seen
      }, [owner, where])
      assert.deepEqual(result, [['a', 'a'], ['a', 'a'], ['a', 'a'], 'a'], owner + ', ' + where)
    }
  }
}

// A disabled select holds a saved value, such as in a server-rendered read-only or loading form.
async function savedValue(page) {
  const select = (attrs) => `<select id="m" name="plan" ${attrs} data-pr-link="plan"><option>free</option>
    <option selected>pro</option></select>`
  const tabs = `<pr-tabs id="t" data-pr-link="plan"><div role="tablist">
    <button type="button" role="tab" data-key="free" aria-controls="p-free">Free</button>
    <button type="button" role="tab" data-key="pro" aria-controls="p-pro">Pro</button></div>
    <div id="p-free">Free details</div><div id="p-pro">Pro details</div></pr-tabs>`
  const picker = `<pr-picker id="t" data-pr-link="plan"><button type="button" data-key="free">free</button>
    <button type="button" data-key="pro">pro</button></pr-picker>`
  for (const [how, html] of [
    ['select, tabs', `<form id="f">${select('disabled')}</form>${tabs}`],
    ['fieldset select, tabs', `<form id="f"><fieldset id="set" disabled>${select('')}</fieldset></form>${tabs}`],
    ['select, picker', `<form id="f">${select('disabled')}</form>${picker}`],
    ['select, then an enabled select', `<form id="f">${select('disabled')}</form><select id="t" data-pr-link="plan">
      <option>free</option><option>pro</option></select>`],
    ['whole form', `<form id="f"><fieldset id="set" disabled>${select('')}${picker}</fieldset></form>`],
  ]) {
    const result = await page.evaluate(async (html) => {
      document.querySelector('main').innerHTML = html
      await tick()
      const links = Playroom.autoLinks(document.querySelector('main'))
      await tick()
      const view = () => t.localName === 'select' ? t.value
        : t.querySelector('[aria-selected="true"], [aria-pressed="true"]')?.dataset.key
      const mounted = [links.groups[0].status, m.value, view()]
      const off = document.getElementById('set') || m
      off.disabled = false
      await tick()
      const opened = [new FormData(f).get('plan'), view()]
      links.destroy()
      return { mounted, opened }
    }, html)
    assert.deepEqual(result, { mounted: ['ready', 'pro', 'pro'], opened: ['pro', 'pro'] }, how)
  }
}

// A value the app loads into a disabled select is not written over when the form opens up.
async function loadedWhileOff(page) {
  const result = await page.evaluate(async () => {
    document.querySelector('main').innerHTML = `<form id="f"><fieldset id="set" disabled>
      <select id="m" name="plan" data-pr-link="plan"><option>free</option><option>pro</option></select>
      <pr-picker id="t" data-pr-link="plan"><button type="button" data-key="free">free</button>
      <button type="button" data-key="pro">pro</button></pr-picker></fieldset></form>`
    await tick()
    const links = Playroom.autoLinks(document.querySelector('main'))
    await tick()
    m.value = 'pro'
    set.disabled = false
    await tick()
    const opened = [m.value, new FormData(f).get('plan')]
    t.querySelector('[data-key="free"]').click()
    await tick()
    const chosen = m.value
    // A change event tells the others, even while the select is off.
    set.disabled = true
    await tick()
    m.value = 'pro'
    m.dispatchEvent(new Event('change', { bubbles: true }))
    await tick()
    const told = t.querySelector('[aria-pressed="true"]').dataset.key
    links.destroy()
    return { opened, chosen, told }
  })
  assert.deepEqual(result, { opened: ['pro', 'pro'], chosen: 'free', told: 'pro' })
}

// A chosen option disabled while its select is off must not stop the other groups.
async function failingGroup(page) {
  const result = await page.evaluate(async () => {
    const buttons = (...keys) => keys.map((k) => `<button type="button" data-key="${k}">${k}</button>`).join('')
    const main = document.querySelector('main')
    main.innerHTML = `<select id="m" data-pr-link="f"><option>a</option><option>b</option></select>
      <pr-picker data-pr-link="f">${buttons('a', 'b')}</pr-picker><div id="other"></div>`
    const links = Playroom.autoLinks(main)
    await tick()
    m.disabled = true
    await tick()
    m.options[0].disabled = true
    await tick()
    other.innerHTML = `<pr-picker data-pr-link="g">${buttons('c', 'd')}</pr-picker><output data-pr-output="g"></output>`
    await tick()
    await tick()
    links.refresh()
    const groups = links.groups.map((g) => [g.name, g.status, g.value])
    const shown = [m.value, other.querySelector('output').textContent]
    links.destroy()
    return { groups, shown }
  })
  assert.deepEqual(result, { groups: [['f', 'ready', 'b'], ['g', 'ready', 'c']], shown: ['b', 'c'] })
}

// Whatever makes one link fail, the others still connect.
async function brokenControl(page) {
  const result = await page.evaluate(async () => {
    const buttons = (...keys) => keys.map((k) => `<button type="button" data-key="${k}">${k}</button>`).join('')
    const main = document.querySelector('main')
    main.innerHTML = `<pr-picker id="p" data-pr-link="f">${buttons('a', 'b')}</pr-picker>
      <select data-pr-link="f"><option>a</option><option>b</option></select><div id="other"></div>`
    const links = Playroom.autoLinks(main)
    await tick()
    p.controller.selectKey = () => { throw new Error('broken on purpose') }
    p.querySelector('[data-key="b"]').disabled = true
    other.innerHTML = `<pr-picker data-pr-link="g">${buttons('c', 'd')}</pr-picker><output data-pr-output="g"></output>`
    await tick()
    await tick()
    links.refresh()
    const groups = links.groups.map((g) => [g.name, g.status])
    links.destroy()
    return groups
  })
  assert.deepEqual(result, [['f', 'error'], ['g', 'ready']])
}

// A dialog that moves closes, as it does when it leaves the page.
async function movedDialog(page) {
  const result = await page.evaluate(async () => {
    mount(`<div><pr-dialog id="h"><dialog aria-label="Help">Help</dialog></pr-dialog></div><div id="two"></div>`)
    await tick()
    const controller = h.controller
    controller.open()
    two.append(h)
    const closed = !h.querySelector('dialog').open
    controller.open()
    return [closed, h.querySelector('dialog').matches(':modal'), h.controller === controller]
  })
  assert.deepEqual(result, [true, true, true])
}
