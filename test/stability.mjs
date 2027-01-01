// Paired checks for 0.16.3 and 0.16.4. Each "bug" fails on the release before. Each "use" covers normal use beside it.
// node test/stability.mjs [--firefox|--webkit] [folder to test]
import assert from 'node:assert/strict'
import http from 'node:http'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { chromium, firefox, webkit } from 'playwright'

const args = process.argv.slice(2)
const engine = args.includes('--webkit') ? webkit : args.includes('--firefox') ? firefox : chromium
const root = resolve(args.find((arg) => !arg.startsWith('--')) || '.')
const types = { '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' }
const pages = new Map()
// Pictures that arrive when the test says so. Checks run side by side, so each has its own.
const held = [], heldMap = []
// Saves need a real origin and real navigation. Everything else shares the server.
const server = http.createServer((request, response) => {
  const url = request.url.split('?')[0]
  if (url === '/slow.svg' || url === '/map.svg')
    return (url === '/map.svg' ? heldMap : held).push(() => {
      response.writeHead(200, { 'content-type': 'image/svg+xml' })
      response.end('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="180"><rect width="300" height="180"/></svg>')
    })
  const html = pages.get(url)
  const file = join(root, url)
  if (html === undefined && !(url.startsWith('/dist/') || url.startsWith('/fonts/')))
    return response.writeHead(404).end()
  if (html === undefined && !existsSync(file)) return response.writeHead(404).end()
  response.writeHead(200, { 'content-type': html === undefined ? types[extname(file)] : 'text/html' })
  response.end(html ?? readFileSync(file))
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const origin = 'http://127.0.0.1:' + server.address().port
const browser = await engine.launch()
const sheets = (...names) =>
  names.map((name) => `<link rel="stylesheet" href="/dist/${name}.css">`).join('')
const script = (name) => `<script src="/dist/${name}.js"></script>`
const full = sheets('playroom', 'elements', 'studio', 'collection', 'composition', 'activities')
let count = 0

async function open(body, { width = 700, head = full, context: options, init, waitUntil } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 600 }, ...options })
  const page = await context.newPage()
  page.setDefaultTimeout(20000)
  page.log = []
  page.errors = []
  page.on('console', (message) => page.log.push(message))
  page.on('pageerror', (error) => page.errors.push(error.message))
  if (init) await page.addInitScript(init)
  const path = '/page' + ++count
  pages.set(path, `<!doctype html><html lang="en"><title>Check</title>${head}<body data-playroom="shelf" style="margin:0">${body}`)
  pages.set('/next', '<!doctype html><title>Next</title>')
  await page.goto(origin + path, { waitUntil })
  return page
}
// Two frames cover mutation observers, microtasks and a requestAnimationFrame callback.
const settle = (page) =>
  page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done)))))
const stops = ['North gate', 'Pond', 'Star deck', 'Kitchen']
  .map((name) => `<a class="pr-anchor pr-button" href="#x">${name}</a>`)
  .join('')
const art = '<div class="pr-center"><svg viewBox="0 0 300 180" width="100%"><rect width="300" height="180"/></svg></div>'
const board = (style = '', inner = art + stops) =>
  `<div style="padding:24px"><pr-composition id="board" class="pr-composition" style="${style}">${inner}</pr-composition></div><p id="below">Next</p>`
const row = (name, votes) =>
  `<tr><td>${name}</td><td class="n">${votes}</td><td><button aria-label="Vote for ${name}">+1</button><input aria-label="Note for ${name}" value="abcdef"></td></tr>`
const table = `<pr-data><table class="pr-data"><thead><tr><th data-sort>Name</th><th data-sort="number"><button id="votes">Votes</button></th><th>Vote</th></tr></thead>
  <tbody>${row('Finch', 3)}${row('Crane', 1)}${row('Robin', 2)}${row('Heron', 9)}</tbody></table></pr-data>`
const voting = () => {
  for (const button of document.querySelectorAll('td button'))
    button.onclick = () => {
      const cell = button.closest('tr').querySelector('.n')
      cell.textContent = Number(cell.textContent) + 2
    }
}
const ring = () => document.activeElement.matches(':focus-visible')
const order = () => [...document.querySelectorAll('tbody tr')].map((tr) => tr.cells[0].textContent).join()
const focused = () => {
  const el = document.activeElement
  return el.getAttribute('aria-label') ?? el.dataset.name ?? (el.id || el.localName)
}
const links = (current, badge = 0) =>
  Array.from(
    { length: 12 },
    (_, i) => `<a href="#s${i}"${i === current ? ' aria-current="page"' : ''}>Section <b>${badge}</b></a>`
  ).join('')
const nav = (inner) => `<pr-nav><nav class="pr-nav" data-layout="scroll" aria-label="Sections">${inner}</nav></pr-nav>`
const list = '<pr-catalog><ul class="pr-catalog"></ul></pr-catalog>'
const filterForm = `<form id="filters"><input id="q" type="search" aria-label="Search">
  <label><input id="wet" type="checkbox" value="Lake">Lake</label><button type="reset">Reset</button></form>`
const animals = () => {
  window.items = [
    { id: 1, name: 'Otter', home: 'Lake' },
    { id: 2, name: 'Fox', home: 'Woods' },
    { id: 3, name: 'Frog', home: 'Lake' },
  ]
  window.draw = (item) => {
    const li = document.createElement('li')
    li.innerHTML = '<button>Open</button> <button>Save</button>'
    li.children[0].dataset.name = 'Open ' + item.name
    li.children[1].dataset.name = 'Save ' + item.name
    li.dataset.item = item.name
    return li
  }
  window.shown = () => [...document.querySelectorAll('li')].map((li) => li.dataset.item).join()
}

