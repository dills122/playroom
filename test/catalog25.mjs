import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'

// The pinned shelf in docs/catalog-options.md, run as a reader would paste it.
const pinned = [...readFileSync('docs/catalog-options.md', 'utf8').matchAll(/^```js\n([\s\S]*?)^```/gm)]
  .map(match => match[1]).find(code => code.includes('previous ?? pinnedOnly'))
assert.ok(pinned, 'Missing the pinned shelf sample')

async function pinnedShelf(browser) {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setContent('<label><input type="checkbox"> Pinned only</label><ul></ul>')
  await page.addScriptTag({ path: 'dist/collection.js' })
  await page.evaluate(sample => {
    const items = ['owl', 'fox', 'elk'].map(id => ({ id, title: id }))
    // What the page around the sample holds. A sample that declares its own wins.
    window.pins = Playroom.collection(items.map(item => item.id))
    window.render = item => {
      const row = document.createElement('li')
      row.innerHTML = '<button type="button" data-action="pin">Pin ' + item.title + '</button>'
      window.pins.mark(row.firstChild, item.id)
      row.firstChild.onclick = () => window.pins.toggle(item.id)
      return row
    }
    new Function('catalog', 'collection', 'items', 'list', 'pinnedOnly', sample)(Playroom.catalog,
      Playroom.collection, items, document.querySelector('ul'), document.querySelector('input'))
  }, pinned)
  const press = name => page.getByRole('button', { name: 'Pin ' + name }).press('Enter')
  const state = () => page.evaluate(() => [
    [...document.querySelectorAll('ul button')].map(b => b.textContent.slice(4)),
    document.activeElement.textContent.slice(4) || document.activeElement.localName,
  ])
  for (const name of ['owl', 'fox', 'elk']) await press(name)
  await page.getByRole('checkbox').check()
  const seen = []
  for (const name of ['fox', 'elk', 'owl']) {
    await press(name)
    seen.push(await state())
  }
  assert.deepEqual(seen, [
    [['owl', 'elk'], 'elk'],
    [['owl'], 'owl'],
    [[], 'input'],
  ])
  assert.deepEqual(errors, [])
  await page.close()
}

for (const engine of process.argv.includes('--chromium') ? [chromium] : [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    await pinnedShelf(browser)
    for (const element of [false, true]) {
      const page = await browser.newPage()
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.setContent('<input id="q"><button id="empty" hidden>Clear</button><pr-catalog><ul></ul></pr-catalog>')
      await page.addScriptTag({ path: element ? 'dist/elements.js' : 'dist/collection.js' })
      const result = await page.evaluate(async element => {
        const shelf = document.querySelector('pr-catalog')
        const list = shelf.querySelector('ul')
        const search = document.querySelector('#q')
        const empty = document.querySelector('#empty')
        const events = [], active = [], rows = ids => ids.split('').map(id => ({ id }))
        let direct = false, declined = false, move = false
        const options = {
          empty, search,
          focusOnRemove({ key, index, action, control, next, previous }) {
            events.push([key, index, control.id, action, next?.id || null, previous?.id || null])
            if (!declined) return next || previous || empty
          },
          render({ id }) {
            // Multiple roots per key, with an unrelated button and an unavailable candidate.
            const t = document.createElement('template')
            t.innerHTML = '<li><button data-action="details">Details</button></li>' +
              '<li><button id="' + id + '" data-action="pin" ' + (id === 'c' ? 'disabled' : '') + '>Unpin</button></li>'
            return t.content
          },
          change() { if (move) search.focus() },
        }
        function mount() {
          const items = rows('abcd')
          if (element) shelf.options = { ...options, items }
          else {
            direct = Playroom.catalog(items, { ...options, list })
            direct.update()
          }
        }
        const ready = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const draw = ids => {
          ;(direct || shelf.controller).replace(rows(ids))
          active.push(document.activeElement.id)
        }
        mount()
        await ready()
        list.querySelector('#b').focus()
        draw('acdb') // a surviving control keeps focus by ID
        draw('abcd')
        draw('acd') // c is disabled
        draw('ac')
        draw('') // empty action becomes visible on this redraw
        search.focus()
        draw('abcd')
        draw('a')
        list.querySelector('#a').focus()
        declined = true
        draw('b') // callback can decline focus
        list.querySelector('#b').focus()
        declined = false
        move = true
        draw('a') // the app moves focus on purpose
        move = false
        options.focusOnRemove = search
        if (direct) direct.destroy()
        mount()
        await ready()
        list.querySelector('#a').focus()
        draw('b')
        return { active, events }
      }, element)
      assert.deepEqual(result.active, ['b', 'b', 'd', 'a', 'empty', 'q', 'q', '', 'q', 'q'])
      assert.deepEqual(result.events, [
        ['b', 1, 'b', 'pin', 'd', 'a'],
        ['d', 2, 'd', 'pin', null, 'a'],
        ['a', 0, 'a', 'pin', null, null],
        ['a', 0, 'a', 'pin', 'b', null],
      ])
      assert.deepEqual(errors, [])
      await page.close()
    }
    console.log(engine.name(), 'catalog removal fallback, same-key preservation, empty list and outside focus passed')
  } finally {
    await browser.close()
  }
}
