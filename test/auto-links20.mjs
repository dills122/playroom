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
    await exercise(browser)
    await partners(browser)
    await recover(browser)
    console.log(engine, 'auto-links · late upgrade, nested scopes, changed keys, diagnostics and teardown')
  } finally { await browser.close() }
}

async function exercise(browser) {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', err => errors.push(err.message))
  p.setDefaultTimeout(5000)
  await p.setContent(`
    <form data-pr-scope id="cabin">
      <pr-picker id="keys" data-pr-link="station">
        <button type="button" data-key="a">Apple</button>
        <button type="button" data-key="b">Bee</button>
      </pr-picker>
      <pr-select data-pr-link="station">
        <select id="menu"><option value="b">Bee</option><option value="a" selected>Apple</option></select>
      </pr-select>
      <section data-pr-scope id="hut">
        <select data-pr-link="station"><option>b</option><option>a</option></select>
        <select data-pr-link="station"><option>a</option><option selected>b</option></select>
      </section>
    </form>
    <aside><select data-pr-link="empty"><option>one</option></select></aside>
    <output></output>
  `)
  await p.addScriptTag(script('auto-links'))
  await p.evaluate(() => {
    window.$ = selector => document.querySelector(selector)
    window.changes = []
    window.problems = []
    window.calls = 0
    window.life = new AbortController()
    window.start = () => Playroom.autoLinks(document, {
      signal: life.signal,
      onChange(detail) {
        window.calls++
        $('output').textContent = detail.value
      },
      onError(group) { $('output').textContent = group.message },
    })
    document.addEventListener('pr-link-change', ({ detail }) => changes.push(detail))
    document.addEventListener('pr-link-error', ({ detail }) => problems.push(detail.message))
    window.links = start()
    window.cabinGroup = () => links.groups.find(g => g.scope.id === 'cabin')
    window.hut = () => [...document.querySelectorAll('#hut select')].map(el => el.value)
  })
  assert.deepEqual(await p.evaluate(() => links.groups.map(g => g.status)), ['waiting','ready','waiting'])
  assert.deepEqual(await p.evaluate(() => hut()), ['b','b'])
  assert.match(await p.evaluate(() => links.groups[2].message), /second control/)
  // A selection made before registration should survive an upgrade.
  await p.selectOption('#menu', 'b')
  await p.addScriptTag(script('elements'))
  await p.waitForFunction(() => cabinGroup().status === 'ready')
  assert.equal(await p.getAttribute('#keys [data-key=b]', 'aria-pressed'), 'true')
  assert.equal(await p.evaluate(() => changes.length), 0)
  await p.locator('#keys [data-key=a]').press('Enter')
  await p.locator('#keys [data-key=a]').press('Space')
  assert.equal(await p.inputValue('#menu'), 'a')
  assert.deepEqual(await p.evaluate(() => changes.map(e =>
    [e.scope.id, e.name, e.previous, e.value, e.source.id, e.signal.aborted])),
    [['cabin','station','b','a','keys',false]])
  await p.selectOption('#hut select:first-child', 'a')
  assert.deepEqual(await p.evaluate(() => hut()), ['a','a'])
  await p.evaluate(() => {
    $('output').replaceChildren(document.createElement('i'))
    for (let n = 0; n < 25; n++) links.refresh()
  })
  assert.equal(await p.evaluate(() => changes[0].signal.aborted), false)

  // Preserve focus and the last key on a reordered picker. A button
  // replacement needs new listeners even when all its keys are identical.
  await p.focus('#menu')
  await p.evaluate(() => {
    const keys = $('#keys')
    keys.innerHTML = '<button type="button" data-key="b">B</button><button type="button" data-key="a">A</button>'
  })
  assert.equal(await p.evaluate(() => document.activeElement.id), 'menu')
  assert.equal(await p.getAttribute('#keys [data-key=a]', 'aria-pressed'), 'true')
  await p.click('#keys [data-key=b]')
  assert.equal(await p.inputValue('#menu'), 'b')
  assert.deepEqual(await p.evaluate(() => [changes.length, calls, changes[0].signal.aborted]), [3,3,true])
  await p.evaluate(() => $('#cabin').reset())
  await p.waitForFunction(() => cabinGroup().value === 'a' && changes.length === 5)
  assert.deepEqual(await p.evaluate(() => changes.slice(3).map(e => e.source.localName).sort()), ['pr-select','select'])

  // A half-applied edit diagnoses only the affected group. Recovery is silent.
  await p.evaluate(() => { $('#keys [data-key=a]').dataset.key = 'c' })
  assert.equal(await p.evaluate(() => cabinGroup().status), 'error')
  assert.match(await p.evaluate(() => problems[0]), /station.*missing key "c"/)
  await p.evaluate(() => { $('#menu [value=a]').value = 'c' })
  assert.equal(await p.evaluate(() => cabinGroup().value), 'c')
  await p.click('#keys [data-key=b]')
  assert.equal(await p.inputValue('#menu'), 'b')
  assert.deepEqual(await p.evaluate(() => [problems.length, changes.length, calls]), [1,6,6])
  await p.evaluate(() => { $('#menu [value=b]').disabled = true })
  assert.equal(await p.evaluate(() => cabinGroup().value), 'c')
  assert.equal(await p.getAttribute('#keys [data-key=c]', 'aria-pressed'), 'true')
  await p.evaluate(() => { $('#menu [value=b]').disabled = false })

  // A second host can leave and return under a different scope. No event on
  // the detached host should mutate its former partner.
  await p.evaluate(() => { window.old = $('#keys'); old.remove() })
  assert.equal(await p.evaluate(() => cabinGroup().status), 'waiting')
  await p.selectOption('#menu', 'b')
  await p.evaluate(() => $('#cabin').prepend(old))
  assert.equal(await p.getAttribute('#keys [data-key=b]', 'aria-pressed'), 'true')
  await p.evaluate(() => $('#hut').append(old))
  assert.equal(await p.evaluate(() => cabinGroup().status), 'waiting')
  assert.equal(await p.evaluate(() => links.groups.find(g => g.scope.id === 'hut').status), 'error')
  await p.evaluate(() => { $('#keys [data-key=c]').dataset.key = 'a' })
  await p.click('#keys [data-key=a]')
  assert.deepEqual(await p.evaluate(() => [hut(), $('#menu').value]), [['a','a'],'b'])
  await p.evaluate(() => { $('#keys').dataset.prLink = 'other' })
  await p.click('#keys [data-key=b]')
  assert.deepEqual(await p.evaluate(() => hut()), ['a','a'])
  await p.evaluate(() => { $('#keys').dataset.prLink = 'station' })
  assert.equal(await p.getAttribute('#keys [data-key=a]', 'aria-pressed'), 'true')

  await p.evaluate(() => {
    window.count = calls
    life.abort()
    const inert = start()
    inert.refresh()
    inert.destroy()
    links.refresh()
    links.destroy()
  })
  await p.click('#keys [data-key=b]')
  assert.deepEqual(await p.evaluate(() => [
    hut(), calls === count, changes.at(-1).signal.aborted, links.groups.length, start().groups.length,
  ]), [['a','a'],true,true,0,0])

  // A root mounted inside a shadow tree should not claim other radios.
  const state = await p.evaluate(async () => {
    const root = document.body.appendChild(document.createElement('div')).attachShadow({ mode: 'open' })
    root.innerHTML = '<select data-pr-link="station"><option>a</option><option>b</option></select>' +
      '<select data-pr-link="station"><option>b</option><option>a</option></select>'
    const [first, second] = root.querySelectorAll('select')
    const active = Playroom.autoLinks(root)
    const before = second.value
    first.value = 'b'
    first.dispatchEvent(new Event('change'))
    const after = second.value
    active.destroy()
    first.value = 'a'
    first.dispatchEvent(new Event('change'))
    return [before, after, second.value, hut()]
  })
  assert.deepEqual(state, ['a','b','b',['a','a']])
  assert.deepEqual(errors, [])
  await p.close()
}

