import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { scene, react, on, picker, buttons, grid, stamps } from 'playroom-theme/playroom.js'
import { directionRatio } from 'playroom-theme/direction'

// Keep the published CommonJS helper usable from a Node ESM build.
for (const helper of [scene, react, on, picker, buttons, grid, stamps])
  assert.equal(typeof helper, 'function')

const frame = { wide: { ratio: 180 }, phone: { ratio: 80 }, fluid: true }
assert.equal(directionRatio(frame, 360), 0.8)
assert.equal(directionRatio(frame, 600), 1.3)
assert.equal(directionRatio(frame, 840), 1.8)
assert.equal(directionRatio({}, 360), undefined)
assert.equal(directionRatio({}, 900), 1.65)
assert.equal(directionRatio({ wide: { dock: true } }, 720), undefined)
assert.equal(
  directionRatio({ ...frame, variants: [{ maxHeight: 400, layout: { ratio: 220 } }] }, 600, {
    width: 900,
    height: 390,
  }),
  2.2
)

const engine = process.argv.includes('--webkit')
  ? webkit
  : process.argv.includes('--firefox')
  ? firefox
  : chromium
const browser = await engine.launch()
try {
  const page = await browser.newPage({ offline: true })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setContent(`<!doctype html>
    <body data-playroom="arcade">
      <div id="choices"><button tabindex="2">A</button><button aria-pressed="true">B</button></div>
      <dialog><input type="search" aria-label="Find a tool">
        <button data-command="pen">Pen</button><p role="status"></p>
      </dialog>
      <div class="pr-toast" id="notice"></div>
      <div id="pads"><button class="pr-anchor">A</button><button class="pr-anchor">B</button>
        <button class="pr-anchor">C</button><button class="pr-anchor">D</button></div>
      <button id="restart">Again</button><output></output><p id="feedback"></p>
      <div id="stage" class="pr-composition">
        <button class="pr-anchor" data-key="left">One</button>
        <button class="pr-anchor" data-key="right">Two</button>
      </div>
      <footer>Below</footer>
    </body>`)
  for (const name of ['playroom', 'composition', 'direction', 'world', 'studio'])
    await page.addStyleTag({ path: 'dist/' + name + '.css' })
  for (const name of ['playroom', 'direction', 'world', 'studio', 'art'])
    await page.addScriptTag({ path: 'dist/' + name + '.js' })

  const remount = await page.evaluate(() => {
    const el = document.querySelector('#choices')
    const [a, b] = el.children
    let calls = 0
    const select = Playroom.picker(el, 0, () => calls++)
    const arrows = Playroom.grid(el, 2)
    select(1)
    const pressed = b.getAttribute('aria-pressed')
    select.destroy()
    arrows.destroy()
    const next = Playroom.picker(el, 0, () => calls++)
    b.click()
    next.destroy()
    select(0)
    a.focus()
    a.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    return [
      calls,
      pressed,
      a.getAttribute('aria-pressed'),
      b.getAttribute('aria-pressed'),
      a.tabIndex,
      b.hasAttribute('tabindex'),
      document.activeElement === a,
    ]
  })
  assert.deepEqual(remount, [1, 'true', null, 'true', 2, false, true])

  const stops = await page.evaluate(() => {
    const el = document.querySelector('#choices')
    const [first, second] = el.children
    const dial = Playroom.sceneDial(el, { items: el.children })
    const result = [first.tabIndex, second.tabIndex]
    first.focus()
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    result.push(first.tabIndex, second.tabIndex, second.matches(':focus'))
    dial.destroy()
    result.push(first.tabIndex, second.hasAttribute('tabindex'))
    return result
  })
  assert.deepEqual(stops, [0, -1, -1, 0, true, 2, false])

  await page.evaluate(() => {
    const dialog = document.querySelector('dialog')
    window.runs = []
    window.finder = Playroom.commands(dialog, { run: (id) => runs.push(id) })
    window.toasts = Playroom.toastQueue(document.querySelector('#notice'), {
      dismissLabel: 'Close',
    })
    finder.open()
  })
  const input = page.locator('dialog input')
  await input.fill('ink')
  await page.evaluate(() => {
    const dialog = document.querySelector('dialog')
    dialog.insertAdjacentHTML(
      'beforeend',
      '<button data-command="ink"><span>Ink</span></button>' +
        '<button data-command="paint">Paint</button>'
    )
  })
  assert.equal(await page.locator('[data-command="paint"]').isHidden(), true)
  await input.press('Enter')
  assert.deepEqual(await page.evaluate(() => runs), ['ink'])
  await page.evaluate(() => {
    finder.open()
    finder.refresh()
    toasts.push('Remove <b>this</b>', { action: { label: 'Undo', run: () => runs.push('undo') } })
    toasts.push('Restored', { duration: 0 })
  })
  const undo = page.locator('dialog [data-toast-action]')
  assert.equal(await page.locator('dialog .pr-toast span').textContent(), 'Remove <b>this</b>')
  assert.equal(await page.locator('dialog .pr-toast b').count(), 0)
  assert.equal(await page.locator('dialog [data-toast-dismiss]').textContent(), 'Close')
  await undo.focus()
  await undo.press('Enter')
  assert.equal(await input.evaluate((el) => el.matches(':focus')), true)
  assert.deepEqual(await page.evaluate(() => runs), ['ink', 'undo'])
  assert.equal(await page.locator('dialog .pr-toast').textContent(), 'Restored')
  await page.locator('[data-command="ink"] span').click()
  assert.deepEqual(await page.evaluate(() => runs), ['ink', 'undo', 'ink'])
  assert.equal(await page.locator('#notice').textContent(), 'Restored')
  await page.evaluate(() => {
    toasts.dismiss()
    toasts.push('Before opening', { action: { label: 'Undo', run: () => runs.push('oops') } })
    finder.open()
  })
  await page.locator('dialog [data-toast-dismiss]').click()
  await page.evaluate(() => {
    toasts.push('Removed', { action: { label: 'Undo', run: () => runs.push('oops') } })
    const stale = document.querySelector('dialog [data-toast-action]')
    toasts.destroy()
    stale.click()
    finder.destroy()
  })
  assert.equal(await page.locator('dialog .pr-toast').count(), 0)
  assert.equal(await page.locator('#notice').textContent(), '')
  assert.deepEqual(await page.evaluate(() => runs), ['ink', 'undo', 'ink'])

  const shadow = await page.evaluate(async () => {
    const host = document.createElement('div')
    document.body.append(host)
    const scope = host.attachShadow({ mode: 'open' })
    scope.innerHTML =
      '<div><button role="tab" aria-controls="tab-panel">First</button></div>' +
      '<section id="tab-panel" hidden>First</section><dialog><button>Ok</button></dialog><p></p>'
    const tabs = Playroom.tabs(scope.querySelector('div'))
    const dialog = scope.querySelector('dialog')
    const notice = scope.querySelector('p')
    const queue = Playroom.toastQueue(notice)
    queue.push('Saved', { duration: 0 })
    dialog.showModal()
    await Promise.resolve()
    const inside = dialog.querySelector('.pr-toast')?.textContent
    dialog.close()
    await Promise.resolve()
    const result = [scope.querySelector('section').hidden, inside, notice.textContent]
    queue.destroy()
    tabs.destroy()
    host.remove()
    return result
  })
  assert.deepEqual(shadow, [false, 'Saved', 'Saved'])

  const focus = await page.evaluate(() => {
    const root = document.querySelector('#pads')
    const reset = document.querySelector('#restart')
    const game = Playroom.match(root, { reset, test: () => true })
    const result = []
    const [a, b, c, d] = root.children
    a.click()
    b.focus()
    b.click()
    result.push(document.activeElement === c, a.disabled, b.disabled)
    c.click()
    d.focus()
    d.click()
    result.push(document.activeElement === reset)
    game.reset()
    game.destroy()
    const noReset = Playroom.match(root, { items: [a, b], test: () => true })
    a.click()
    b.focus()
    b.click()
    result.push(document.activeElement === root)
    noReset.destroy()
    result.push(root.hasAttribute('tabindex'))
    return result
  })
  assert.deepEqual(focus, [true, true, true, true, true, false])

  await page.evaluate(() => {
    const root = document.querySelector('#pads')
    const [a, b] = root.children
    a.disabled = b.disabled = false
    window.rounds = []
    window.game = Playroom.pattern(root, {
      start: document.querySelector('#restart'),
      screen: document.querySelector('output'),
      message: document.querySelector('#feedback'),
      messages: {
        turn: 'Ready!',
        go: 'Tap',
        win: (n) => 'Win ' + n,
        miss: (n) => 'Miss ' + n,
        points: (n) => 'Score ' + n,
      },
      round: (result) => rounds.push(result),
      delay: 5,
      gap: 5,
    })
    const random = Math.random
    Math.random = () => 0
    game.play()
    Math.random = random
  })
  await page.waitForFunction(() => document.querySelector('output').textContent === 'Tap')
  assert.equal(await page.locator('#feedback').textContent(), 'Ready!')
  await page.locator('#pads button').first().click()
  assert.equal(await page.locator('#feedback').textContent(), 'Win 1')
  await page.locator('#restart').click()
  await page.waitForFunction(() => document.querySelector('output').textContent === 'Tap')
  await page.locator('#pads button').nth(1).click()
  assert.equal(await page.locator('#feedback').textContent(), 'Miss 1')
  assert.equal(await page.locator('output').textContent(), 'Score 0')
  assert.deepEqual(
    await page.evaluate(() => {
      game.destroy()
      return rounds
    }),
    [
      { success: true, score: 1, expected: 1 },
      { success: false, score: 0, expected: 1 },
    ]
  )

  for (const width of [360, 600, 900]) {
    const layout = await page.evaluate(
      ({ width, ratio, frame }) => {
        const board = document.querySelector('#stage')
        board.style.width = width + 'px'
        board.style.setProperty('--pr-reserve-ratio', ratio)
        const footer = document.querySelector('footer')
        const before = footer.offsetTop
        const scene = Playroom.direction(board, frame)
        const link = Playroom.connect(board, { layer: 2 })
        const svg = board.querySelector('svg')
        const result = [
          scene.report.reason,
          getComputedStyle(svg).zIndex,
          footer.offsetTop - before,
        ]
        link.destroy()
        scene.destroy()
        return result
      },
      { width, ratio: directionRatio(frame, width), frame }
    )
    assert.deepEqual(layout, ['', '2', 0], 'space reservation at ' + width + 'px')
  }

  const diagnostics = await page.evaluate(() => {
    const board = document.querySelector('#stage')
    const log = []
    const debug = (m) => log.push(m)
    const link = Playroom.connect(board, { debug, points: ['left', 'nowhere'] })
    link.refresh()
    link.destroy()
    Playroom.connect(board, { debug }).destroy()
    Playroom.direction(board, { debug, wide: { links: { unknown: [10, 50] } } }).destroy()
    board.replaceChildren()
    Playroom.direction(board, { debug }).destroy()
    return log
  })
  assert.equal(diagnostics.length, 4)
  for (const [i, pattern] of [/nowhere/, /arranged/, /unknown/, /anchor/].entries())
    assert.match(diagnostics[i], pattern)
  assert.deepEqual(errors, [])
  console.log('Helper interop passed in ' + engine.name())
} finally {
  await browser.close()
}
