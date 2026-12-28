// Check control replacement both during and after setup, plus CSS scoping and image readiness.
import { chromium, firefox, webkit } from 'playwright'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const url = (f) => pathToFileURL(resolve(process.argv[2] || '.', f)).href
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  const errors = []
  try {
    const p = await browser.newPage({ offline: true, viewport: { width: 390, height: 750 } })
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(6000)
    await p.goto(pathToFileURL(resolve('example.html')).href)
    const svg = (fill) =>
      'data:image/svg+xml,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect fill="' +
          fill +
          '" width="60" height="60"/></svg>'
      )
    await p.setContent(`<!doctype html><head><link href="${url('dist/elements.css')}" rel="stylesheet"><link href="${url('dist/native.css')}" rel="stylesheet"></head>
  <body data-playroom="shelf">
    <foreign-example class="app-pr-color">Hello</foreign-example>
    <pr-tabs active="1"><div role="tablist"><button role="tab" aria-controls="x">One</button><button role="tab" aria-controls="y">Two</button></div></pr-tabs>
    <p id="x">Panel 1</p><p id="y">Panel 2</p>
    <pr-picker><div data-pr-root><button>1</button></div></pr-picker>
    <pr-data><table><thead><tr><th data-sort>Birds</th></tr></thead><tbody><tr><td>Robin</td></tr><tr><td>Crane</td></tr></tbody></table></pr-data>
    <pr-catalog><ul><li>Placeholder</li></ul></pr-catalog>
    <pr-picture style="width:60px;background:white" preview="${svg('red')}"><img src="${svg('transparent')}" alt="Transparent"></pr-picture>
    <pr-button><button>Send</button></pr-button></body>`)
    await p.evaluate(() => {
      window.values = []
      const tabs = document.querySelector('pr-tabs')
      const root = tabs.firstElementChild
      tabs.options = {
        change: (i) => {
          values.push(i)
          if (tabs.firstElementChild === root) root.replaceWith(root.cloneNode(true))
        },
      }
      document.querySelector('pr-catalog').options = {
        items: [{ id: 'A' }],
        render: (item) => Object.assign(document.createElement('li'), { textContent: item.id }),
      }
    })
    await p.addScriptTag({ url: url('dist/elements.js') })
    await p.waitForSelector('pr-picture[data-image=ready]')
    await p.waitForTimeout(320)
    const report = await p.evaluate(async () => {
      const q = (s) => document.querySelector(s)
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      const results = {}
      const tabs = q('pr-tabs')
      results.liveTarget = tabs.control === tabs.firstElementChild
      const isolated = tabs.cloneNode(true)
      for (const tab of isolated.querySelectorAll('[role=tab]'))
        tab.removeAttribute('aria-selected')
      const initial = []
      isolated.options = { change: (i) => initial.push(i) }
      document.body.append(isolated)
      await frame()
      results.initial = initial.slice()
      isolated.remove()
      results.listKept = !!q('pr-catalog ul')
      q('th button').click()
      q('tbody').insertAdjacentHTML('beforeend', '<tr><td>Albatross</td></tr>')
      await frame()
      results.sortCorrect = q('th').ariaSort !== 'ascending' || q('td').textContent === 'Albatross'
      const el = q('pr-button'),
        original = el.control
      el.setAttribute('tone', 'info')
      original.replaceWith(document.createElement('button'))
      await frame()
      results.liveSwap =
        original.dataset.tone === undefined &&
        el.control === el.firstElementChild &&
        el.control.dataset.tone === 'info'
      results.unrelatedInline = getComputedStyle(q('foreign-example')).display === 'inline'
      const preview = q('pr-picture [data-preview]')
      results.previewRetired =
        !preview ||
        getComputedStyle(preview).display === 'none' ||
        getComputedStyle(preview).opacity === '0'
      return results
    })
    const image = await p.locator('pr-picture').screenshot()
    const pixel = await p.evaluate(async (bytes) => {
      const im = new Image()
      im.src = 'data:image/png;base64,' + bytes
      await im.decode()
      const g = document.createElement('canvas').getContext('2d')
      g.drawImage(im, 0, 0)
      return Array.from(g.getImageData(30, 30, 1, 1).data)
    }, image.toString('base64'))
    report.transparentImageClear = pixel[1] > 245 && pixel[2] > 245
    console.log(JSON.stringify({ engine: engine.name(), pixel, ...report, errors }))
    if (Object.values(report).includes(false) || report.initial.join() !== '1' || errors.length)
      process.exitCode = 1
  } finally {
    await browser.close()
  }
}
