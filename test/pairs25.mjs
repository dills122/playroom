import { chromium, firefox, webkit } from 'playwright'
import assert from 'node:assert/strict'
import path from 'node:path'

// Reverse the authored order on the right and exercise both directions.
const pkg = process.env.PLAYROOM_CONSUMER
  ? path.resolve(process.env.PLAYROOM_CONSUMER, 'node_modules/playroom-theme')
  : process.cwd()
const types = ['select', 'pr-select', 'pr-picker', 'pr-tabs', 'pr-sequence', 'pr-connected']
const rows = []
function markup(tag, id, keys) {
  const head = '<' + tag + ' id="' + id + '" data-pr-link="station" '
  const opts = keys.map((k) => '<option>' + k + '</option>').join('')
  const btn = keys
    .map(
      (k) =>
        '<button type="button" data-key="' +
        k +
        '"' +
        (tag === 'pr-tabs' ? ' role="tab" aria-controls="' + id + '-' + k + '"' : '') +
        '>' +
        k +
        '</button>'
    )
    .join('')
  switch (tag) {
    case 'select':
      return head + '>' + opts + '</select>'
    case 'pr-select':
      return head + '><select>' + opts + '</select></pr-select>'
    case 'pr-picker':
      return head + '>' + btn + '</pr-picker>'
    case 'pr-tabs':
      return (
        head +
        ' role="tablist">' +
        btn +
        '</pr-tabs>' +
        keys.map((k) => '<div id="' + id + '-' + k + '">' + k + '</div>').join('')
      )
    case 'pr-sequence':
      return head + '><button type="button">Next</button></pr-sequence>'
    case 'pr-connected':
      return head + ' style="display:block;width:440px"></pr-connected>'
  }
}
async function run(engine) {
  const browser = await engine.launch()
  try {
    const p = await browser.newPage()
    const errors = []
    p.setDefaultTimeout(3500)
    p.on('pageerror', (e) => errors.push(e.message))
    await p.setContent('<!doctype html><main id="tester"></main>')
    for (const f of [
      'native.css',
      'elements.css',
      'connected.css',
      'studio.css',
      'elements.js',
      'auto-links.js',
    ]) {
      const opts = { path: path.join(pkg, 'dist', f) }
      if (f.endsWith('css')) await p.addStyleTag(opts)
      else await p.addScriptTag(opts)
    }
    for (const [i, a] of types.entries())
      for (const b of types.slice(i)) {
        const row = { engine: engine.name(), a, b }
        const input = async (id, t, k) => {
          const el = p.locator('#' + id)
          if (t === 'select') await el.selectOption(k)
          else if (t === 'pr-select') await el.locator('select').selectOption(k)
          else if (t === 'pr-sequence') await el.locator('button').click()
          else await el.locator('button[data-key="' + k + '"]').click()
        }
        try {
          await p.evaluate(async (html) => {
            window.log = []
            window.tick = () =>
              new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
            tester.innerHTML = html + '<output data-pr-output="station"></output>'
            for (const el of tester.querySelectorAll('[data-pr-link]')) {
              const items = el.id === 'L' ? ['a', 'b'] : ['b', 'a']
              if (el.localName === 'pr-sequence')
                el.options = { items, initial: false, next: el.firstChild, end: 'wrap' }
              if (el.localName === 'pr-connected')
                el.options = {
                  project: {
                    format: 'playroom-connected',
                    version: 1,
                    title: 'Pair',
                    parameter: 'Time',
                    value: 0,
                    wide: {
                      width: 440,
                      height: 140,
                      layers: items.map((key, j) => ({
                        key,
                        label: key,
                        type: 'control',
                        x: 100 + j * 220,
                        y: 70,
                        width: 80,
                        height: 60,
                      })),
                    },
                  },
                }
            }
            await tick()
            window.links = Playroom.autoLinks(tester, { onChange: (d) => log.push(d.value) })
            await tick()
            window.read = () => {
              const keys = [...tester.querySelectorAll('[data-pr-link]')].map((el) => {
                if (el.localName === 'select') return el.value
                if (el.localName === 'pr-select') return el.querySelector('select').value
                if (el.localName === 'pr-connected') return el.controller.report.selected
                if (el.localName === 'pr-sequence') return el.options.items[el.controller.index]
                return el.querySelector('button[aria-selected=true],button[aria-pressed=true]')?.dataset
                  .key
              })
              return [
                links.groups[0]?.status,
                ...keys,
                tester.querySelector('output').textContent,
                log.join(''),
              ]
            }
            links.restore('station', 'a')
          }, markup(a, 'L', ['a', 'b']) + markup(b, 'R', ['b', 'a']))
          for (const [key, log, which] of [
            ['a', '', 'initial'],
            ['b', 'b', 'left'],
            ['a', 'ba', 'right'],
            ['b', 'ba', 'restore'],
          ]) {
            if (which === 'left') await input('L', a, key)
            if (which === 'right') await input('R', b, key)
            if (which === 'restore') await p.evaluate(() => links.restore('station', 'b'))
            row[which] = await p.evaluate(() => read())
            assert.deepEqual(row[which], ['ready', key, key, key, log])
          }
          row.result = 'pass'
        } catch (e) {
          row.result = e.message.slice(0, 250)
        } finally {
          await p.evaluate(() => {
            window.links?.destroy()
            tester.replaceChildren()
          })
        }
        if (errors.length) row.errors = errors.splice(0)
        rows.push(row)
      }
  } finally {
    await browser.close()
  }
}
for (const e of [chromium, firefox, webkit]) await run(e)
const bad = rows.filter((x) => x.result !== 'pass' || x.errors)
assert.deepEqual(bad, [])
assert.equal(rows.length, 63)
console.log('63 pairing checks passed across Chromium, Firefox and WebKit')