async function partners(browser) {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', err => errors.push(err.message))
  p.setDefaultTimeout(5000)
  await p.setContent(`
    <main>
      <pr-tabs data-pr-link="place" role="tablist">
        <button data-key="a" role="tab" aria-controls="alpha">Arch</button>
        <button data-key="b" role="tab" aria-controls="beta" aria-selected="true">Bridge</button>
      </pr-tabs>
      <div id="alpha">First</div><div id="beta">Second</div>
      <pr-sequence data-pr-link="place"><button id="next">Next</button><span></span></pr-sequence>
      <pr-connected data-pr-link="place" style="display:block;width:440px"></pr-connected>
      <div id="places"><button data-key="a">Arch</button><button data-key="b">Bridge</button></div>
    </main>
    <select data-pr-link="place"><option>unrelated</option></select>
  `)
  await p.addStyleTag({ path: resolve(pkg, 'dist/connected.css') })
  await p.evaluate(() => {
    window.$ = selector => document.querySelector(selector)
    window.events = []
    window.problems = []
    window.sequence = items => {
      $('pr-sequence').options = {
        items, next: $('#next'), initial: false, end: 'wrap', position: $('pr-sequence span'),
      }
    }
    sequence(['b','a'])
    $('pr-connected').options = {
      project: {
        format: 'playroom-connected', version: 1, title: 'Park', parameter: 'Time', value: 0,
        wide: { width: 400, height: 140, layers: ['a','b'].map((key,i) => ({
          type:'control', key, label:key.toUpperCase(), x:100+200*i, y:70, width:100, height:70,
        })) },
      },
      directory: { root: $('#places') },
    }
    document.addEventListener('pr-error', e => problems.push(e.detail.error.message))
  })
  await p.addScriptTag(script('elements'))
  await p.addScriptTag(script('auto-links'))
  await p.evaluate(() => {
    window.links = Playroom.autoLinks($('main'), { onChange: event => events.push(event) })
  })
  await p.waitForFunction(() => links.groups[0].status === 'ready')
  assert.equal(await p.evaluate(() => links.groups[0].value), 'b')
  assert.equal(await p.isVisible('#beta'), true)
  await p.click('#next')
  assert.equal(await p.isVisible('#alpha'), true)
  assert.equal(await p.evaluate(() => $('pr-connected').controller.report.selected), 'a')
  await p.click('#places [data-key=b]')
  await p.locator('[role=tab][data-key=b]').press('ArrowLeft')
  await p.evaluate(() => {
    $('pr-connected').controller.refresh()
    $('main').append(document.createElement('hr'))
  })
  assert.deepEqual(await p.evaluate(() => [
    events.map(e => e.source.localName), events.at(-1).signal.aborted, $('select').value,
  ]), [['pr-sequence','pr-connected','pr-tabs'],false,'unrelated'])
  // A remounted sequence can carry a new set of keys. Catch the mismatch
  // before the previous link syncs, then repair it without an input cue.
  await p.evaluate(() => sequence(['a','c']))
  await p.waitForFunction(() => links.groups[0].status === 'error')
  assert.match(await p.evaluate(() => links.groups[0].message), /place.*pr-sequence.*missing key/)
  await p.evaluate(() => sequence(['a','b']))
  await p.waitForFunction(() => links.groups[0].status === 'ready')
  assert.deepEqual(await p.evaluate(() => [events.length, problems, links.groups[0].controls.length]), [3,[],3])
  await p.click('#next')
  assert.equal(await p.isVisible('#beta'), true)
  await p.evaluate(() => links.destroy())
  assert.deepEqual(errors, [])
  await p.close()
}

