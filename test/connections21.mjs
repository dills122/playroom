import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium, firefox, webkit } from 'playwright'

const consumer = process.env.PLAYROOM_CONSUMER
const pkg = consumer ? resolve(consumer, 'node_modules/playroom-theme') : process.cwd()
const script = file => ({ path: resolve(pkg, 'dist', file + '.js') })
const requested = process.argv.slice(2)
for (const engine of requested.length ? requested : ['chromium', 'firefox', 'webkit']) {
  const browser = await { chromium, firefox, webkit }[engine].launch()
  try {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.setDefaultTimeout(5000)
    await lifecycle(page)
    await sequences(page)
    assert.deepEqual(errors, [])
    console.log(engine, 'scoped selection displays · keyboard, silent restore, fallback and 160 seeded edits')
  } finally { await browser.close() }
}

async function lifecycle(page) {
  await page.setContent(`
    <form>
      <pr-picker data-pr-link="radio">
        <button type="button" data-key="red">Red</button>
        <button type="button" data-key="blue">Blue</button>
      </pr-picker>
      <select data-pr-link="radio"><option selected>blue</option><option>red</option></select>
      <output data-pr-output="radio">No script</output>
      <section data-pr-panel="radio" data-key="red" hidden>Red sky</section>
      <section data-pr-panel="radio" data-key="blue">Blue moon</section>
      <aside data-pr-scope>
        <select data-pr-link="radio"><option>red</option><option>blue</option></select>
        <output data-pr-output="radio"></output>
      </aside>
    </form>
  `)
  await page.addScriptTag(script('auto-links'))
  await page.evaluate(() => {
    window.$ = selector => document.querySelector(selector)
    window.changes = []
    window.draws = []
    window.events = []
    document.addEventListener('pr-link-change', ({ detail }) => events.push(detail.value))
    window.links = Playroom.autoLinks(document, {
      render({ scope, source }) {
        draws.push([scope.querySelector('output').textContent, source?.localName ?? null])
      },
      onChange(change) { changes.push(change) },
    })
    window.snapshot = () => [links.groups[0].value, $('output').textContent,
      $('section:not([hidden])')?.dataset.key, $('aside output').textContent, [...events].sort()]
  })
  // The inner menu works alone with its display. The outer fallback stays intact during upgrade.
  assert.equal(await page.evaluate(() => links.restore('radio', 'red')), false)
  assert.deepEqual(await page.evaluate(() => snapshot()), [undefined, 'No script', 'blue', 'red', []])
  await page.addScriptTag(script('elements'))
  await page.waitForFunction(() => links.groups[0].status === 'ready')
  assert.deepEqual(await page.evaluate(() => draws), [['red', null], ['blue', null]])
  await page.locator('button:first-child').press('Enter')
  await page.locator('button:first-child').press('Space')
  assert.deepEqual(await page.evaluate(() => snapshot()), ['red', 'red', 'red', 'red', ['red']])
  assert.deepEqual(await page.evaluate(() => draws.at(-1)), ['red', 'pr-picker'])
  // Changing just displays must not cancel in-flight work or trigger another render.
  await page.evaluate(() => {
    window.drawCount = draws.length
    $('output').replaceWith(document.createRange().createContextualFragment('<output data-pr-output="radio"></output>'))
    $('section').dataset.key = 'other'
  })
  assert.deepEqual(await page.evaluate(() => [drawCount === draws.length, !changes[0].signal.aborted,
    $('output').textContent, $('section').hidden]), [true, true, 'red', true])
  assert.deepEqual(await page.evaluate(() => [
    links.restore('radio', 'missing'), links.restore('unknown', 'red'), changes[0].signal.aborted,
    links.restore('radio', 'blue', $('aside')), changes[0].signal.aborted,
    links.restore('radio', 'blue'), changes[0].signal.aborted, draws.at(-1),
  ]), [false, false, false, true, false, true, true, ['blue', null]])
  assert.deepEqual(await page.evaluate(() => snapshot()), ['blue', 'blue', 'blue', 'blue', ['red']])
  await page.evaluate(() => {
    $('section').dataset.key = 'red'
    $('button[data-key=blue]').disabled = true
  })
  assert.deepEqual(await page.evaluate(() => snapshot()), ['red', 'red', 'red', 'blue', ['red']])
  assert.deepEqual(await page.evaluate(() => draws.at(-1)), ['red', null])
  assert.equal(await page.evaluate(() => links.restore('radio', 'blue')), false)
  await page.evaluate(() => { $('button[data-key=blue]').disabled = false })
  await page.evaluate(() => $('form').reset())
  await page.waitForFunction(() => events.length === 3)
  assert.deepEqual(await page.evaluate(() => snapshot()), ['blue', 'blue', 'blue', 'red', ['blue', 'red', 'red']])
  await page.evaluate(() => {
    $('button[data-key=blue]').remove()
    $('option').remove()
  })
  assert.deepEqual(await page.evaluate(() => snapshot()), ['red', 'red', 'red', 'red', ['blue', 'red', 'red']])
  await page.evaluate(() => { $('option').disabled = true })
  assert.deepEqual(await page.evaluate(() => snapshot()), [undefined, '', undefined, 'red', ['blue', 'red', 'red']])
  await page.evaluate(() => { $('option').disabled = false })
  assert.deepEqual(await page.evaluate(() => snapshot()), ['red', 'red', 'red', 'red', ['blue', 'red', 'red']])
  await page.evaluate(() => {
    $('pr-picker').remove()
    $('select').remove()
  })
  assert.deepEqual(await page.evaluate(() => snapshot()), [undefined, '', undefined, 'red', ['blue', 'red', 'red']])
  assert.equal(await page.evaluate(() => { links.destroy(); return links.restore('radio', 'red', $('aside')) }), false)
}

