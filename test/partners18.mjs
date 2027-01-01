import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'

const engines = [chromium, firefox, webkit]
const requested = process.argv[2]?.replace(/^--/, '')
if (requested && !engines.some((e) => e.name() === requested)) throw Error('Unknown engine: ' + requested)

const project = {
  format: 'playroom-connected', version: 1, title: 'Rooms', parameter: 'Time', value: 0,
  selected: 'music',
  wide: {
    width: 400, height: 200,
    layers: [
      { type: 'control', key: 'music', label: 'Music', x: 100, y: 100, width: 80, height: 80, bind: { dx: [0, 40] } },
      { type: 'control', key: 'craft', label: 'Craft', x: 300, y: 100, width: 80, height: 80 },
    ],
  },
}

async function printSheet(page) {
  await page.setContent(`<!doctype html><style>main {overflow:hidden; height:20px}</style>
    <svg width="300" height="60"><defs><path id="logo" d="M0 0H40V30Z"/></defs><text>Banner</text></svg>
    <main><aside>Menu</aside><article data-pr-print>
      <svg width="40" height="30"><use href="#logo"/></svg>
    </article></main>`)
  await page.addStyleTag({ path: 'dist/stage.css' })
  await page.emulateMedia({ media: 'print' })
  assert.deepEqual(await page.evaluate(() => [
    document.querySelector('body > svg').getBoundingClientRect().width,
    document.querySelector('aside').getBoundingClientRect().width,
    document.querySelector('main').clientHeight >= 30,
    document.querySelector('use').getBBox().width,
  ]), [0, 0, true, 40])
  await page.emulateMedia({ media: 'screen' })
  assert.equal(await page.locator('aside').isVisible(), true)
}

async function failedMount(page) {
  const state = await page.evaluate((project) => {
    document.body.innerHTML = '<div id="board"></div><nav><button data-key="music">Music</button></nav>'
    const board = document.querySelector('#board')
    const menu = document.querySelector('nav')
    const item = menu.firstElementChild
    const log = []
    const opts = { directory: { root: menu }, activate: () => log.push('failed listener') }
    try {
      Playroom.connected(board, project, { ...opts, change() { throw Error('failed') } })
    } catch (error) {
      log.push(error.message)
    }
    const retry = Playroom.connected(board, project, { ...opts, activate: () => log.push('retry') })
    item.click()
    retry.destroy()
    item.click()
    return [log, item.getAttribute('aria-pressed'), board.childElementCount]
  }, project)
  assert.deepEqual(state, [['failed', 'retry'], null, 0])
}

