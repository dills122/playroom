// One choice in five kinds of controls. Exercise every direction, not just a master input.
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const theme = process.env.PLAYROOM_QA_THEME
const { server, base } = await exampleServer(theme && pathToFileURL(resolve(theme) + '/'))
async function exercise(browser, late) {
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  const url = base + 'mix.html'
  await page.route(url, r => r.fulfill({ contentType: 'text/html', body: `
    <link rel="stylesheet" href="dist/playroom.css">
    <link rel="stylesheet" href="dist/connected.css">
    <body data-playroom="midnight">
    <pr-picker id="keys"><button data-key="b">Blue</button><button data-key="a">Amber</button></pr-picker>
    <form id="choices"><pr-select><select id="menu"><option value="a">A</option><option value="b">B</option></select></pr-select>
    <pr-tabs id="tabs" role="tablist">
      <button type="button" data-key="a" role="tab" aria-controls="alpha">Apple</button>
      <button type="button" data-key="b" role="tab" aria-controls="beta">Berry</button>
    </pr-tabs>
    <div id="alpha">First</div><div id="beta">Second</div>
    <pr-sequence id="steps"><button type="button" id="prev">Previous</button><button type="button" id="next">Next</button></pr-sequence>
    <pr-connected id="map" style="display:block;width:440px"></pr-connected>
    <div id="places"><button type="button" data-key="b">Bridge</button><button type="button" data-key="a">Arch</button></div>
    <select id="light"><option>day</option><option>night</option></select></form>
    <script src="dist/links.js"></script>
  ` }))
  await page.goto(url + '#visit/a/night')
  if (!late) await page.addScriptTag({url: base + 'dist/elements.js'})
  await page.evaluate(() => {
    const $ = id => document.getElementById(id)
    document.addEventListener('pr-error', event => { throw event.detail.error })
    window.log = []
    window.events = []
    $('steps').options = { items: ['b','a'], previous: $('prev'), next: $('next'), initial: false }
    $('map').options = {
      project: {
        format: 'playroom-connected', version: 1, title: 'Park', parameter: 'Time', value: 0,
        wide: { width: 400, height: 140, layers: ['a','b'].map((key,i) => ({
          type:'control', key, label:key.toUpperCase(), x:100+200*i, y:70, width:100, height:70,
        })) },
      },
      directory: { root: $('places') },
      activate: key => window.events.push('activate:'+key),
    }
    window.start = () => {
      window.life = new AbortController()
      window.link = Playroom.linkControls({
        place: [$('keys'), $('menu').parentElement, $('map'), $('steps'), $('tabs')], light: $('light'),
      }, {
        signal: life.signal, hash: 'visit',
        render(state, source) { window.log.push([state.place, state.light, source?.localName || 'restore']) },
      })
    }
    document.addEventListener('pr-change', e => {
      if (e.target.controller && e.target.id !== 'map') window.events.push(e.target.id)
    })
    window.start()
  })
  if (late) await page.addScriptTag({url: base + 'dist/elements.js'})
  await page.waitForFunction(() => window.link?.value)
  let count = 0
  async function verify(place, source, light = 'night') {
    const result = await page.evaluate(() => {
      const $ = selector => document.querySelector(selector)
      return {
        row: window.log.at(-1), count: window.log.length,
        values: [
          $('#keys [aria-pressed=true]').dataset.key,
          $('#menu').value, $('#map').controller.report.selected,
          $('#places [aria-pressed=true]').dataset.key,
          $('#steps').options.items[$('#steps').controller.index],
          $('#tabs [aria-selected=true]').dataset.key,
          $('#alpha').hidden ? 'b' : 'a',
        ],
      }
    })
    assert.deepEqual(result, { row:[place, light, source], count:++count, values:Array(7).fill(place) })
  }
  await verify('a','restore')
  await page.click('#keys [data-key=b]')
  await verify('b','pr-picker')
  await page.press('#next', 'Enter')
  await verify('a','pr-sequence')
  await page.press('#tabs [data-key=a]', 'ArrowRight')
  await verify('b','pr-tabs')
  assert.equal(await page.evaluate(() => document.activeElement.dataset.key), 'b')
  await page.selectOption('#menu','a')
  await verify('a','pr-select')
  await page.click('#map [data-key=b]')
  await verify('b','pr-connected')
  await page.click('#places [data-key=a]')
  await verify('a','pr-connected')
  await page.selectOption('#light','day')
  await verify('a','select','day')
  assert.deepEqual(await page.evaluate(() => window.events), ['keys','steps','tabs','activate:b','activate:a'])
  await page.goBack()
  await page.waitForFunction(() => window.link.value.light === 'night')
  await verify('a','restore')
  const before = page.url()
  assert.equal(await page.evaluate(() => link.restore({place:'missing'})),false)
  assert.equal(await page.evaluate(() => link.restore({place:'b',light:'day'})),true)
  await verify('b','restore','day')
  assert.equal(page.url(),before)
  await page.evaluate(() => {
    const keys = document.querySelector('#keys')
    keys.prepend(keys.lastElementChild)
    keys.refresh()
    document.body.append(keys)
    document.querySelector('#map').controller.refresh()
    document.querySelector('#steps').refresh()
  })
  await page.waitForFunction(() => document.querySelector('#keys [aria-pressed=true]')?.dataset.key === 'b')
  // A restore in the same task must survive the pending hashchange from a press.
  await page.evaluate(async () => {
    const settled = new Promise(resolve => addEventListener('hashchange', () => resolve(), { once:true }))
    document.querySelector('#keys [data-key=a]').click()
    link.restore({place:'b',light:'night'})
    await settled
  })
  assert.deepEqual(await page.evaluate(() => window.log.at(-2)), ['a','day','pr-picker'])
  count++
  await page.evaluate(() => {
    const form = document.querySelector('form')
    form.addEventListener('reset', e => e.preventDefault(), { once:true })
    form.reset()
  })
  await verify('b','restore')
  await page.evaluate(() => document.querySelector('form').reset())
  await page.waitForFunction(() => link.value.place === 'a')
  await verify('a','select','day')
  await page.evaluate(() => { life.abort(); link.destroy() })
  await page.click('#keys [data-key=b]')
  assert.equal(await page.inputValue('#menu'),'a')
  assert.equal(await page.evaluate(() => window.log.length),count)
  const messages = await page.evaluate(() => {
    const first = document.querySelector('#keys')
    const other = document.querySelector('#menu')
    const invalid = []
    for (const group of [[null], [first, first], [document.body]]) {
      try { Playroom.linkControls({ zone:group }) } catch (e) { invalid.push(e.message) }
    }
    const copy = other.cloneNode(true)
    copy.id = 'second-menu'
    copy.options[1].value = 'typo'
    try { Playroom.linkControls({ zone:[other, copy] }) } catch (e) { invalid.push(e.message) }
    other.options[1].value='typo'
    try { Playroom.linkControls({ zone:[first, other] }) } catch (e) { invalid.push(e.message) }
    other.options[1].value='a'
    try { Playroom.linkControls({ zone:[first, other] }) } catch (e) { invalid.push(e.message) }
    return invalid
  })
  assert.equal(messages.length, 6)
  assert.match(messages[3], /zone <select> #second-menu is missing key "b"/)
  assert.match(messages[4], /zone <select> #menu is missing key "b"/)
  assert.match(messages[5], /#menu repeats key "a"/)
  assert.deepEqual(errors, [])
  await page.close()
}

async function guides(browser) {
  const page = await browser.newPage({viewport:{width:365,height:810}})
  page.setDefaultTimeout(4500)
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
  await page.addInitScript(() => document.addEventListener('pr-error', e => { throw e.detail.error }))
  await page.goto(base + 'docs/components/index.html#link-controls')
  const demo = page.frameLocator('#example')
  await demo.getByRole('button', {name:'Acorn FM'}).press('Space')
  assert.equal(await demo.locator('select').inputValue(),'acorn')
  assert.match(await demo.locator('#now').textContent(),/Story hour/)
  for (const id of ['buttonKey','optionKey','sharedKey']) assert.match(await page.innerText('#'+id),/acorn/)
  await demo.locator('select').selectOption('pond')
  assert.equal(await demo.getByRole('button', {name:'Pond Radio'}).getAttribute('aria-pressed'),'true')
  assert.match(await page.innerText('#sharedKey'),/pond/)
  await page.click('#buildPath a[href="#browse-results"]')
  const search = demo.locator('#query')
  await search.fill('lake')
  await demo.getByRole('button', {name:'Next'}).press('Enter')
  assert.match(await demo.locator('output').textContent(), /Frog/)
  await demo.locator('#fact').press('Enter')
  await demo.getByRole('dialog',{name:/Frog/}).waitFor()
  assert.match(await demo.locator('dialog').textContent(), /ripples/)
  await page.keyboard.press('Escape')
  await demo.locator('#fact:focus').waitFor()
  await search.fill('moon')
  assert.match(await demo.locator('output').textContent(), /No matches/)
  assert.ok(await demo.locator('#fact').isDisabled())
  assert.equal(await demo.locator('[data-count]').textContent(), '0 / 0')
  await search.fill('')
  assert.match(await demo.locator('output').textContent(), /Otter/)
  assert.equal(await demo.locator('[data-count]').textContent(), '1 / 3')
  assert.deepEqual(errors, [])
  await page.close()
}


try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      await guides(browser)
      for (const late of [false,true]) await exercise(browser,late)
      console.log(engine.name(), 'guide examples, linked views, independent groups, keyboard, history, remount and cleanup passed')
    } finally { await browser.close() }
  }
} finally { server.close() }