async function sequences(page) {
  // Drive a real native menu against a small model. Keep the seed in source so failures replay.
  const result = await page.evaluate(async () => {
    const root = document.createElement('div').attachShadow({ mode: 'open' })
    document.body.append(root.host)
    root.innerHTML = '<select data-pr-link="show"></select><output data-pr-output="show"></output>'
    const field = root.querySelector('select')
    const keys = ['new moon', 'blue', '<i>star</i>', 'ring/"?', '__proto__']
    for (const key of keys) {
      field.add(new Option(key, key))
      const panel = document.createElement('p')
      panel.dataset.prPanel = 'show'
      panel.dataset.key = key
      root.append(panel)
    }
    let seed = 4104
    const pick = n => (seed = seed * 16807 % 2147483647) % n
    let expected = keys[0], saves = 0, actual = 0
    const handle = Playroom.autoLinks(root, { onChange() { actual++ } })
    for (let i = 0; i < 160; i++) {
      const key = keys[pick(keys.length)]
      const action = pick(5)
      if (action === 0) {
        field.value = key
        field.dispatchEvent(new Event('change'))
        if (key !== expected) saves++
        expected = key
      } else if (action === 1) {
        handle.restore('show', key)
        expected = key
      } else if (action === 2) {
        // Remove the active choice and reorder every other option in one DOM update.
        const choices = keys.filter(k => k !== expected)
        if (pick(2)) choices.reverse()
        expected = choices[0]
        field.replaceChildren(...choices.map(key => new Option(key, key)))
      } else if (action === 3) {
        root.querySelector('output').replaceWith(root.querySelector('output').cloneNode())
      } else if (handle.restore('show', 'unknown')) return 'accepted bad key'
      await Promise.resolve()
      await Promise.resolve()
      const output = root.querySelector('output')
      const active = root.querySelectorAll('p:not([hidden])')
      if (output.childElementCount || output.textContent !== expected || field.value !== expected ||
        active.length !== 1 || active[0].dataset.key !== expected || actual !== saves)
        return { i, action, expected, value: field.value, text: output.textContent, actual, saves }
      if (action === 2) {
        field.replaceChildren(...keys.map(key => new Option(key, key)))
        handle.refresh()
      }
    }
    handle.destroy()
    return 'pass'
  })
  assert.equal(result, 'pass', JSON.stringify(result))
}