async function selection(page) {
  await page.evaluate((project) => {
    document.body.innerHTML = `
      <section style="position:relative;width:400px">
        <div id="board"></div>
        <div id="hints"><b>Keep me</b></div>
        <i id="pin" style="--pr-x:7%">Pin</i>
        <i id="badge" hidden data-pr-detached>Badge</i>
      </section>
      <nav>
        <button data-key="craft" aria-pressed="mixed" data-partner="original"><b>Craft</b></button>
        <button data-key="music">Music</button>
      </nav>`
    const root = document.querySelector('#board')
    const menu = document.querySelector('nav')
    const calls = []
    const api = Playroom.connected(root, project, {
      directory: { root: menu },
      hints: document.querySelector('#hints'),
      attachments: [
        { element: document.querySelector('#pin'), offsetX: 0.5, offsetY: -0.25 },
        { element: document.querySelector('#badge'), key: 'music' },
      ],
      activate: (key, layer) => calls.push([key, layer.active]),
    })
    window.fixture = { root, menu, api, calls }
  }, project)
  const pin = page.locator('#pin')
  const badge = page.locator('#badge')
  const label = page.locator('[data-spot=music]')
  const craft = page.locator('nav [data-key=craft]')
  const music = page.locator('#board [data-key=music]')
  const pressed = () => page.locator('nav button').evaluateAll((items) =>
    items.map((b) => [b.dataset.key, b.getAttribute('aria-pressed')]))
  const point = (locator) => locator.evaluate((el) => {
    const box = el.getBoundingClientRect(), frame = el.closest('section').getBoundingClientRect()
    return [Math.round(box.x - frame.x), Math.round(box.y - frame.y)]
  })
  assert.deepEqual(await pressed(), [['craft', 'false'], ['music', 'true']])
  assert.equal(await label.textContent(), 'Music')
  assert.equal(await label.getAttribute('aria-hidden'), 'true')
  assert.deepEqual(await point(label), [100, 131])
  assert.deepEqual(await point(pin), [140, 80])
  assert.equal(await badge.isVisible(), false, 'authored hidden survives mount')
  await badge.evaluate((el) => { el.hidden = false })
  await page.evaluate(() => fixture.api.set(100))
  assert.deepEqual(await point(label), [140, 131])
  assert.deepEqual(await point(pin), [180, 80])
  assert.deepEqual(await point(badge), [140, 100])

  await music.focus()
  assert.equal(await label.getAttribute('data-partner'), '')
  assert.equal(await page.locator('nav [data-key=music]').getAttribute('data-partner'), '')
  await craft.locator('b').hover()
  assert.equal(await page.locator('[data-layer=craft]').getAttribute('data-partner'), '')
  assert.equal(await label.getAttribute('data-partner'), '', 'hover preserves keyboard highlight')
  await craft.locator('b').click()
  await page.evaluate(() => fixture.menu.append(fixture.menu.firstElementChild))
  await craft.press('Enter')
  assert.deepEqual(await pressed(), [['music', 'false'], ['craft', 'true']])
  assert.deepEqual(await page.evaluate(() => fixture.calls), [['craft', true], ['craft', true]])
  assert.deepEqual(await point(pin), [340, 80])
  assert.deepEqual(await point(badge), [140, 100])
  // An application's Escape handler clears selection without another activation.
  await page.evaluate(() => fixture.api.select(''))
  assert.deepEqual(await pressed(), [['music', 'false'], ['craft', 'false']])
  assert.equal(await pin.getAttribute('data-pr-detached'), '')
  assert.equal(await pin.isVisible(), false)
  assert.equal(await badge.isVisible(), true)
  await music.press('Space')
  assert.equal(await page.evaluate(() => fixture.api.report.selected), 'music')
  assert.deepEqual(await pressed(), [['music', 'true'], ['craft', 'false']])
  assert.equal(await pin.isVisible(), true)

  await page.evaluate(() => {
    fixture.root.style.width = '160px'
    fixture.api.refresh()
  })
  assert.equal(await page.evaluate(() => fixture.api.report.fallback), true)
  assert.equal(await page.locator('nav [data-key=music]').evaluate((el) => el.matches(':focus')), true)
  for (const item of [pin, badge, label]) assert.equal(await item.isVisible(), false)
  await page.evaluate(() => {
    fixture.root.style.width = '400px'
    fixture.api.refresh()
  })
  for (const item of [pin, badge, label]) assert.equal(await item.isVisible(), true)
  const released = await page.evaluate(() => {
    const old = fixture.menu.querySelector('[data-key=craft]')
    const replacement = document.createElement('button')
    replacement.dataset.key = 'craft'
    replacement.textContent = 'New craft'
    old.replaceWith(replacement)
    fixture.api.refresh()
    const state = [old.getAttribute('aria-pressed'), replacement.getAttribute('aria-pressed')]
    replacement.replaceWith(old)
    fixture.api.refresh()
    return [...state, replacement.getAttribute('aria-pressed')]
  })
  assert.deepEqual(released, ['mixed', 'false', null])
  // Dropping a keyed target removes only its label and detaches its fixed badge.
  await page.evaluate((project) => {
    project.wide.layers.shift()
    fixture.api.update(project)
  }, project)
  assert.equal(await label.count(), 0)
  assert.equal(await badge.isVisible(), false)
  assert.equal(await badge.evaluate((el) => el.hidden), false)
  assert.deepEqual(await point(pin), [340, 80])
  await page.evaluate((project) => fixture.api.update(project), project)
  assert.equal(await label.count(), 1)
  assert.equal(await badge.isVisible(), true)
  await page.evaluate(() => fixture.api.destroy())
  await craft.click()
  assert.deepEqual(await pressed(), [['music', null], ['craft', 'mixed']])
  assert.equal(await craft.getAttribute('data-partner'), 'original')
  assert.equal(await page.locator('#hints').textContent(), 'Keep me')
  assert.equal(await pin.evaluate((el) => el.style.getPropertyValue('--pr-x')), '7%')
  assert.equal(await pin.evaluate((el) => el.style.getPropertyValue('--pr-y')), '')
  assert.equal(await badge.getAttribute('data-pr-detached'), '')
  assert.equal(await badge.evaluate((el) => el.hidden), false)
  assert.deepEqual(await page.evaluate(() => fixture.calls.map(([key]) => key)), ['craft', 'craft', 'music'])
}