const checks = {
  async 'P1 bug: a phone board that falls back to rows shows every button'() {
    const page = await open(board('--pr-reserve-ratio:1.66') + script('elements'), { width: 390 })
    await settle(page)
    const report = await page.evaluate(() => {
      const board = document.querySelector('#board')
      const box = board.getBoundingClientRect()
      return {
        fallback: board.dataset.fallback,
        overflow: getComputedStyle(board).overflowY,
        inside: [...board.querySelectorAll('a')].filter((a) => a.getBoundingClientRect().bottom <= box.bottom + 1).length,
        clear: document.querySelector('#below').getBoundingClientRect().top >= box.bottom,
      }
    })
    assert.deepEqual(report, { fallback: 'width', overflow: 'visible', inside: 4, clear: true })
    return page
  },
  async 'P1 bug: a board without a reserved height never clips shadows or focus rings'() {
    const page = await open(board('', stops))
    const overflow = () => page.evaluate(() => getComputedStyle(document.querySelector('#board')).overflow)
    assert.equal(await overflow(), 'visible', 'before the script')
    await page.setViewportSize({ width: 390, height: 600 })
    await page.addScriptTag({ url: '/dist/elements.js' })
    await settle(page)
    assert.equal(await overflow(), 'visible', 'in rows')
    return page
  },
  async 'P1 use: a wide reserved board holds its height until it is arranged'() {
    // The rows are taller than the reserved height, so an unheld board would jump here.
    const page = await open(board('--pr-reserve-ratio:1.65'))
    const top = () => page.evaluate(() => document.querySelector('#below').getBoundingClientRect().top)
    const before = await top()
    await page.addScriptTag({ url: '/dist/elements.js' })
    await settle(page)
    assert.equal(await page.evaluate(() => document.querySelector('#board').hasAttribute('data-arranged')), true)
    assert.ok(Math.abs((await top()) - before) <= 3, before + ' became ' + (await top()))
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#board')).overflow), 'visible')
    return page
  },
  async 'P1 use: a reserved board shows every button when scripts are off'() {
    const page = await open(board('--pr-reserve-ratio:1.66') + script('elements'), {
      width: 390, context: { javaScriptEnabled: false },
    })
    const box = await page.locator('#board').boundingBox()
    const last = await page.locator('#board a').last().boundingBox()
    const below = await page.locator('#below').boundingBox()
    assert.ok(last.y + last.height <= box.y + box.height + 1 && below.y >= box.y + box.height)
    return page
  },
  async 'P1 use: a board with a slow picture holds still when wide and shows its buttons on a phone'() {
    const slow = '<div class="pr-center"><img src="/slow.svg" width="300" height="180" alt="Map"></div>' + stops
    // Record every state in turn. WebKit holds back animation frames until the page loads.
    const record = `<script>window.seen = []
      ;(function look() {
        const board = document.querySelector('#board'), box = board.getBoundingClientRect()
        const inside = [...board.querySelectorAll('a')].every((a) => a.getBoundingClientRect().bottom <= box.bottom + 1)
        const state = board.dataset.fallback ?? (board.hasAttribute('data-arranged') ? 'arranged' : 'waiting')
        if (window.seen.at(-1)?.state !== state) seen.push({ state, height: Math.round(box.height), inside })
        setTimeout(look, 10)
      })()</script>`
    for (const [width, last] of [[700, 'arranged'], [390, 'width']]) {
      // The load event waits for the picture, so do not wait for it here.
      const page = await open(board('--pr-reserve-ratio:1.65', slow) + record + script('elements'), { width, waitUntil: 'commit' })
      await page.waitForFunction(() => window.seen?.at(-1).state === 'image', null, { polling: 20 })
      for (const send of held.splice(0)) send()
      await page.waitForFunction((last) => seen.at(-1).state === last, last, { polling: 20 })
      const seen = (await page.evaluate(() => seen)).filter(({ state }) => state !== 'waiting')
      assert.equal(seen[0].state, 'image')
      assert.ok(seen.every((step) => step.inside), JSON.stringify(seen))
      const heights = seen.map((step) => step.height)
      assert.ok(Math.max(...heights) - Math.min(...heights) <= 3, JSON.stringify(seen))
      await page.context().close()
    }
  },
  async 'P2 bug: saveAsync() and addAsync() on a link click are kept'() {
    const page = await open('<a id="go" href="/next">Pond</a>' + script('progress') + script('collection'))
    const path = new URL(page.url()).pathname
    for (let i = 1; i <= 4; i++) {
      await page.evaluate((i) => {
        window.slot = Playroom.saveSlot('visits', { visits: 0 })
        window.shelf = Playroom.collection([1, 2, 3, 4], { key: 'finds' })
        document.querySelector('#go').onclick = () => {
          slot.data.visits = i
          slot.saveAsync()
          shelf.addAsync(i)
        }
      }, i)
      await page.click('#go')
      await page.waitForURL('**/next')
      assert.deepEqual(
        await page.evaluate(() => [JSON.parse(localStorage.visits ?? '{}').visits, JSON.parse(localStorage.finds ?? '[]').length]),
        [i, i]
      )
      await page.goto(origin + path)
    }
    return page
  },
  async 'P2 use: leaving writes each requested save once and nothing that was not requested'() {
    const page = await open('<a id="go" href="/next">Pond</a>' + script('progress') + script('collection'))
    const path = new URL(page.url()).pathname
    const leave = async (work) => {
      await page.evaluate(work)
      await page.click('#go')
      await page.waitForURL('**/next')
      const saved = await page.evaluate(() => ({ ...localStorage }))
      await page.goto(origin + path)
      return saved
    }
    // A finished save leaves no listener behind. The later draft was never saved.
    let saved = await leave(async () => {
      const slot = Playroom.saveSlot('draft', { text: '' })
      slot.data.text = 'kept'
      window.first = await slot.saveAsync()
      slot.data.text = 'not saved'
    })
    assert.equal(JSON.parse(saved.draft).text, 'kept')
    // Two toggles still mean off, not on again.
    saved = await leave(() => {
      const shelf = Playroom.collection(['a', 'b'], { key: 'stars', initial: [] })
      document.querySelector('#go').onclick = () => { shelf.toggleAsync('a'); shelf.toggleAsync('b'); shelf.toggleAsync('a') }
    })
    assert.deepEqual(JSON.parse(saved.stars), ['b'])
    // Order is kept, so a reset after a save stays a reset.
    saved = await leave(() => {
      const slot = Playroom.saveSlot('draft', { text: '' })
      document.querySelector('#go').onclick = () => { slot.data.text = 'late'; slot.saveAsync(); slot.resetAsync() }
    })
    assert.equal(saved.draft, undefined)
    assert.deepEqual(page.errors, [])
    return page
  },
  async 'A normal link waits for slot and collection writes, including when another tab holds the lock'() {
    const page = await open('<a id="go" href="/next">Next</a>' + script('progress') + script('collection'))
    const holder = await page.context().newPage()
    await holder.goto(origin + '/next')
    await holder.evaluate(() => new Promise(ready => {
      navigator.locks.request('playroom:finds', () => new Promise(release => {
        window.unlock = () => {
          localStorage.setItem('finds', '["shell"]')
          release()
        }
        ready()
      }))
    }))
    await page.evaluate(() => {
      const album = Playroom.collection(['shell', 'star'], { key: 'finds' })
      const slot = Playroom.saveSlot('visit', { count: 0 })
      document.querySelector('a').onclick = () => {
        slot.data.count++
        slot.saveAsync()
        album.addAsync('star')
      }
      document.querySelector('a').click()
    })
    await page.waitForTimeout(100)
    const early = await holder.evaluate(() => {
      const value = localStorage.getItem('finds')
      unlock()
      return value
    })
    assert.equal(early, null, 'a departing writer bypassed the lock')
    await page.waitForURL('**/next')
    assert.deepEqual(await page.evaluate(() => [JSON.parse(localStorage.visit).count, JSON.parse(localStorage.finds)]),
      [1, ['shell', 'star']])
    return page
  },
  async 'Simultaneous departures merge both edits at the destination'() {
    const a = await open('<a href="/next">Go</a>' + script('progress'))
    const b = await a.context().newPage()
    await b.goto(a.url())
    const writers = [a, b]
    await Promise.all(writers.map((page, id) => page.evaluate(id => {
      window.slot = Playroom.saveSlot('claims', { ids: [] }, { sets: ['ids'] })
      slot.data.ids.push(id)
    }, id)))
    const time = Date.now() + 80
    await Promise.all(writers.map(async page => {
      await page.evaluate(time => {
        setTimeout(() => {
          slot.saveAsync()
          document.querySelector('a').click()
        }, Math.max(0, time - Date.now()))
      }, time)
      await page.waitForURL('**/next')
    }))
    for (const page of writers)
      await page.waitForFunction(() => JSON.parse(localStorage.claims || '{}').ids?.length === 2)
    assert.deepEqual(await a.evaluate(() => JSON.parse(localStorage.claims).ids.sort()), [0, 1])
    return a
  },
  async 'A deferred link leaves other kinds of link alone'() {
    const page = await open('<a href="/next">Go</a>' + script('progress'))
    const ignored = await page.evaluate(async () => {
      const a = document.querySelector('a')
      const saving = Playroom.saveSlot('notes', { text: '' }).saveAsync()
      const results = []
      const inspect = event => {
        results.push(event.defaultPrevented)
        event.preventDefault()
      }
      window.addEventListener('click', inspect)
      for (const [attr, value, detail] of [
        ['href', '#here'], ['href', 'https://example.org'], ['target', '_blank'],
        ['download', 'file'], ['href', '/next', { ctrlKey: true }], ['href', '/next', { button: 1 }],
      ]) {
        a.setAttribute(attr, value)
        a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...detail }))
        a.removeAttribute(attr)
        a.href = '/next'
      }
      window.removeEventListener('click', inspect)
      await saving
      return results
    })
    assert.deepEqual(ignored, Array(6).fill(false))
    return page
  },
  async 'A link always opens, even when its save fails or never gets a turn'() {
    const full = () => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') } }
    const cases = {
      'full storage, save slot': [full, 'slot'],
      'full storage, collection': [full, 'collection'],
      'damaged save': [() => { localStorage.k = '{damaged' }, 'slot'],
      'same field changed elsewhere': [() => { localStorage.k = '{"n":9}' }, 'slot'],
      'lock never released': [null, 'slot'],
    }
    const pages = await Promise.all(Object.entries(cases).map(async ([name, [spoil, kind]]) => {
      const page = await open('<a href="/next">Go</a>' + script('progress') + script('collection'))
      if (!spoil) {
        const holder = await page.context().newPage()
        await holder.goto(origin + '/next')
        await holder.evaluate(() => new Promise(ready => {
          navigator.locks.request('playroom:k', () => { ready(); return new Promise(() => {}) })
        }))
      }
      await page.evaluate(kind => {
        const slot = kind === 'slot' && Playroom.saveSlot('k', { n: 0 }, { notice: {} })
        const album = !slot && Playroom.collection(['a'], { key: 'k' })
        document.querySelector('a').onclick = () => {
          if (!slot) return album.addAsync('a')
          slot.data.n++
          slot.saveAsync()
        }
      }, kind)
      if (spoil) await page.evaluate(spoil)
      await page.evaluate(() => document.querySelector('a').click())
      await page.waitForURL('**/next', { timeout: 8000 }).catch(() => assert.fail(name + ': the link never opened'))
      // Leaving is the last chance to write when another tab holds the lock.
      if (!spoil) assert.equal(await page.evaluate(() => localStorage.k), '{"n":1}')
      return page
    }))
    await Promise.all(pages.slice(1).map((page) => page.context().close()))
    return pages[0]
  },

  async 'An app can cancel navigation and a later interaction supersedes a deferred link'() {
    const page = await open('<a href="/next">Go</a><button>Stay</button>' + script('progress'))
    const before = page.url()
    await page.evaluate(async () => {
      const a = document.querySelector('a')
      const slot = Playroom.saveSlot('progress', { visits: 0 })
      a.addEventListener('click', event => event.preventDefault(), { once: true })
      for (let i = 1; i <= 2; i++) {
        slot.data.visits = i
        const write = slot.saveAsync()
        a.click()
        if (i === 2) document.querySelector('button').click()
        await write
      }
    })
    await settle(page)
    assert.equal(page.url(), before)
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.progress).visits), 2)
    return page
  },
  async 'Docs: the recipe for following another tab loses nothing'() {
    // Run the published text itself, so the guide cannot drift from what works.
    const guide = readFileSync(new URL('../docs/data-helpers.md', import.meta.url), 'utf8')
    const [, recipe] = guide.match(/### Follow another tab[\s\S]*?```js\n([\s\S]*?)```/)
    const a = await open(`<a id="go" href="/next">Leave</a>${script('progress')}<script>
      const { saveSlot } = Playroom
      let painted = ''
      const paint = () => { painted = slot.data.claimed.slice().sort().join() }
      ${recipe}</script>`)
    const b = await a.context().newPage()
    await b.goto(a.url())
    const add = (page, name) =>
      page.evaluate(async (name) => {
        const results = []
        for (let i = 0; i < 12; i++) results.push(await claim(name + i))
        return results.every(Boolean)
      }, name)
    assert.deepEqual(await Promise.all([add(a, 'a'), add(b, 'b')]), [true, true])
    const all = ['a', 'b'].flatMap((name) => Array.from({ length: 12 }, (_, i) => name + i)).sort().join()
    // Both tabs end up showing every claim, without a reload.
    for (const page of [a, b])
      await page.waitForFunction((all) => painted === all, all, { polling: 20 })
    // A claim made on the way out is kept too.
    await b.evaluate(() => (document.querySelector('#go').onclick = () => claim('last')))
    await b.click('#go')
    await a.waitForFunction(() => painted.includes('last'), null, { polling: 20 })
    return a
  },
  async 'P3 bug: keyboard focus stays on a button when its sorted row moves'() {
    const page = await open(table + script('elements'))
    await page.evaluate(voting)
    await page.click('#votes')
    await page.focus('[aria-label="Note for Crane"]')
    // Safari reaches buttons with Option + Tab.
    await page.keyboard.press(engine === webkit ? 'Alt+Shift+Tab' : 'Shift+Tab')
    const before = await page.evaluate(ring)
    for (let i = 0; i < 2; i++) {
      await page.keyboard.press('Enter')
      await settle(page)
      assert.equal(await page.evaluate(focused), 'Vote for Crane')
      assert.equal(await page.evaluate(ring), before, 'the focus ring')
    }
    assert.equal(await page.evaluate(order), 'Robin,Finch,Crane,Heron')
    return page
  },
  async 'P3 use: sorting still orders every row, whichever row has focus'() {
    const page = await open('<div style="height:900px"></div>' + table + '<div style="height:900px"></div>' + script('elements'))
    await page.evaluate(voting)
    for (const name of ['Finch', 'Crane', 'Robin', 'Heron']) {
      await page.focus(`[aria-label="Note for ${name}"]`)
      await page.evaluate((name) => document.querySelector(`[aria-label="Note for ${name}"]`).setSelectionRange(2, 4), name)
      for (const [column, direction, want] of [
        [1, 'ascending', 'Crane,Robin,Finch,Heron'],
        [1, 'descending', 'Heron,Finch,Robin,Crane'],
        [0, 'ascending', 'Crane,Finch,Heron,Robin'],
      ]) {
        const sorted = await page.evaluate(([c, d]) => document.querySelector('pr-data').controller.sort(c, d), [column, direction])
        assert.equal(sorted, true)
        assert.equal(await page.evaluate(order), want)
        assert.equal(await page.evaluate(focused), 'Note for ' + name)
      }
      assert.deepEqual(await page.evaluate(() => [document.activeElement.selectionStart, document.activeElement.selectionEnd]), [2, 4])
    }
    // A mouse click moves the row without scrolling the page or drawing a focus ring.
    await page.evaluate(() => document.querySelector('pr-data').controller.sort(1, 'ascending'))
    // Fill the view with rows. Browsers may scroll to follow a row that moves.
    await page.setViewportSize({ width: 700, height: 160 })
    const y = await page.evaluate(() => {
      document.querySelector('tbody tr').scrollIntoView({ block: 'start' })
      return new Promise((done) => setTimeout(() => done(scrollY), 100))
    })
    assert.ok(y > 0)
    await page.click('[aria-label="Vote for Crane"]')
    await settle(page)
    assert.equal(await page.evaluate(order), 'Robin,Crane,Finch,Heron')
    assert.equal(await page.evaluate(() => scrollY), y, 'the page stays still')
    assert.equal(await page.evaluate(ring), false, 'no ring after a click')
    // Focus on the header, or outside the table, is left alone.
    await page.focus('#votes')
    await page.keyboard.press('Enter')
    assert.equal(await page.evaluate(focused), 'votes')
    assert.equal(await page.evaluate(order), 'Heron,Crane,Finch,Robin')
    return page
  },
  async 'P4 bug: a menu someone has scrolled stays put when a badge or the whole list redraws'() {
    const page = await open(nav(links(0)) + script('elements'), { width: 390 })
    await settle(page)
    const left = () => page.evaluate(() => Math.round(document.querySelector('nav').scrollLeft))
    await page.evaluate(() => (document.querySelector('nav').scrollLeft = 400))
    const start = await left()
    assert.ok(start > 300)
    await page.evaluate(() => (document.querySelectorAll('nav b')[8].textContent = '9'))
    await settle(page)
    assert.equal(await left(), start, 'a badge changed')
    await page.evaluate((html) => (document.querySelector('nav').innerHTML = html), links(0, 5))
    await page.evaluate((x) => (document.querySelector('nav').scrollLeft = x), start)
    await settle(page)
    assert.equal(await left(), start, 'the same page was drawn again')
    return page
  },
  async 'P4 use: the current page still comes into view when it changes or arrives late'() {
    const page = await open(nav('') + script('elements'), { width: 390 })
    const visible = () =>
      page.evaluate(() => {
        const nav = document.querySelector('nav').getBoundingClientRect()
        const link = document.querySelector('[aria-current]').getBoundingClientRect()
        return link.left >= nav.left - 1 && link.right <= nav.right + 1
      })
    const go = (n) =>
      page.evaluate((n) => {
        document.querySelector('[aria-current]')?.removeAttribute('aria-current')
        document.querySelectorAll('nav a')[n].setAttribute('aria-current', 'page')
      }, n)
    await page.evaluate((html) => (document.querySelector('nav').innerHTML = html), links(11))
    await settle(page)
    assert.equal(await visible(), true, 'links added after setup')
    for (const n of [0, 10, 5, 0, 11]) {
      await go(n)
      await settle(page)
      assert.equal(await visible(), true, 'page ' + n)
    }
    // Going back to a page counts as a change, even after scrolling away from it.
    await go(0)
    await settle(page)
    await go(11)
    await settle(page)
    assert.equal(await visible(), true)
    await page.evaluate(() => {
      const el = document.querySelector('pr-nav')
      el.remove()
      document.body.prepend(el)
    })
    await settle(page)
    assert.equal(await visible(), true, 'after moving the menu')
    return page
  },
  async 'P5 bug: options set by a later module script bring no warning'() {
    const page = await open(
      `${list}<pr-sequence><button>Next</button><output></output></pr-sequence>`,
      {
        head: `${full}<script defer src="/dist/elements.js"></script><script type="module">
        window.failures = []
        document.addEventListener('pr-error', (e) => failures.push(e.detail.error.message))
        document.querySelector('pr-catalog').options = { items: [{ name: 'Owl' }],
          render: (item) => Object.assign(document.createElement('li'), { textContent: item.name }) }
        const part = document.querySelector('pr-sequence')
        part.options = { items: ['Gate', 'Pond'], caption: part.querySelector('output') }</script>`,
      }
    )
    await settle(page)
    assert.deepEqual(page.log.map((m) => m.text()), [])
    assert.deepEqual(await page.evaluate(() => failures), [])
    assert.equal(await page.textContent('li'), 'Owl')
    assert.equal(await page.textContent('output'), 'Gate')
    return page
  },
  async 'P5 use: forgotten options are still reported once, and can be supplied later'() {
    const page = await open(list + script('elements'), {
      init: () => {
        window.failures = []
        window.starts = 0
        document.addEventListener('pr-error', (e) => failures.push(e.detail.error.message))
        document.addEventListener('pr-ready', (e) => e.target.localName === 'pr-catalog' && starts++)
      },
    })
    await settle(page)
    assert.equal(page.log.length, 1)
    assert.match(page.log[0].text(), /pr-catalog Set options\.items/)
    assert.equal((await page.evaluate(() => failures)).length, 1)
    // After load there is nothing left to wait for.
    await page.evaluate(() => document.body.append(document.createElement('pr-storyboard')))
    await settle(page)
    assert.equal(page.log.length, 2)
    assert.match(page.log[1].text(), /pr-storyboard Provide options\.frames/)
    await page.evaluate(() => {
      document.querySelector('pr-catalog').options = { items: [{ name: 'Owl' }], render: (item) => item.name }
    })
    await settle(page)
    assert.equal(await page.textContent('pr-catalog'), 'Owl')
    assert.equal(await page.evaluate(() => starts), 1)
    // Empty options are a mistake, not a page that is still loading.
    const early = await open(`${list}<script>document.querySelector('pr-catalog').options = {}</script>`, {
      head: full + '<script defer src="/dist/elements.js"></script>',
    })
    await settle(early)
    assert.equal(early.log.length, 1)
    await early.context().close()
    return page
  },
  async 'P6 bug: a mistake in your own render function is named in the console'() {
    const page = await open(list + script('elements'))
    await page.evaluate(() => {
      document.querySelector('pr-catalog').options = {
        items: [{ name: 'Owl' }],
        render: function drawBird(item) { return item.photo.alt },
      }
    })
    await settle(page)
    const last = page.log.at(-1)
    const details = await Promise.all(
      last.args().map((arg) => arg.evaluate((v) => (v instanceof Error ? v.message + ' ' + v.stack : String(v))))
    )
    assert.match(details[0], /^pr-catalog /)
    assert.match(details.slice(1).join(), /undefined/)
    assert.match(details.slice(1).join(), /drawBird/)
    return page
  },
  async 'P6 use: pr-error keeps its message and cause, and working parts stay quiet'() {
    const page = await open(`${list}${nav(links(0))}${table}<pr-tabs><button role="tab">A</button></pr-tabs>${script('elements')}`, {
      init: () => {
        window.failures = []
        document.addEventListener('pr-error', (e) => failures.push([e.detail.error.message, e.detail.error.cause.message]))
      },
    })
    await page.evaluate(() => {
      document.querySelector('pr-catalog').options = { items: [], render: String }
    })
    await settle(page)
    page.log.length = 0
    await page.evaluate(() => {
      window.failures.length = 0
      document.querySelector('pr-catalog').options = { items: [1], render: () => { throw new Error('No owl today') } }
    })
    await settle(page)
    assert.deepEqual(await page.evaluate(() => failures), [['pr-catalog No owl today', 'No owl today']])
    assert.equal(page.log.length, 1)
    return page
  },
  async 'P7 bug: a catalog settles when its functions, or its items, are written inline'() {
    const page = await open(list + script('elements'))
    await page.evaluate(animals)
    for (const inline of ['render', 'only', 'items', 'predicates']) {
      const renders = await page.evaluate(async (inline) => {
        const el = document.querySelector('pr-catalog')
        el.remove()
        el.options = undefined
        document.body.append(el)
        let state, count = 0
        // Like a React state setter: the same value means no new render.
        const set = (value) => {
          if (!Object.is(value, state)) { state = value; queueMicrotask(view) }
        }
        function view() {
          if (++count > 60) return
          el.options = {
            items: inline === 'items' ? items.filter((item) => item.id < 3) : items,
            render: inline === 'render' ? (item) => draw(item) : draw,
            ...(inline === 'only' && { only: () => false }),
            ...(inline === 'predicates' && { predicates: { home: (item, value) => item.home === value } }),
            change: (found) => set(found),
          }
        }
        view()
        await new Promise((done) => setTimeout(done, 150))
        return count
      }, inline)
      assert.ok(renders <= 3, inline + ' took ' + renders + ' renders')
    }
    return page
  },
  async 'P7 use: a new render function redraws, keeps the controller and reports new results'() {
    const page = await open(filterForm + list + script('elements'))
    await page.evaluate(animals)
    const report = await page.evaluate(async () => {
      const el = document.querySelector('pr-catalog'), q = document.querySelector('#q')
      const frame = () => new Promise((done) => setTimeout(done, 20))
      const label = (text) => (item) => Object.assign(document.createElement('li'), { textContent: text + item.name })
      const text = () => [...el.querySelectorAll('li')].map((li) => li.textContent).join()
      const calls = [], out = {}
      const change = (found) => calls.push(found.length)
      el.options = { items, search: q, render: label('a '), change }
      await frame()
      const controller = el.controller
      q.value = 'o'
      q.dispatchEvent(new Event('input'))
      calls.length = 0
      el.options = { items, search: q, render: label('b '), change }
      await frame()
      out.swapped = [text(), el.controller === controller, calls.length]
      // The list picks up an item pushed into the same array, and says so.
      items.push({ id: 4, name: 'Owl' })
      el.options = { items, search: q, render: label('c '), change }
      await frame()
      out.pushed = [text(), calls.join()]
      // The first value stays the default, however often the function is swapped.
      controller.reset()
      out.reset = [q.value, text()]
      // A new array still sets up again.
      el.options = { items: items.slice(0, 1), search: q, render: label('d '), change }
      await frame()
      out.replaced = [text(), el.controller !== controller]
      // A broken function is reported, and a fixed one recovers.
      const errors = []
      el.addEventListener('pr-error', (e) => errors.push(e.detail.error.cause.message))
      el.options = { ...el.options, render: () => { throw new Error('Broken') } }
      await frame()
      el.options = { ...el.options, render: label('e ') }
      await frame()
      out.recovered = [errors.join(), text(), !!el.controller]
      return out
    })
    assert.deepEqual(report, {
      swapped: ['b Otter,b Fox,b Frog', true, 0],
      pushed: ['c Otter,c Fox,c Frog,c Owl', '4'],
      reset: ['', 'c Otter,c Fox,c Frog,c Owl'],
      replaced: ['d Otter', true],
      recovered: ['Broken', 'e Otter', true],
    })
    assert.deepEqual(page.errors, [])
    return page
  },
  async 'Catalog callbacks keep replacement data, ordering and filtered-out items'() {
    const page = await open(list + script('elements'))
    const result = await page.evaluate(async () => {
      const el = document.querySelector('pr-catalog')
      const render = suffix => item => Object.assign(document.createElement('li'), { textContent: item.name + suffix })
      const changes = []
      el.options = {
        items: [{ name: 'Old' }], render: render(''), only: () => false,
        change: rows => changes.push(rows.map(row => row.name).join()),
      }
      await Promise.resolve()
      const c = el.controller
      c.replace([{ name: 'Fox' }, { name: 'Bee' }, { name: 'Owl' }], { query: 'o', order: '-name' })
      const out = []
      for (const option of [{ render: render('!') }, { only: () => false }]) {
        el.options = { ...el.options, ...option }
        await Promise.resolve()
        out.push(el.textContent, el.controller === c)
      }
      c.reset()
      return { out, changes }
    })
    assert.deepEqual(result, {
      out: ['Owl!Fox!', true, 'Owl!Fox!', true], changes: ['Old', 'Owl,Fox', 'Fox,Bee,Owl'],
    })
    return page
  },
  async 'Failed catalog setup releases search and form listeners before retry and on removal'() {
    const page = await open(filterForm + list + script('elements'))
    const result = await page.evaluate(async () => {
      const el = document.querySelector('pr-catalog'), search = document.querySelector('#q')
      const settle = () => new Promise(resolve => setTimeout(resolve, 20))
      let changes = 0, errors = 0
      el.addEventListener('pr-error', () => errors++)
      const working = { items: [{}], render: () => document.createElement('li'), search, change: () => changes++ }
      el.options = working
      await settle()
      el.options = { ...working, render: () => { throw Error('bad tile') } }
      await settle()
      el.options = working
      await settle()
      const trigger = async () => {
        changes = 0
        search.dispatchEvent(new Event('input'))
        search.form.reset()
        await settle()
        return changes
      }
      const repaired = await trigger()
      el.remove()
      const detached = await trigger()
      return { errors, repaired, detached }
    })
    assert.deepEqual(result, { errors: 1, repaired: 2, detached: 0 })
    assert.deepEqual(page.errors, [])
    return page
  },
  async 'Catalog tracks the action when buttons reorder and skips missing or ambiguous matches'() {
    const page = await open('<ul></ul>' + script('collection'))
    const result = await page.evaluate(() => {
      const list = document.querySelector('ul'), out = []
      for (const attr of ['id', 'name', 'aria-label', 'data-action', 'text']) {
        const row = actions => [{ id: 1, actions }]
        const catalog = Playroom.catalog(row(['Open', 'Delete']), { list, render: ({ actions }) => {
          const li = document.createElement('li')
          for (const action of actions) {
            const button = document.createElement('button')
            if (attr !== 'text') button.setAttribute(attr, action)
            button.textContent = attr === 'text' ? action : 'Go'
            li.append(button)
          }
          return li
        } })
        catalog.update()
        list.querySelector('button').focus()
        catalog.replace(row(['Delete', 'Open']))
        out.push(document.activeElement === list.querySelector('button:last-child'))
        catalog.replace(row(['Delete', 'Remove']))
        out.push(document.activeElement === document.body)
        list.querySelector('button').focus()
        catalog.replace(row(['Delete', 'Delete']))
        out.push(document.activeElement === document.body)
        catalog.destroy()
      }
      return out
    })
    assert.deepEqual(result, Array(15).fill(true))
    return page
  },

  async 'Catalog replacement cannot turn the next Enter press into a deletion'() {
    const page = await open('<form><ul></ul></form>' + script('collection'))
    await page.evaluate(() => {
      const form = document.querySelector('form')
      window.submissions = 0
      form.addEventListener('submit', event => {
        event.preventDefault()
        window.submissions++
      })
      const catalog = Playroom.catalog([{ id: 1 }], {
        list: form.querySelector('ul'),
        render(item) {
          const li = document.createElement('li')
          li.innerHTML = item.remove
            ? '<input type="submit" data-action="delete" value="Delete">'
            : '<label><input type="checkbox"> Saved</label>'
          return li
        },
      })
      catalog.update()
      form.querySelector('input').focus()
      catalog.replace([{ id: 1, remove: true }])
    })
    const focused = await page.evaluate(() => document.activeElement === document.querySelector('[data-action="delete"]'))
    await page.keyboard.press('Enter')
    assert.deepEqual([focused, await page.evaluate(() => window.submissions)], [false, 0])
    return page
  },

  async 'Catalog keeps focus on a lone control whose label changes, but never on a different action'() {
    const page = await open('<ul></ul>' + script('collection'))
    const result = await page.evaluate(() => {
      const list = document.querySelector('ul')
      const kept = (before, after) => {
        let html = before
        const catalog = Playroom.catalog([{ id: 1 }], { list, render: () => {
          const li = document.createElement('li')
          li.innerHTML = html
          return li
        } })
        catalog.update()
        list.querySelector('button,input').focus()
        html = after
        catalog.update()
        catalog.destroy()
        return list.contains(document.activeElement)
      }
      const box = '<label><input type="checkbox"> Found</label>'
      return {
        text: kept('<button>Add</button>', '<button>Added</button>'),
        label: kept('<button aria-label="Save owl">*</button>', '<button aria-label="Remove owl">*</button>'),
        checkbox: kept(box, box),
        beside: kept(box + '<button>Open</button>', box + '<button>Close</button>'),
        // Open is gone and only Delete is left.
        removed: kept('<button>Open</button><button>Delete</button>', '<button>Delete</button>'),
        // A stable name says this is another action.
        named: kept('<button data-action="open">Go</button>', '<button data-action="delete">Go</button>'),
        twins: kept(box + box, box + box),
        // An input or button can change type even when its ID stays the same.
        type: kept('<input id="x" type="checkbox">', '<input id="x" type="submit">'),
        submit: kept('<button type="button">Go</button>', '<button type="submit">Go</button>'),
        introduced: kept('<button>Open</button>', '<button data-action="delete">Open</button>'),
        reused: kept('<button id="x" data-action="open">Go</button>', '<button id="x" data-action="delete">Go</button>'),
        replaced: kept('<button>Open</button>', '<button>Delete</button>'),
        relabeled: kept('<button data-action="star">Save</button>', '<button data-action="star">Undo</button>'),
      }
    })
    assert.deepEqual(result, {
      text: true, label: true, checkbox: true, beside: true, removed: false, named: false, twins: false,
      type: false, submit: false, introduced: false, reused: false, replaced: false, relabeled: true,
    })
    return page
  },

  async 'P8 bug: hidden works on every tag and class with native.css'() {
    const catalog = JSON.parse(readFileSync(join(root, 'catalog.json'), 'utf8'))
    const extras = readdirSync(join(root, 'dist'))
      .filter((name) => name.endsWith('.css') && !['playroom.css', 'native.css'].includes(name))
      .map((name) => name.slice(0, -4))
    const tags = Object.keys(catalog.elements), classes = Object.keys(catalog.classes)
    const page = await open(
      `<main>${tags.map((tag) => `<${tag} hidden manual>x</${tag}>`).join('')}${classes.map((name) => `<div class="${name}" hidden>x</div>`).join('')}</main>
       <nav class="pr-nav"><a hidden href="#a">A</a></nav><section data-playroom="midnight" class="pr-card" hidden>x</section>`,
      { head: sheets('native', ...extras) }
    )
    const showing = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('[hidden]')].filter((el) => getComputedStyle(el).display !== 'none').map((el) => el.className || el.localName)
      )
    assert.deepEqual(await showing(), [], 'before the script')
    await page.addScriptTag({ url: '/dist/elements.js' })
    await settle(page)
    assert.deepEqual(await showing(), [], 'after the script')
    return page
  },
  async 'P8 use: parts come back with their own layout and your own CSS still wins'() {
    const page = await open(
      `<pr-notice id="notice" hidden>Saved</pr-notice><pr-button id="button" hidden><button>Go</button></pr-button>
       <div id="stack" class="pr-stack" hidden>x</div><div id="mine" class="drawer" hidden>x</div>
       <div id="find" class="pr-card" hidden="until-found">Deep sea</div>${script('elements')}`,
      { head: sheets('native', 'elements') + '<style>.drawer[hidden]{display:block;opacity:0}</style>' }
    )
    await settle(page)
    const display = () =>
      page.evaluate(() =>
        Object.fromEntries(['notice', 'button', 'stack', 'mine'].map((id) => [id, getComputedStyle(document.getElementById(id)).display]))
      )
    assert.deepEqual(await display(), { notice: 'none', button: 'none', stack: 'none', mine: 'block' })
    assert.notEqual(await page.evaluate(() => getComputedStyle(document.querySelector('#find')).display), 'none')
    await page.evaluate(() => document.querySelectorAll('[hidden]').forEach((el) => (el.hidden = false)))
    const shown = await display()
    assert.equal(shown.button, 'contents')
    assert.equal(shown.stack, 'flex')
    assert.notEqual(shown.notice, 'none')
    assert.equal(await page.locator('#button button').isVisible(), true)
    return page
  },
  async 'P9 bug: a Reset button refreshes the results'() {
    const page = await open(filterForm + list + script('elements'))
    await page.evaluate(animals)
    await page.evaluate(() => {
      window.calls = 0
      document.querySelector('pr-catalog').options = {
        items, search: document.querySelector('#q'), filters: { home: document.querySelector('#wet') }, render: draw, change: () => calls++,
      }
    })
    await page.fill('#q', 'o')
    await page.check('#wet')
    assert.equal(await page.evaluate(() => shown()), 'Otter,Frog')
    await page.evaluate(() => (calls = 0))
    await page.click('[type=reset]')
    await page.waitForFunction(() => shown() === 'Otter,Fox,Frog')
    await page.waitForTimeout(50)
    assert.equal(await page.evaluate(() => calls), 1)
    // form.reset() from a script takes the same path.
    await page.fill('#q', 'fox')
    await page.evaluate(() => document.querySelector('#filters').reset())
    await page.waitForFunction(() => shown() === 'Otter,Fox,Frog')
    return page
  },
  async 'P9 use: a reset you handle yourself, or one after cleanup, is left alone'() {
    const page = await open(filterForm + '<ul id="list"></ul>' + script('collection'))
    await page.evaluate(animals)
    const report = await page.evaluate(async () => {
      const q = document.querySelector('#q'), form = document.querySelector('#filters')
      const wait = () => new Promise((done) => setTimeout(done, 30))
      let calls = 0
      const catalog = Playroom.catalog(items, { search: q, list: document.querySelector('#list'), render: draw, change: () => calls++ })
      const type = (text) => { q.value = text; q.dispatchEvent(new Event('input')) }
      type('fox')
      calls = 0
      form.onreset = (event) => { event.preventDefault(); catalog.reset() }
      form.reset()
      await wait()
      const handled = [shown(), q.value, calls]
      form.onreset = null
      type('fox')
      calls = 0
      form.reset()
      catalog.destroy()
      await wait()
      return { handled, destroyed: [shown(), calls] }
    })
    assert.deepEqual(report, { handled: ['Otter,Fox,Frog', '', 1], destroyed: ['Fox', 0] })
    return page
  },
  async 'P9 bug: update() keeps keyboard focus on the same control of the same item'() {
    const page = await open('<template id="t"><li><button data-field="name"></button></li></template><ul id="list"></ul>' + script('collection'))
    await page.evaluate(animals)
    const report = await page.evaluate(() => {
      const list = document.querySelector('#list'), out = {}
      const name = () => document.activeElement.dataset.name ?? document.activeElement.textContent.trim().slice(0, 20)
      const catalog = Playroom.catalog(items, { list, render: draw })
      catalog.update()
      list.querySelector('[data-name="Save Fox"]').focus()
      catalog.update()
      out.same = name()
      catalog.update({ order: '-name' })
      out.moved = [name(), shown()]
      catalog.replace(items.map((item) => ({ ...item })).reverse())
      out.copies = name()
      // A render function may return a fragment.
      const parts = Playroom.catalog(items, { list, render: (item) => { const f = new DocumentFragment(); f.append(draw(item)); return f } })
      parts.update()
      list.querySelector('[data-name="Open Frog"]').focus()
      parts.update({ order: 'name' })
      out.fragment = name()
      const cloned = Playroom.catalog(items, { list, template: document.querySelector('#t') })
      cloned.update()
      list.querySelectorAll('button')[1].focus()
      cloned.update()
      out.template = name()
      return out
    })
    assert.deepEqual(report, {
      same: 'Save Fox', moved: ['Save Fox', 'Otter,Frog,Fox'], copies: 'Save Fox', fragment: 'Open Frog', template: 'Fox',
    })
    return page
  },
  async 'P9 use: update() never moves focus to another item or steals it from elsewhere'() {
    const page = await open(filterForm + '<div style="height:900px"></div><ul id="list"></ul><div style="height:900px"></div>' + script('collection'))
    await page.evaluate(animals)
    // Typing keeps focus and the caret in the search box.
    await page.evaluate(() => {
      window.catalog = Playroom.catalog(items, { search: document.querySelector('#q'), list: document.querySelector('#list'), render: draw })
      catalog.update()
    })
    await page.click('#q')
    await page.keyboard.type('fo')
    assert.equal(await page.evaluate(focused), 'Search')
    assert.equal(await page.evaluate(() => scrollY), 0)
    await page.keyboard.type('x')
    assert.equal(await page.evaluate(() => [document.querySelector('#q').value, shown()].join()), 'fox,Fox')
    const report = await page.evaluate(() => {
      const list = document.querySelector('#list'), out = {}
      const get = (name) => list.querySelector(`[data-name="${name}"]`)
      document.querySelector('#q').value = ''
      catalog.update()
      get('Save Fox').focus()
      const y = scrollY
      catalog.update()
      out.scrolled = scrollY - y
      catalog.update({ query: 'otter' })
      out.gone = document.activeElement.localName
      // The same tile with fewer controls must not hand focus to a different one.
      let claimed = false
      const claim = Playroom.catalog(items, { list, render: (item) => {
        const li = draw(item)
        if (claimed) li.children[0].remove()
        return li
      } })
      claim.update()
      get('Open Fox').focus()
      claimed = true
      claim.update()
      out.fewer = document.activeElement.localName
      // Redrawing from a focus handler must not loop.
      let runs = 0
      const busy = Playroom.catalog(items, { list, render: draw })
      busy.update()
      list.addEventListener('focusin', () => { if (++runs < 50) busy.update() })
      get('Open Frog').focus()
      out.bounded = runs < 10
      return out
    })
    assert.deepEqual(report, { scrolled: 0, gone: 'body', fewer: 'body', bounded: true })
    return page
  },
  // Fixes in 0.16.4.
  async '0.16.4 bug: a second save right after the first does not wait for another tab'() {
    const page = await open(script('progress') + script('collection'))
    const report = await page.evaluate(async () => {
      const wait = (ms) => new Promise((done) => setTimeout(done, ms))
      const slow = []
      for (let gap = 0; gap <= 60; gap += 4) {
        const slot = Playroom.saveSlot('gap' + gap, { n: 0 })
        const album = Playroom.collection(['a', 'b'], { key: 'album' + gap })
        slot.data.n = 1
        slot.saveAsync()
        album.addAsync('a')
        await wait(gap)
        slot.data.n = 2
        const start = performance.now()
        await Promise.all([slot.saveAsync(), album.addAsync('b')])
        const ms = Math.round(performance.now() - start)
        if (ms > 500) slow.push([gap, ms])
        if (localStorage['gap' + gap] !== '{"n":2}' || localStorage['album' + gap] !== '["a","b"]') slow.push([gap, 'lost'])
      }
      // A burst stays in order and every save finishes.
      const slot = Playroom.saveSlot('burst', { n: 0 })
      const start = performance.now(), saves = []
      for (let i = 1; i <= 10; i++) { slot.data.n = i; saves.push(slot.saveAsync()) }
      const results = await Promise.all(saves)
      return { slow, all: results.every(Boolean), burst: localStorage.burst, quick: performance.now() - start < 900 }
    })
    assert.deepEqual(report, { slow: [], all: true, burst: '{"n":10}', quick: true })
    return page
  },
  async '0.16.4 use: quick saves from two tabs still merge, and queued saves survive leaving'() {
    const a = await open('<a href="/next">Go</a>' + script('progress'))
    const b = await a.context().newPage()
    await b.goto(a.url())
    await Promise.all([a, b].map((page, tab) => page.evaluate(async (tab) => {
      window.slot = Playroom.saveSlot('claims', { ids: [] }, { sets: ['ids'] })
      const saves = []
      for (let i = 0; i < 12; i++) {
        slot.data.ids.push(tab * 100 + i)
        saves.push(slot.saveAsync())
        await new Promise((done) => setTimeout(done, (i * 7 + tab * 5) % 45))
      }
      await Promise.all(saves)
    }, tab)))
    const ids = await a.evaluate(() => JSON.parse(localStorage.claims).ids.length)
    assert.equal(ids, 24)
    await a.evaluate(() => {
      slot.refresh()
      for (const id of [900, 901, 902]) { slot.data.ids.push(id); slot.saveAsync() }
      location.assign('/next')
    })
    await a.waitForURL('**/next')
    assert.equal(await a.evaluate(() => JSON.parse(localStorage.claims).ids.length), 27)
    return a
  },
  async '0.16.4 bug: a favorite keeps its state when it moves or gets new options'() {
    const star = (name) => `<tr><td>${name}</td><td><pr-favorite><button aria-label="Star ${name}">*</button></pr-favorite></td></tr>`
    const page = await open(`<pr-data><table><thead><tr><th data-sort>Name</th><th>Star</th></tr></thead><tbody>${star('Beta')}${star('Alpha')}</tbody></table></pr-data>` + script('elements'))
    const report = await page.evaluate(async () => {
      const wait = () => new Promise((done) => setTimeout(done, 30))
      await wait()
      const beta = document.querySelector('[aria-label="Star Beta"]'), host = beta.parentElement
      const state = () => beta.getAttribute('aria-pressed')
      const calls = [], out = []
      host.addEventListener('pr-change', (event) => calls.push(event.detail.value))
      beta.click()
      out.push(state())
      document.querySelector('th button').click()
      await wait()
      out.push(document.querySelector('td').textContent, state())
      host.options = { change() {}, extra: 1 }
      await wait()
      out.push(state())
      beta.click()
      out.push(state(), calls.join())
      // A button nobody pressed goes back to its original markup.
      const alpha = document.querySelector('[aria-label="Star Alpha"]')
      alpha.closest('pr-favorite').remove()
      // Teardown follows by a microtask, so that a move is not a removal.
      await null
      out.push(alpha.hasAttribute('aria-pressed'))
      return out
    })
    assert.deepEqual(report, ['true', 'Alpha', 'true', 'true', 'false', 'true,false', false])
    return page
  },
  async '0.16.4 bug: catalogs sort decimal and negative numbers by value'() {
    const page = await open(script('collection'))
    const report = await page.evaluate(() => {
      const sort = (values, order) =>
        Playroom.catalog(values.map((v, id) => ({ id, name: 'x', v }))).update({ order }).map((row) => row.v)
      return [
        sort([1.5, -2, 1.25, -5, 10, 0], 'v'), sort([1.5, -2, 1.25, -5, 10, 0], '-v'),
        sort(['Item 10', 'Item 2'], 'v'), sort(['1.10', '1.9'], 'v'),
      ]
    })
    assert.deepEqual(report, [
      [-5, -2, 0, 1.25, 1.5, 10], [10, 1.5, 1.25, 0, -2, -5], ['Item 2', 'Item 10'], ['1.9', '1.10'],
    ])
    return page
  },
  async '0.16.4 bug: hidden text in a wide table does not widen the page'() {
    const page = await open('<div class="pr-data-scroll"><table class="pr-data" style="width:900px"><tr><th>A</th><th style="text-align:end">B<span style="position:absolute;width:1px;height:1px;overflow:hidden">Actions</span></th></tr></table></div>', { width: 390 })
    assert.deepEqual(await page.evaluate(() => [
      document.documentElement.scrollWidth, document.querySelector('.pr-data-scroll').scrollWidth]), [390, 900])
    return page
  },
  async '0.16.4 bug: an ignored Undo makes way for the next message'() {
    const page = await open('<div class="pr-toast" id="toast"></div><button id="other">Other</button>' + script('studio'))
    const report = await page.evaluate(async () => {
      const root = document.querySelector('#toast'), text = () => root.querySelector('span')?.textContent ?? ''
      const wait = (ms) => new Promise((done) => setTimeout(done, ms))
      const toasts = Playroom.toastQueue(root, { duration: 200 })
      const undo = { action: { label: 'Undo', run() {} } }
      const out = {}
      toasts.push('Removed', undo)
      await wait(400)
      out.alone = text()
      toasts.push('Could not save')
      out.still = text()
      await wait(280)
      out.next = text()
      await wait(280)
      out.done = text()
      // Someone about to press Undo keeps it.
      toasts.push('Removed again', undo)
      root.querySelector('button').focus()
      toasts.push('Later')
      await wait(400)
      out.focused = text()
      document.querySelector('#other').focus()
      await wait(280)
      out.left = text()
      toasts.dismiss()
      // An explicit zero still waits.
      toasts.push('Stay', { ...undo, duration: 0 })
      toasts.push('Behind')
      await wait(400)
      out.explicit = text()
      toasts.destroy()
      window.toasts = Playroom.toastQueue(root, { duration: 200 })
      window.toasts.push('First', undo)
      return out
    })
    // Nor may it change under the pointer.
    await page.hover('#toast [data-toast-action]')
    await page.evaluate(() => toasts.push('Second', { action: { label: 'Undo' } }))
    await page.waitForTimeout(450)
    assert.equal(await page.textContent('#toast span'), 'First')
    await page.mouse.move(600, 500)
    await page.waitForTimeout(450)
    assert.equal(await page.textContent('#toast span'), 'Second')
    assert.deepEqual(report, {
      alone: 'Removed', still: 'Removed', next: 'Could not save', done: '',
      focused: 'Removed again', left: 'Later', explicit: 'Stay',
    })
    return page
  },
  async '0.16.4 bug: a default chip uses the text color that goes with the primary color'() {
    const tones = ['mint', 'rose', 'sky']
    const page = await open('<div style="--pr-primary:#c9381a;--pr-on-primary:#fff"><span class="pr-chip">Open</span></div>'
      + tones.map((tone) => `<span class="pr-chip" data-tone="${tone}" style="--pr-on-bright:#123456">${tone}</span>`).join(''))
    const colors = await page.evaluate(() => [...document.querySelectorAll('.pr-chip')].map((el) => getComputedStyle(el).color))
    assert.deepEqual(colors, ['rgb(255, 255, 255)', ...tones.map(() => 'rgb(18, 52, 86)')])
    return page
  },
  async '0.16.4 bug: a scene marked ready by the server stays put while its picture loads'() {
    const pins = Array.from({ length: 6 }, (_, i) => `<a class="pr-button pr-hotspot" style="--pr-x:${10 + i * 15}%;--pr-y:${i % 2 ? 30 : 70}%" href="#x">${i}</a>`).join('')
    const scene = (src) => `<nav class="pr-scene" data-ready id="s"><img src="${src}" width="300" height="180" alt="Map">${pins}</nav><p id="after">After</p>`
    const head = sheets('playroom', 'scene', 'elements')
    const top = (page) => page.evaluate(() => Math.round(document.querySelector('#after').getBoundingClientRect().top))
    for (const [file, bind] of [
      ['playroom', () => { window.stop = Playroom.scene(document.querySelector('#s')) }],
      ['atlas', () => { const atlas = Playroom.atlas(document.querySelector('#s'), 'i', () => {}); window.stop = () => atlas.destroy() }],
    ]) {
      const page = await open(scene('/map.svg') + script(file), { head, waitUntil: 'domcontentloaded' })
      const before = await top(page)
      await page.evaluate(bind)
      // WebKit holds back animation frames until the page loads, so wait on the clock.
      await page.waitForTimeout(100)
      assert.equal(await top(page), before, file + ' moved the page')
      heldMap.splice(0).forEach((send) => send())
      await page.waitForFunction(() => document.querySelector('img').complete, null, { polling: 20 })
      await page.waitForLoadState()
      await settle(page)
      assert.equal(await top(page), before)
      assert.equal(await page.evaluate(() => { stop(); return document.querySelector('#s').hasAttribute('data-ready') }), true)
      await page.context().close()
    }
    // A missing picture still falls back to a list, and an unmarked scene waits as before.
    const page = await open(scene('/missing.svg') + script('playroom'), { head })
    const states = await page.evaluate(() => {
      const root = document.querySelector('#s')
      stop = Playroom.scene(root)
      const failed = root.hasAttribute('data-ready')
      stop()
      return [failed, root.hasAttribute('data-ready')]
    })
    assert.deepEqual(states, [false, false])
    return page
  },
  async '0.16.4 bug: a scene element keeps its width in a sidebar layout'() {
    const wide = (cls) => `<section class="${cls}" style="width:680px;--pr-content-min:10rem;--pr-tool-width:10rem"><div>Text</div><pr-scene><nav class="pr-scene"><img src="/dist/x.svg" width="300" height="180" alt=""></nav></pr-scene></section>`
    const page = await open(wide('pr-sidebar') + wide('pr-workspace'), { head: sheets('playroom', 'scene', 'elements') })
    const widths = () => page.evaluate(() => [...document.querySelectorAll('nav')].map((el) => Math.round(el.getBoundingClientRect().width)))
    const before = await widths()
    await page.addScriptTag({ url: '/dist/elements.js' })
    await settle(page)
    assert.ok(before.every((width) => width > 100))
    assert.deepEqual(await widths(), before)
    return page
  },
  async '0.16.4 bug: slots that share a notice do not hide each other\'s warning'() {
    const page = await open('<p id="note" hidden></p>' + script('progress'))
    const report = await page.evaluate(() => {
      const notice = document.querySelector('#note'), out = []
      const see = () => out.push(notice.hidden ? 'hidden' : notice.textContent.slice(0, 24))
      localStorage.a = '{bad'
      const a = Playroom.saveSlot('a', { x: 1 }, { notice })
      see()
      const b = Playroom.saveSlot('b', { x: 1 }, { notice })
      see()
      b.save()
      see()
      a.save()
      see()
      return out
    })
    const warning = 'This save could not be read or validated.'.slice(0, 24)
    assert.deepEqual(report, [warning, warning, warning, 'hidden'])
    return page
  },
  async '0.16.4 bug: a collection that saves leaves other warnings in place'() {
    const page = await open('<p id="note" hidden>Not saved</p>' + script('progress') + script('collection'))
    const report = await page.evaluate(() => {
      const notice = document.querySelector('#note'), out = [], put = Storage.prototype.setItem
      const full = (on) => { Storage.prototype.setItem = on ? () => { throw Error('full') } : put }
      const a = Playroom.collection([1, 2], { key: 'a', notice }), b = Playroom.collection([1, 2], { key: 'b', notice })
      full(true)
      a.add(1)
      full(false)
      b.add(1)
      out.push(notice.hidden)
      a.add(2)
      out.push(notice.hidden)
      localStorage.slot = '{bad'
      Playroom.saveSlot('slot', { x: 1 }, { notice })
      b.add(2)
      out.push(notice.hidden)
      return out
    })
    assert.deepEqual(report, [false, true, false])
    return page
  },
  async '0.16.4 bug: path buttons say the number they show'() {
    const page = await open('<div id="path" class="pr-path"></div><div id="own" class="pr-path"><button aria-label="1 Heel">Heel</button><button>Stop 2</button><button>10 laps</button></div>' + script('progress'))
    await page.evaluate(() => {
      const path = Playroom.path(document.querySelector('#path'), { labels: ['Slow', 'Quick', 'Slow'], ordered: true })
      path.complete()
      Playroom.path(document.querySelector('#own'))
    })
    const names = (id) => page.evaluate((id) => [...document.querySelectorAll(id + ' button')].map((el) => el.getAttribute('aria-label')), id)
    assert.deepEqual(await names('#path'), ['1 Slow · complete', '2 Quick', '3 Slow · locked'])
    // A name that already has its number is left alone.
    assert.deepEqual(await names('#own'), ['1 Heel', 'Stop 2', '3 10 laps'])
    return page
  },
  async '0.16.4 bug: path and command accept an inline callback without starting again'() {
    const page = await open('<pr-path><div class="pr-path"><button>One</button><button>Two</button><button>Three</button></div></pr-path>'
      + '<pr-command><dialog class="pr-command"><input type="search" aria-label="Find"><button data-command="go">Go</button></dialog></pr-command>' + script('elements'))
    const report = await page.evaluate(async () => {
      const wait = () => new Promise((done) => setTimeout(done, 20))
      const path = document.querySelector('pr-path'), command = document.querySelector('pr-command'), calls = []
      const view = (n) => { path.options = { onSelect: (i) => { calls.push(n + ':' + i); view(n + 1) } } }
      view(1)
      command.options = { run: () => calls.push('old') }
      await wait()
      const first = path.controller
      path.querySelectorAll('button')[2].click()
      await wait()
      const current = path.querySelector('[aria-current]').textContent
      path.querySelectorAll('button')[1].click()
      await wait()
      const bound = command.controller
      bound.open()
      command.options = { run: (id) => calls.push('new ' + id) }
      await wait()
      const open = command.querySelector('dialog').open
      command.querySelector('button').click()
      return { current, same: path.controller === first && command.controller === bound, open, calls }
    })
    assert.deepEqual(report, { current: 'Three', same: true, open: true, calls: ['1:2', '2:1', 'new go'] })
    return page
  },
  async '0.16.4 bug: small sizes and marks'() {
    const page = await open('<nav class="pr-crumbs"><a href="#x">A</a><a href="#y">B</a></nav>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr"><label class="pr-field">A<input class="pr-input"></label><label class="pr-field">B<input class="pr-input"><small>Hint</small></label></div>'
      + '<button class="pr-favorite">*</button><dialog class="pr-command"></dialog><dialog class="pr-dialog"></dialog>'
      + '<pr-data><table class="pr-data"><thead><tr><th data-sort>Name</th></tr></thead><tbody><tr><td>Ann</td></tr></tbody></table></pr-data><p id="after">After</p>')
    const top = () => page.evaluate(() => document.querySelector('#after').getBoundingClientRect().top)
    const before = await top()
    const report = await page.evaluate(() => {
      const style = (selector, pseudo) => getComputedStyle(document.querySelector(selector), pseudo)
      const [a, b] = [...document.querySelectorAll('.pr-field input')].map((el) => el.offsetHeight)
      const star = document.querySelector('.pr-favorite').getBoundingClientRect()
      return {
        arrow: style('.pr-crumbs a + a', '::before').display, fields: a === b, star: star.width >= 44 && star.height >= 44,
        backdrop: style('.pr-command', '::backdrop').backgroundColor === style('.pr-dialog', '::backdrop').backgroundColor,
      }
    })
    assert.deepEqual(report, { arrow: 'inline-block', fields: true, star: true, backdrop: true })
    await page.addScriptTag({ url: '/dist/elements.js' })
    await settle(page)
    assert.equal(await top(), before, 'sortable headers moved the page')
    const native = await open('<label class="pr-choice"><input type="radio"> A</label><label class="pr-choice"><input type="checkbox"> B</label>', { head: sheets('native') })
    assert.deepEqual(await native.evaluate(() => [...document.querySelectorAll('input')].map((el) => getComputedStyle(el).margin)), ['0px', '0px'])
    await native.context().close()
    return page
  },
}

let failed = 0
const queue = Object.entries(checks)
async function worker() {
  for (let next = queue.shift(); next; next = queue.shift()) {
    const [name, check] = next
    let page
    try {
      // Name a check that hangs, instead of running into the time limit of the whole job.
      let timer
      const late = new Promise((_, reject) => { timer = setTimeout(reject, 90000, new Error('No result after 90 seconds')) })
      page = await Promise.race([check(), late]).finally(() => clearTimeout(timer))
      console.log('ok    ' + name)
    } catch (error) {
      failed++
      console.log('FAIL  ' + name + '\n      ' + error.message.split('\n').filter(Boolean).slice(0, 6).join('\n      '))
    }
    await page?.context().close()
  }
}
await Promise.all([worker(), worker(), worker()])
await browser.close()
server.close()
console.log(`${engine.name()}: ${Object.keys(checks).length - failed} of ${Object.keys(checks).length} stability checks passed`)
if (failed) process.exitCode = 1