async function recover(browser) {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', err => errors.push(err.message))
  p.setDefaultTimeout(5000)
  await p.setContent(`
    <main>
      <select data-pr-link="station"><option>pine</option><option>oak</option></select>
      <select data-pr-link="station"><option>oak</option><option>pine</option></select>
      <select data-pr-link="__proto__"><option>a</option><option>b</option></select>
      <select data-pr-link="__proto__"><option>b</option><option>a</option></select>
      <output></output>
    </main>
  `)
  await p.addScriptTag(script('elements'))
  await p.addScriptTag(script('auto-links'))
  await p.evaluate(() => {
    window.$ = selector => document.querySelector(selector)
    window.events = []
    window.diagnostics = []
    window.componentErrors = []
    document.addEventListener('pr-error', e => componentErrors.push(e.detail.error.message))
    window.links = Playroom.autoLinks($('main'), {
      onChange(detail) { events.push(detail) },
      onError(group) {
        diagnostics.push(group.message)
        $('output').textContent = group.message
      },
    })
    window.state = name => links.groups.find(group => group.name === name)
    window.fields = [...document.querySelectorAll('select')]
  })
  // Keep the first group's pending work alive across unrelated edits.
  await p.selectOption('select:first-child', 'oak')
  await p.evaluate(() => {
    fields[2].innerHTML = '<option>red</option><option selected>blue</option>'
    fields[3].innerHTML = '<option>blue</option><option>red</option>'
  })
  assert.deepEqual(await p.evaluate(() => [
    fields.map(f => f.value), state('__proto__').status, events.length, events[0].signal.aborted, diagnostics,
  ]), [['oak','oak','blue','blue'],'ready',1,false,[]])
  await p.evaluate(() => {
    fields[2].innerHTML = '<option>fox</option><option>owl</option>'
  })
  assert.equal(await p.evaluate(() => state('__proto__').status), 'error')
  await p.selectOption('select:nth-child(3)', 'owl')
  assert.equal(await p.evaluate(() => fields[3].value), 'blue')
  await p.evaluate(() => {
    links.refresh()
    fields[3].innerHTML = '<option>owl</option><option>fox</option>'
  })
  assert.deepEqual(await p.evaluate(() => [
    state('__proto__').value, events.length, diagnostics.length, events[0].signal.aborted,
  ]), ['owl',1,1,false])

  // Repeated values and multiple-select markup are group-local diagnostics.
  await p.evaluate(() => { fields[3].options[0].value = 'fox' })
  assert.match(await p.evaluate(() => state('__proto__').message), /repeats key/)
  await p.evaluate(() => {
    fields[3].options[0].value = 'owl'
    fields[3].multiple = true
  })
  assert.match(await p.evaluate(() => state('__proto__').message), /single-choice/)
  await p.evaluate(() => { fields[3].multiple = false })
  assert.equal(await p.evaluate(() => state('__proto__').status), 'ready')

  // An invalid controller reports pr-error. Fixing its options should allow
  // the same previously failed host to participate without restarting the page.
  await p.evaluate(() => {
    const steps = document.createElement('pr-sequence')
    steps.dataset.prLink = 'station'
    steps.innerHTML = '<button>Next</button>'
    $('main').append(steps)
  })
  await p.waitForFunction(() => state('station').status === 'error')
  assert.match(await p.evaluate(() => state('station').message), /station.*pr-sequence.*items/)
  await p.evaluate(() => {
    $('pr-sequence').options = { items: ['pine','oak'], next: $('button'), initial: false, end: 'wrap' }
  })
  await p.waitForFunction(() => state('station').status === 'ready')
  await p.click('button')
  assert.deepEqual(await p.evaluate(() => [
    fields[0].value, fields[1].value, state('station').value, componentErrors.length, events.length,
  ]), ['pine','pine','pine',1,2])
  await p.evaluate(() => {
    $('pr-sequence').setAttribute('manual', '')
  })
  await p.waitForFunction(() => state('station').status === 'waiting')
  assert.match(await p.evaluate(() => state('station').message), /manual/)
  await p.evaluate(() => $('pr-sequence').removeAttribute('manual'))
  await p.waitForFunction(() => state('station').status === 'ready')
  await p.evaluate(() => {
    $('main').replaceChildren()
  })
  assert.deepEqual(await p.evaluate(() => [links.groups.length, events.at(-1).signal.aborted]), [0,true])
  await p.evaluate(() => links.destroy())
  assert.deepEqual(errors, [])
  await p.close()
}
