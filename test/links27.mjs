// Verify exactly when a selection may touch the URL or cancel an in-flight save.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const consumer = process.env.PLAYROOM_CONSUMER
const theme = process.env.PLAYROOM_THEME || (consumer ? resolve(consumer, 'node_modules/playroom-theme') : process.cwd())
const { linkControls } = await import(pathToFileURL(resolve(theme, 'src/showtime/links.mjs')))

// Browser quotas vary. Use a refusing Location and a manual clock to check every
// branch, including writes that never succeed. Exercise real history below.
function fixture() {
  const win = new EventTarget()
  const field = Object.assign(new EventTarget(), {
    ownerDocument: { defaultView: win }, localName: 'select', getRootNode: () => win,
    options: ['a','b','c'].map(value => ({ value, matches: () => false })),
  })
  const times = new Map(), writes = [], states = [], changes = []
  win.setTimeout = (fn, ms) => { times.set(fn, ms); return fn }
  win.clearTimeout = fn => times.delete(fn)
  let hash = '', refusal
  win.location = {
    get href() { return 'https://example.test/' + hash },
    get hash() { return hash },
    set hash(value) {
      writes.push(value)
      if (refusal === 'throw') throw new Error('Quota')
      if (!refusal) hash = value
    },
  }
  const links = linkControls({ picture: field }, {
    hash: 'art', onAddress: state => states.push(state),
    onChange: value => changes.push(value.picture),
  })
  const pick = key => { field.value = key; field.dispatchEvent(new Event('change')) }
  const navigate = (value, type) => {
    hash = value
    if (type) win.dispatchEvent(new Event(type))
  }
  function flush() {
    let elapsed = 0
    while (times.size) {
      const [fn, ms] = times.entries().next().value
      times.delete(fn)
      elapsed += ms
      assert.ok(writes.length <= 12 && elapsed <= 13000, 'bounded recovery')
      fn()
    }
    return elapsed
  }
  return {
    links, states, changes, writes, navigate, pick, flush, times, field, win,
    refuse(mode) { refusal = mode },
  }
}

for (const mode of ['ignore','throw']) {
  const s = fixture()
  s.pick('b')
  assert.deepEqual(s.writes, ['#art/b'])
  assert.deepEqual(s.states, [])
  s.refuse(mode)
  s.pick('c')
  s.pick('a')
  assert.equal(s.field.value, 'a')
  assert.equal(s.links.value.picture, 'a')
  assert.deepEqual(s.states, ['pending'])
  assert.equal(s.times.size, 1)
  s.refuse(false)
  s.flush()
  assert.deepEqual(s.writes, ['#art/b','#art/c','#art/a'])
  assert.deepEqual(s.changes, ['b','c','a'])
  assert.deepEqual(s.states, ['pending','ready'])
  s.links.destroy()

  const broken = fixture()
  broken.refuse(mode)
  broken.pick('c')
  assert.ok(broken.flush() > 0)
  assert.deepEqual(broken.states, ['pending','failed'])
  assert.deepEqual(broken.changes, ['c'])
  broken.refuse(false)
  broken.pick('b')
  assert.equal(broken.win.location.hash, '#art/b')
  assert.equal(broken.states.at(-1), 'ready')
  broken.links.destroy()
}

for (const action of ['restore','foreign','history','same-hash','replace','pagehide','destroy']) {
  const s = fixture()
  s.pick('b')
  s.refuse('ignore')
  s.pick('c')
  if (action === 'restore') assert.ok(s.links.restore({picture:'a'}))
  if (action === 'foreign') s.navigate('#outside', 'hashchange')
  if (action === 'history') s.navigate('#art/a', 'hashchange')
  if (action === 'same-hash') s.navigate('#art/b', 'popstate')
  if (action === 'replace') s.navigate('#outside')
  if (action === 'pagehide') s.win.dispatchEvent(new Event('pagehide'))
  if (action === 'destroy') s.links.destroy()
  s.refuse(false)
  s.flush()
  assert.deepEqual(s.writes, ['#art/b','#art/c'], action)
  assert.deepEqual(s.changes, ['b','c'])
  if (action === 'history') assert.equal(s.field.value, 'a')
  s.links.destroy()
}

