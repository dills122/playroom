// A page may call select() while a press or a choice is still being handled.
// The link must go on to report what the visitor did.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium, firefox, webkit } from 'playwright'

const consumer = process.env.PLAYROOM_CONSUMER
const pkg = consumer ? resolve(consumer, 'node_modules/playroom-theme') : process.cwd()
const dist = name => resolve(pkg, 'dist', name)

const picker = (id, keys = 'abc') => '<pr-picker id="' + id + '" data-pr-link="n">' +
  [...keys].map(key => '<button type="button" data-key="' + key + '">' + key + '</button>').join('') + '</pr-picker>'
const menu = '<select data-pr-link="n"><option>a</option><option>b</option><option>c</option></select>'

// `wire` runs before the link mounts, as a page's own listeners often do.
async function run(browser, html, auto, wire, act) {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setContent('<main>' + html + '</main>')
  await page.addStyleTag({ path: dist('connected.css') })
  for (const name of ['elements.js', 'links.js', 'auto-links.js']) await page.addScriptTag({ path: dist(name) })
  const result = await page.evaluate(async ({ auto, wire, act }) => {
    const tick = () => new Promise(done => setTimeout(done, 40))
    const $ = selector => document.querySelector(selector)
    const heard = [], signals = []
    Function('$', wire)($)
    await tick()
    const save = (value, signal) => { heard.push(value); signals.push(signal) }
    let group
    if (auto) {
      Playroom.autoLinks($('main'), { onChange: d => save(d.value, d.signal) })
      $('main').addEventListener('pr-link-change', e => heard.push('event ' + e.detail.value))
    } else group = Playroom.linkControls({ n: [...document.querySelectorAll('[data-pr-link]')] },
      { onChange: (value, detail) => save(value.n, detail.signal) })
    await tick()
    for (const step of act) {
      Function('$', step)($)
      await tick()
    }
    return { heard, aborted: signals.map(signal => signal.aborted) }
  }, { auto, wire, act })
  assert.deepEqual(errors, [])
  await page.close()
  return result
}

const press = (id, key) => `$('#${id} [data-key=${key}]').click()`
const choose = key => `const menu = $('select'); menu.value = '${key}'
  menu.dispatchEvent(new Event('change', { bubbles: true }))`
// The pattern in docs/choices.md for two pickers in different orders.
const partner = `$('#one').options = { change: (i, button) => $('#two').controller.selectKey(button.dataset.key) }`
const itself = `$('#one').options = { change: i => $('#one').controller.select(i) }`
const earlier = `$('select').addEventListener('change', e => $('#one').controller.selectKey(e.target.value))`
const map = `const map = $('pr-connected')
  map.options = { activate: key => map.controller.select(key), project: { format: 'playroom-connected',
    version: 1, title: 'Bay', parameter: 'Day', value: 0, wide: { width: 480, height: 180,
      layers: ['a', 'b', 'c'].map((key, i) => ({ type: 'control', key, label: key,
        x: 80 + i * 160, y: 90, width: 90, height: 70 })) } } }`

// Real clicks allow the browser to run microtasks between native listeners.
// Both a nested event and a corrected programmatic choice must keep the save.
async function nestedInput(browser, auto) {
  const page = await browser.newPage()
  try {
    await page.setContent('<main>' + picker('one') + menu + '</main>')
    for (const name of ['elements.js', 'links.js', 'auto-links.js'])
      await page.addScriptTag({ path: dist(name) })
    await page.evaluate(async auto => {
      const pick = document.querySelector('pr-picker')
      const field = document.querySelector('select')
      window.saved = []
      pick.options = { change: (_, button) => {
        field.dispatchEvent(new Event('input', { bubbles: true }))
        pick.controller.selectKey(button.dataset.key)
      } }
      await new Promise(resolve => setTimeout(resolve))
      const save = detail => {
        saved.push(detail.signal)
        pick.controller.select(2)
        pick.controller.select(1)
      }
      window.links = auto ? Playroom.autoLinks(document, { onChange: save }) :
        Playroom.linkControls({ n: [pick,field] }, { onChange: (_, detail) => save(detail) })
    }, auto)
    await page.locator('button[data-key=b]').click()
    assert.deepEqual(await page.evaluate(async () => {
      await new Promise(resolve => setTimeout(resolve, 40))
      return [document.querySelector('select').value, document.querySelector('pr-picker').controller.index,
        saved.map(signal => signal.aborted)]
    }), ['b',1,[false]])
  } finally {
    await page.close()
  }
}

const requested = process.argv.slice(2)
for (const engine of requested.length ? requested : ['chromium', 'firefox', 'webkit']) {
  const browser = await { chromium, firefox, webkit }[engine].launch()
  try {
    await nestedInput(browser, true)
    await nestedInput(browser, false)
    const two = picker('one') + picker('two', 'cba')
    const presses = [press('one', 'b'), press('one', 'c')]
    const got = {
      'autoLinks, change selects on a partner': await run(browser, two, true, partner, presses),
      'linkControls, change selects on a partner': await run(browser, two, false, partner, presses),
      'an earlier menu listener selects on a picker':
        await run(browser, picker('one') + menu, true, earlier, [choose('b'), choose('c')]),
      'change selects on its own picker': await run(browser, picker('one') + menu, true, itself, presses),
      'activate selects on its own map': await run(browser,
        '<pr-connected style="display:block;width:480px" data-pr-link="n"></pr-connected>' + menu,
        false, map, [`$('pr-connected [data-key=b]').click()`]),
      // The button selects first. The form resets the menu afterwards.
      'a reset button that also selects': await run(browser,
        '<form><select data-pr-link="n"><option>a</option><option>b</option><option>c</option></select>' +
        '<button type="reset" onclick="document.querySelector(\'#one\').controller.select(0)">Reset</button></form>' +
        picker('one'), true, '', [choose('c'), `$('[type=reset]').click()`]),
    }
    const linked = (...keys) => ({ heard: keys.flatMap(key => ['event ' + key, key]),
      aborted: keys.map((_, i) => i < keys.length - 1) })
    const byHand = (...keys) => ({ heard: keys, aborted: keys.map((_, i) => i < keys.length - 1) })
    assert.deepEqual(got, {
      'autoLinks, change selects on a partner': linked('b', 'c'),
      'linkControls, change selects on a partner': byHand('b', 'c'),
      'an earlier menu listener selects on a picker': linked('b', 'c'),
      'change selects on its own picker': linked('b', 'c'),
      'activate selects on its own map': byHand('b'),
      'a reset button that also selects': linked('c', 'a'),
    })
    console.log(engine, 'link press 25 · a select() during a press or a choice keeps its report')
  } finally {
    await browser.close()
  }
}