async function commands(page) {
  await page.evaluate((project) => {
    document.body.innerHTML = `
      <section style="width:400px"></section>
      <nav>
        <button data-key="craft" aria-haspopup="dialog" aria-controls="sheet">Make</button>
        <a data-key="music" href="#listen" target="_self" rel="next">Listen</a>
      </nav>
      <dialog id="sheet"><button>Print</button></dialog>`
    const menu = document.querySelector('nav')
    const calls = []
    menu.querySelector('button').onclick = () => {
      calls.push('dialog')
      document.querySelector('dialog').showModal()
    }
    const api = Playroom.connected(document.querySelector('section'), project, {
      directory: { root: menu, mode: 'commands' },
      activate: (key) => calls.push(key),
    })
    // Inspect the bubbled modifier click before cancelling its new window.
    document.querySelector('section').addEventListener('click', (e) => {
      if (!e.shiftKey) return
      calls.push([e.target.localName, e.defaultPrevented])
      e.preventDefault()
    })
    window.fixture = { api, calls, menu }
  }, project)
  const link = page.locator('section a[data-key=music]')
  const button = page.locator('section button[data-key=craft]')
  assert.equal(await link.getAttribute('href'), '#listen')
  assert.equal(await link.getAttribute('target'), '_self')
  assert.equal(await link.getAttribute('rel'), 'next')
  assert.equal(await button.getAttribute('aria-haspopup'), 'dialog')
  assert.equal(await button.getAttribute('aria-controls'), 'sheet')
  assert.equal(await page.locator('[aria-pressed]').count(), 0)
  await link.click({ modifiers: ['Shift'] })
  assert.deepEqual(await page.evaluate(() => fixture.calls), [['a', false]])
  await link.press('Enter')
  await page.waitForFunction(() => location.hash === '#listen')
  await button.press('Space')
  assert.equal(await page.locator('dialog').isVisible(), true)
  assert.deepEqual(await page.evaluate(() => fixture.calls), [['a', false], 'dialog'])
  await page.evaluate(() => {
    document.querySelector('dialog').close()
    fixture.menu.querySelector('button').disabled = true
    fixture.menu.querySelector('a').setAttribute('href', '#song')
    fixture.api.refresh()
  })
  assert.equal(await button.isDisabled(), true)
  assert.equal(await link.getAttribute('href'), '#song')
  await page.evaluate(() => fixture.api.destroy())
  assert.equal(await page.locator('nav button').getAttribute('aria-haspopup'), 'dialog')
}

async function fieldsetCommands(page) {
  const states = await page.evaluate((project) => {
    document.body.innerHTML = `
      <section style="width:400px"></section>
      <fieldset disabled>
        <legend><button data-key="music">Music</button></legend>
        <button data-key="craft">Craft</button>
      </fieldset>`
    const board = document.querySelector('section')
    const menu = document.querySelector('fieldset')
    const api = Playroom.connected(board, project, { directory: { root: menu, mode: 'commands' } })
    const calls = []
    menu.onclick = (event) => calls.push(event.target.dataset.key)
    function check() {
      const music = board.querySelector('button[data-key=music]')
      const craft = board.querySelector('button[data-key=craft]')
      music.focus()
      craft.focus()
      music.click()
      craft.click()
      return [music.disabled, craft.disabled, document.activeElement.dataset.key, calls.splice(0)]
    }
    const states = [check()]
    for (const disabled of [false, true]) {
      menu.disabled = disabled
      api.refresh()
      states.push(check())
    }
    api.destroy()
    return states
  }, project)
  assert.deepEqual(states, [
    [false, true, 'music', ['music']],
    [false, false, 'craft', ['music', 'craft']],
    [false, true, 'music', ['music']],
  ])
}

async function ready(page) {
  const calls = await page.evaluate(async () => {
    const { whenReady } = Playroom
    const log = []
    const picker = document.createElement('pr-picker')
    picker.innerHTML = '<button data-key="a">A</button>'
    const reel = document.createElement('pr-sequence')
    reel.options = { items: ['One', 'Two'], initial: false }
    const group = [picker, reel, picker]
    const aborted = new AbortController()
    whenReady(group, () => log.push('aborted'), { signal: aborted.signal })
    aborted.abort()
    const stop = whenReady(group, () => log.push('cancelled'))
    stop()
    whenReady(group, () => {
      reel.controller.select(1, { silent: true })
      log.push([picker.controller.index, reel.controller.index])
    })
    document.body.append(reel)
    await Promise.resolve()
    log.push(!!reel.controller)
    document.body.append(picker)
    await Promise.resolve()
    picker.refresh()
    reel.refresh()
    whenReady(group, () => log.push('already ready'))
    whenReady(group, () => log.push('pre-aborted'), { signal: aborted.signal })
    // A child may announce readiness between a controller being assigned and its own event.
    const host = document.createElement('div')
    const child = host.appendChild(document.createElement('div'))
    whenReady([host], () => log.push('own event'))
    host.controller = {}
    child.dispatchEvent(new CustomEvent('pr-ready', { bubbles: true }))
    log.push('after child')
    host.dispatchEvent(new CustomEvent('pr-ready'))
    return log
  })
  assert.deepEqual(calls, [true, [0, 1], 'already ready', 'after child', 'own event'])
}

for (const engine of engines) {
  if (requested && engine.name() !== requested) continue
  const browser = await engine.launch()
  try {
    const page = await browser.newPage({ offline: true })
    page.setDefaultTimeout(4000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setContent('<!doctype html><title>Partners</title>')
    await page.addStyleTag({ path: 'dist/connected.css' })
    await page.addStyleTag({ content: `
      #hints { position:absolute; inset:0; pointer-events:none }
      [data-spot], #pin, #badge { position:absolute; pointer-events:none; left:var(--pr-x); top:var(--pr-y) }
    ` })
    await page.addScriptTag({ path: 'dist/connected.js' })
    await page.addScriptTag({ path: 'dist/elements.js' })
    await failedMount(page)
    await selection(page)
    await commands(page)
    await fieldsetCommands(page)
    await ready(page)
    await printSheet(page)
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'connected partners and readiness passed')
  } finally {
    await browser.close()
  }
}