// Optional real-browser stress run. Do not assume a particular quota. Every
// visual step is immediate, even when the browser is refusing hash updates.
async function burst(page) {
  await page.goto(base + 'examples/post/')
  await page.locator('#message').fill('Private note')
  const sample = await page.evaluate(async () => {
    const buttons = Array.from(document.querySelectorAll('#scenes button'))
    const $ = id => document.getElementById(id)
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
    let firstRefusal
    for (let i = 1; i <= 223; i++) {
      $('next').click()
      const index = i % buttons.length
      const expected = buttons[index]
      const img = expected.querySelector('img')
      const pressed = buttons.filter(b => b.ariaPressed === 'true')
      if (pressed.length !== 1 || pressed[0] !== expected ||
          $('front').src !== img.src || $('front').alt !== img.alt ||
          $('position').textContent.trim() !== (index + 1) + ' / 4' ||
          $('copy').textContent !== 'Private note') throw Error('Out of sync on step ' + i)
      if (location.hash !== '#picture/' + expected.dataset.key) {
        if ($('address').dataset.state !== 'pending') throw Error('Unreported refusal at ' + i)
        firstRefusal ??= i
      }
      await wait(14)
    }
    const start = performance.now()
    while ($('address').dataset.state === 'pending' && performance.now() - start < 13000) await wait(50)
    return {
      firstRefusal, elapsed: Math.round(performance.now() - start),
      final: location.search + location.hash,
      status: $('address').dataset.state,
    }
  })
  assert.equal(sample.final, '#picture/woods')
  assert.ok(!sample.status || sample.status === 'ready')
  console.log(page.context().browser().browserType().name(), '223 selections, final Woods address', sample)
}

async function exercise(page) {
  await page.goto(base + 'examples/post/')
  await page.click('#next')
  await page.click('#next')
  assert.equal(new URL(page.url()).hash, '#picture/balloon')
  await page.goBack()
  await page.waitForSelector('[aria-pressed=true][data-key=moon]')
  await page.goForward()
  await page.waitForSelector('[aria-pressed=true][data-key=balloon]')
  // No loading hint on a successful write.
  assert.equal(await page.locator('#address').getAttribute('data-state'), null)
  await page.goto(base + 'examples/post/')
  await page.addScriptTag({ url: base + 'dist/auto-links.js' })
  const cases = await page.evaluate(async () => {
    const results = []
    for (const source of ['field','picker']) for (const edit of [
      'clone','remove','move','reorder','all','restore','change','destroy',
    ]) {
      const fixture = document.createElement('main')
      document.body.append(fixture)
      const menu = '<select data-pr-link="seat"><option>a</option><option>b</option><option>c</option></select>'
      const picker = '<pr-picker data-pr-link="seat"><button data-key="a">A</button><button data-key="b">B</button><button data-key="c">C</button></pr-picker>'
      const output = '<output data-pr-output="seat"></output>'
      fixture.innerHTML = '<section data-pr-scope>'+menu+picker+output+'</section><section data-pr-scope>'+menu+output+'</section>'
      const [left,right] = fixture.children
      const field = left.querySelector('select'), buttons = left.querySelector('pr-picker')
      const wait = () => new Promise(requestAnimationFrame)
      await wait()
      const pending = [], writes = []
      let finish
      const gate = new Promise(resolve => { finish = resolve })
      const links = Playroom.autoLinks(fixture, {
        onChange({value,signal}) {
          pending.push(value)
          gate.then(() => { if (!signal.aborted) writes.push(value) })
        },
      })
      links.restore('seat','c',right)
      if (source === 'field') {
        field.value = 'b'
        field.dispatchEvent(new Event('change', { bubbles:true }))
      } else buttons.querySelector('[data-key=b]').click()
      if (edit === 'clone') buttons.replaceWith(buttons.cloneNode(true))
      if (edit === 'remove') buttons.remove()
      if (edit === 'move') right.prepend(buttons)
      if (edit === 'reorder') left.prepend(buttons)
      if (edit === 'all') left.innerHTML = menu + picker + output
      if (edit === 'restore') links.restore('seat','a',left)
      if (edit === 'change') buttons.querySelector('[data-key=c]').click()
      if (edit === 'destroy') links.destroy()
      await wait()
      await wait()
      finish()
      await gate
      results.push({source,edit,pending,writes,other:right.querySelector('output').value})
      links.destroy()
      fixture.remove()
    }
    return results
  })
  for (const {source,edit,pending,writes,other} of cases) {
    const label = source + ' ' + edit
    assert.deepEqual(pending, edit === 'change' ? ['b','c'] : ['b'], label)
    assert.deepEqual(writes, ['restore','all','destroy'].includes(edit) ? [] : [edit === 'change' ? 'c' : 'b'], label)
    assert.equal(other, 'c')
  }
}

const {base,server} = await exampleServer(pathToFileURL(resolve(theme) + '/'))
try {
  for (const engine of [chromium,firefox,webkit]) {
    const browser = await engine.launch(engine === chromium
      ? { ignoreDefaultArgs: ['--disable-ipc-flooding-protection'] } : {})
    try {
      const page = await browser.newPage()
      const errors = []
      page.on('pageerror', e => errors.push(e.message))
      page.setDefaultTimeout(5000)
      await exercise(page)
      if (process.argv.includes('--burst')) await burst(page)
      assert.deepEqual(errors, [])
      console.log(engine.name(), 'Postcard Back/Forward + 16 pending-write cases passed')
    } finally { await browser.close() }
  }
} finally { server.close() }
