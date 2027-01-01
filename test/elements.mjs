import { chromium, firefox, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const engine = process.argv.includes('--webkit')
  ? webkit
  : process.argv.includes('--firefox')
    ? firefox
    : chromium
const browser = await engine.launch()
const data = JSON.parse(readFileSync('catalog.json', 'utf8'))
const html = `<body data-playroom="midnight">
<form><pr-input><input id="name" name="name" value="Moss"></pr-input>
<pr-button id="save" tone="blue"><button type="submit">Save</button></pr-button></form>
<pr-favorite><button>Favorite</button></pr-favorite>
<pr-tabs role="tablist" aria-label="Animal">
<button role="tab" aria-controls="owl">Owl</button>
<button role="tab" aria-controls="cat">Cat</button></pr-tabs>
<div id="owl" role="tabpanel">Owl</div><div id="cat" role="tabpanel">Cat</div>
<pr-dialog><dialog aria-label="New note"><button>Close</button></dialog></pr-dialog>
<pr-toast duration="2000"></pr-toast>
<pr-picker><button>A</button><button>B</button></pr-picker>
<pr-data><table><thead><tr><th data-sort="number">Score</th></tr></thead><tbody><tr><td>10</td></tr><tr><td>2</td></tr></tbody></table></pr-data>
<pr-card>Card</pr-card>
<div class="pr-list-item" id="caption" style="width:275px">
 <pr-picture style="width:68px;height:51px;flex:none"></pr-picture>
 <span style="min-width:0">Top pick from the midnight story collection</span>
</div>
<pr-orb><button>Go</button></pr-orb>
<pr-match><button data-pair="x">One</button><button data-pair="x">Two</button></pr-match>
<pr-inspector><button>Home</button><button>Away</button></pr-inspector>`
try {
  const p = await browser.newPage()
  p.setDefaultTimeout(5000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.setContent(html)
  for (const file of ['native', 'studio', 'collection'])
    await p.addStyleTag({ path: 'dist/' + file + '.css' })
  await p.evaluate(() => {
    window.changes = []
    document.querySelector('pr-inspector').options = { initial: 1 }
    document.querySelector('pr-picker').options = { active: 1, change: (i) => changes.push(i) }
    document.addEventListener('pr-error', (e) => {
      throw e.detail.error
    })
    document.querySelector('form').onsubmit = (e) => {
      e.preventDefault()
      window.submitted = new FormData(e.target).get('name')
    }
  })
  await p.addScriptTag({ path: 'dist/elements.js' })
  await p.addScriptTag({ path: 'dist/elements.js' })
  assert.deepEqual(
    await p.evaluate(
      (tags) => tags.filter((t) => !customElements.get(t)),
      Object.keys(data.elements)
    ),
    []
  )
  assert.deepEqual(
    await p.evaluate(() => [
      document.querySelector('pr-card').className,
      save.control.className,
      save.control.dataset.tone,
      document.querySelector('pr-picker button:last-child').getAttribute('aria-pressed'),
    ]),
    ['pr-card', 'pr-button', 'blue', 'true']
  )
  assert.ok(await p.locator('pr-orb button.pr-button.pr-orb').count())
  await p.click('pr-match button:first-child')
  await p.click('pr-match button:last-child')
  assert.equal(await p.locator('pr-match button:disabled').count(), 2)
  assert.ok(
    await p.locator('#caption').evaluate((row) => {
      const [picture, caption] = [...row.children].map((el) => el.getBoundingClientRect())
      return caption.left >= picture.right && caption.top < picture.bottom
    }),
    'Two-part captions should wrap next to the thumbnail'
  )
  await p.click('#save button')
  assert.equal(await p.evaluate(() => window.submitted), 'Moss')
  await p.evaluate(() => {
    save.disabled = true
    save.setAttribute('tone', 'danger')
  })
  assert.equal(await p.locator('#save button').isDisabled(), true)
  assert.equal(await p.locator('#save button').getAttribute('data-tone'), 'danger')
  await p.locator('[role=tab]').first().focus()
  await p.keyboard.press('ArrowRight')
  assert.equal(await p.locator('#owl').isHidden(), true)
  assert.equal(await p.locator('#cat').isVisible(), true)
  await p.click('pr-favorite button')
  assert.equal(await p.getAttribute('pr-favorite button', 'aria-pressed'), 'true')
  await p.evaluate(() => {
    const node = document.querySelector('pr-picker')
    node.remove()
    document.body.append(node)
  })
  await p.click('pr-picker button:first-child')
  assert.deepEqual(await p.evaluate(() => changes), [0])
  await p.evaluate(() => {
    const node = document.querySelector('pr-picker')
    node.remove()
    node.firstElementChild.click()
  })
  assert.deepEqual(await p.evaluate(() => changes), [0])
  await p.click('th button')
  assert.equal(await p.locator('td').first().innerText(), '2')
  await p.evaluate(() => {
    document.querySelector('pr-dialog').controller.open()
    document.querySelector('pr-toast').controller.push('Saved', {
      action: {
        label: 'Undo',
        run() {
          window.undone = true
        },
      },
    })
  })
  await p.getByRole('button', { name: 'Undo' }).click()
  assert.equal(await p.evaluate(() => window.undone), true)
  await p.evaluate(() => document.querySelector('pr-dialog').controller.close())
  await p.evaluate(() => {
    save.replaceChildren(document.createElement('button'))
  })
  await p.waitForSelector('#save button.pr-button:disabled')
  await p.evaluate(() => {
    save.removeAttribute('tone')
    save.disabled = false
  })
  assert.equal(await p.getAttribute('#save button', 'data-tone'), null)
  const svg =
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="8"><rect width="10" height="8"/></svg>'
    )
  let send
  await p.route(
    'https://playroom.test/slow.svg',
    (route) =>
      new Promise((resolve) => {
        send = async () => {
          await route.fulfill({
            contentType: 'image/svg+xml',
            body: decodeURIComponent(svg.split(',')[1]),
          })
          resolve()
        }
      })
  )
  const waiting = p.waitForRequest('https://playroom.test/slow.svg')
  await p.evaluate((src) => {
    const el = document.createElement('pr-picture')
    el.setAttribute('preview', src)
    el.innerHTML =
      '<img alt="Black rectangle" width="10" height="8" src="https://playroom.test/slow.svg">'
    document.body.append(el)
  }, svg)
  await waiting
  await p.waitForSelector('pr-picture[data-image=loading] img[data-preview]')
  assert.equal(
    await p
      .locator('pr-picture img[alt="Black rectangle"]')
      .evaluate((el) => getComputedStyle(el).opacity),
    '0'
  )
  await send()
  await p.waitForSelector('pr-picture[data-image=ready]')
  await p.evaluate(() => {
    document.querySelector('pr-picture img:not([data-preview])').src =
      'data:image/png;base64,broken'
  })
  await p.waitForSelector('pr-picture[data-image=error]')
  await p.evaluate((src) => {
    document.querySelector('pr-picture img:not([data-preview])').src = src
  }, svg)
  await p.waitForSelector('pr-picture[data-image=ready]')
  const fallback = await browser.newPage({ javaScriptEnabled: false })
  await fallback.setContent(
    '<style>' +
      readFileSync('dist/native.css', 'utf8') +
      '</style><body data-playroom="shelf"><pr-picture><img data-preview alt="" src="' +
      svg +
      '"><img alt="Image" src="' +
      svg +
      '"></pr-picture>'
  )
  assert.equal(await fallback.locator('img[alt="Image"]').isVisible(), true)
  assert.equal(await fallback.locator('[data-preview]').isVisible(), false)
  // Bound the failure in case a helper starts observing its own output again.
  const lifecycle = await p.evaluate(async () => {
    const tick = () => new Promise(requestAnimationFrame)
    const thread = document.createElement('pr-thread')
    let mounts = 0
    thread.addEventListener('pr-ready', () => {
      if (++mounts > 4) thread.remove()
    })
    document.body.append(thread)
    await tick()
    const drawings = thread.querySelectorAll('svg').length
    thread.remove()

    const tabs = document.createElement('pr-tabs')
    tabs.setAttribute('active', '1')
    tabs.innerHTML =
      '<button role="tab" aria-controls="owl">Owl</button><button role="tab" aria-controls="cat">Cat</button>'
    const changes = []
    tabs.options = {
      change(i) {
        changes.push(i)
        if (changes.length === 1) tabs.append(tabs.firstElementChild.cloneNode(true))
      },
    }
    document.body.append(tabs)
    await tick()
    tabs.options = {
      change(i) {
        changes.push('new' + i)
      },
    }
    await tick()
    tabs.lastElementChild.click()
    tabs.remove()
    let detached = 0
    tabs.options = {
      change() {
        detached++
        tabs.remove()
      },
    }
    document.body.append(tabs)
    await tick()
    tabs.firstElementChild.click()
    return [mounts, drawings, changes, detached, !!tabs.controller]
  })
  assert.deepEqual(lifecycle, [1, 1, [1, 1, 'new2'], 1, false])
  for (const shadow of [false, true]) {
    const stops = await p.evaluate(async (shadow) => {
      const host = document.createElement('div')
      document.body.append(host)
      const parent = shadow ? host.attachShadow({ mode: 'open' }) : host
      const grid = document.createElement('pr-grid')
      grid.setAttribute('columns', '4')
      const cells = Array.from({ length: 8 }, () => document.createElement('button'))
      grid.append(...cells)
      parent.append(grid)
      await Promise.resolve()
      const snapshot = () => ({
        focused: cells.indexOf(grid.getRootNode().activeElement) + 1,
        stops: cells.flatMap((cell, i) => cell.tabIndex === 0 ? [i + 1] : []),
      })
      const initial = snapshot()
      cells[6].focus()
      grid.setAttribute('columns', '2')
      await Promise.resolve()
      const resized = snapshot()
      cells[6].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }))
      grid.refresh()
      const refreshed = snapshot()
      host.remove()
      return { initial, resized, refreshed }
    }, shadow)
    assert.deepEqual(stops, {
      initial: { focused: 0, stops: [1] },
      resized: { focused: 7, stops: [7] },
      refreshed: { focused: 5, stops: [5] },
    })
  }
  assert.deepEqual(errors, [])
  console.log(
    engine.name(),
    Object.keys(data.elements).length,
    'registered tags, native forms, keyboard, lifecycle, dialog, sort, preview, no-script fallback passed'
  )
} finally {
  await browser.close()
}
