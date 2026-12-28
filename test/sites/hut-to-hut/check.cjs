// End-to-end checks against ./site served from a nested folder. Exit code 1 on any failure.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path')
// A web font that replaces the computer's own font can rewrap text and move the page. That
// depends on the machine, so leave fonts out when measuring movement caused by scripts.
const plainFonts = (target) => target.route('**/*.css', async (route) => {
  const response = await route.fetch()
  await route.fulfill({ response, body: (await response.text()).replace(/@font-face\s*\{[^}]*\}/g, '') })
})
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2' }
let failed = 0, slow = 0
const ok = (pass, name, extra = '') => { console.log((pass ? 'ok   ' : 'FAIL ') + name + (pass ? '' : ' ' + extra)); if (!pass) failed++ }
const missing = []
const srv = http.createServer((q, r) => {
  const f = path.join(__dirname, 'site', decodeURIComponent(q.url.split('?')[0]).replace(/^\/some\/folder/, ''))
  const send = () => fs.readFile(f, (e, d) => { if (e) missing.push(q.url); r.writeHead(e ? 404 : 200, { 'content-type': types[f.split('.').pop()] || 'text/plain' }); r.end(d) })
  setTimeout(send, slow && /\.(js|svg)$/.test(f) ? slow : 0)
})
srv.listen(0, () => main().catch((e) => { console.error(e); failed++ }).finally(() => { srv.close(); console.log(failed ? failed + ' failed' : 'All checks passed'); process.exit(failed ? 1 : 0) }))
const PAGES = ['index', 'huts', 'huts/karrsee', 'huts/tornfluh', 'plan', 'book', 'trips', 'packing', 'logbook', 'manners']

async function main() {
  const base = `http://127.0.0.1:${srv.address().port}/some/folder/`
  const b = await chromium.launch(), noise = []
  try { await run(b, base, noise) } finally { await b.close() }
  ok(!noise.length, 'no console errors or warnings', noise.join(' | '))
  ok(!missing.length, 'no missing files', missing.join(' '))
}
async function open(b, noise, opts = {}) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, ...opts }), p = await ctx.newPage()
  p.setDefaultTimeout(6000)
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && noise.push(m.text()))
  p.on('pageerror', (e) => noise.push(e.message))
  p.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1') && !r.url().startsWith('data:')) noise.push('remote ' + r.url()) })
  return p
}
async function run(b, base, noise) {
  const p = await open(b, noise)
  const text = (s) => p.locator(s).innerText()

  // Browse, filter, sort, save
  await p.goto(base + 'index.html')
  const box = await p.locator('.pr-scene > img').boundingBox()
  ok(box.width > 700, 'map fills its column', box.width)
  await p.click('.flag:has-text("Stillwasser")')
  ok(/huts\/stillwasser\.html$/.test(p.url()), 'map flag opens the hut')
  await p.goBack(); ok(/index\.html$/.test(p.url()), 'Back returns to the map')
  await p.goto(base + 'huts.html')
  await p.fill('#q', 'marmot'); ok((await p.locator('#shelf > li').count()) === 1, 'search finds one hut')
  await p.fill('#q', ''); await p.selectOption('#features', 'dogs')
  const dogs = await p.locator('#shelf > li').count(); ok(dogs === 5, 'five huts take dogs', dogs)
  await p.selectOption('#order', '-alt')
  ok((await p.locator('#shelf > li').first().innerText()).includes('Auer'), 'sorted highest first')
  ok(p.url().includes('features=dogs') && p.url().includes('order=-alt'), 'filters are in the URL', p.url())
  await p.reload(); ok((await p.locator('#shelf > li').count()) === 5, 'filters survive reload')
  await p.click('#tab-table'); ok((await p.locator('#table tbody tr:visible').count()) === 5, 'table shows the same five')
  await p.click('#table th:has-text("Bunk price") button')
  ok((await p.locator('#table tbody tr:visible').first().innerText()).includes('Auer'), 'table sorts by price')
  await p.reload(); ok(await p.locator('#table').isVisible() && !(await p.locator('#cards').isVisible()), 'view survives reload')
  await p.click('#tab-cards'); await p.click('button[type=reset]'); await p.waitForFunction(() => document.querySelectorAll('#shelf > li').length === 12)
  ok(true, 'Clear shows all twelve')
  await p.check('#only'); ok((await text('#none')).includes('not saved a hut yet'), 'empty saved list explains itself')
  await p.uncheck('#only'); await p.click('[data-id=murgel] .pr-favorite'); await p.click('[data-id=karrsee] .pr-favorite')
  await p.check('#only'); ok((await p.locator('#shelf > li').count()) === 2, 'saved huts filter')
  await p.goto(base + 'huts/murgel.html'); ok((await p.getAttribute('#save', 'aria-pressed')) === 'true', 'saved star shows on the hut page')
  await p.click('#save'); await p.goto(base + 'huts.html?saved=1'); ok((await p.locator('#shelf > li').count()) === 1, 'unsaving on the hut page updates the list')
  await p.fill('#q', 'zzz'); await p.click('#clear-all'); await p.waitForFunction(() => document.querySelectorAll('#shelf > li').length === 12); ok(true, 'empty state can be cleared')

  // Add from a hut page, then plan
  await p.goto(base + 'huts/karrsee.html'); await p.click('#add-hut')
  ok((await text('#add')).includes('of your route'), 'hut page adds the hut and the nights before it')
  await p.click('[data-toast-action]'); ok((await text('#add')).includes('Start in'), 'undo on the hut page')
  await p.fill('#from', '2020-01-01'); await p.locator('#from').blur(); ok(await p.locator('#from-error').isVisible(), 'past date is refused')
  await p.goto(base + 'book.html'); ok(await p.locator('#blocked').isVisible(), 'booking without a route is blocked')
  await p.goto(base + 'plan.html')
  await p.fill('#start', '2020-02-02'); await p.locator('#start').blur(); ok(await p.locator('#start-error').isVisible(), 'planner refuses a past date')
  const year = new Date().getMonth() >= 5 ? new Date().getFullYear() + 1 : new Date().getFullYear()
  // Take the first Monday in the season when the whole test route has space.
  await p.selectOption('#gate', 'untermoos')
  let day = new Date(year, 6, 1, 12), found = false
  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10)
  for (let i = 0; i < 40 && !found; i++, day.setDate(day.getDate() + 1)) {
    await p.evaluate((start) => localStorage.setItem('hut-to-hut.plan', JSON.stringify({ plan: { start, people: 3, from: 'untermoos', nights: ['murgel', 'karrsee', 'tornfluh'], to: '' } })), iso(day))
    await p.reload()
    found = !(await p.locator('#finish [data-tone=danger]').count())
  }
  ok(found, 'found a start date with bunks')
  const start = await p.inputValue('#start')
  await p.click('#clear'); ok((await p.locator('#route li').count()) === 0, 'clear empties the route')
  await p.fill('#start', start); await p.selectOption('#people', '3'); await p.selectOption('#gate', 'untermoos')
  for (const hut of ['murgel', 'karrsee', 'tornfluh']) await p.click(`#options [data-to=${hut}]`)
  ok((await p.locator('#route li').count()) === 3, 'three nights on the route')
  ok((await p.innerText('[data-count=plan]')) === '3', 'menu counts the nights')
  await p.reload(); ok((await p.locator('#route li').count()) === 3, 'route survives reload')
  await p.click('#route li:nth-child(2) button:has-text("Drop")')
  ok((await p.locator('#route li').count()) === 2, 'dropping a night joins its neighbours')
  await p.click('[data-toast-action]'); ok((await p.locator('#route li').count()) === 3, 'undo restores the night')
  await p.click('#route li:nth-child(3) button:has-text("Drop")'); await p.click('#options [data-to=murgel]'); await p.click('#options [data-to=untermoos]')
  ok((await text('#route li:last-child')).includes('Down to Untermoos'), 'route finishes in the valley')
  const dates = await p.locator('#finish a').count(); ok(dates === 1, 'complete route can be booked', await text('#finish'))

  // Book
  await p.click('#finish a')
  await p.click('#forward'); ok(await p.locator('#lead-error').isVisible() && await p.locator('#arrive-error').isVisible(), 'party step validates')
  ok(await p.evaluate(() => document.activeElement.id === 'lead'), 'focus goes to the first problem')
  await p.fill('#lead', 'Ines Calder'); await p.selectOption('#arrive', { index: 2 }); await p.click('#forward')
  const before = await text('#sum'); await p.locator('#suppers input').first().uncheck(); ok((await text('#sum')) !== before, 'supper changes the total')
  await p.reload(); ok(await p.locator('#suppers').isVisible() && !(await p.locator('#suppers input').first().isChecked()), 'booking form survives reload')
  await p.click('#back'); ok((await p.inputValue('#lead')) === 'Ines Calder', 'back keeps answers'); await p.click('#forward')
  await p.click('#forward'); await p.click('#forward'); ok(await p.locator('#rules-error').isVisible(), 'manners must be ticked')
  const total = await text('#sum')
  await p.check('#rules'); await p.click('#forward'); await p.waitForURL(/trips/)
  await p.waitForTimeout(200); ok(await p.locator('#fresh').isVisible() && await p.evaluate(() => scrollY === 0), 'confirmation shows at the top'); ok((await text('.pass')).includes(total), 'pass shows the same total')
  ok((await p.innerText('[data-count=trips]')) === '1', 'menu counts the trip')
  await p.reload(); ok((await p.locator('.pass').count()) === 1, 'trip survives reload')
  await p.goto(base + 'index.html'); ok((await text('#next-trip')).includes('3 nights') || (await text('#next-trip')).includes('nights'), 'home shows the next trip')
  await p.goto(base + 'plan.html'); ok((await p.locator('#route li').count()) === 0, 'route is empty after booking')

  // Packing follows the trip
  await p.goto(base + 'packing.html')
  ok((await text('#groups')).includes('Swimming things'), 'packing list knows about the lake'); ok((await text('#groups')).includes('Supper and breakfast for 1 night'), 'packing list knows about the skipped supper')
  await p.click('#own-save'); ok(await p.locator('#thing-error').isVisible(), 'own item validates')
  await p.fill('#thing', 'Harmonica'); await p.fill('#grams', 'abc'); await p.click('#own-save'); ok(await p.locator('#grams-error').isVisible(), 'weight validates')
  await p.fill('#grams', '110'); await p.click('#own-save'); await p.click('button[aria-label="Edit Harmonica"]'); await p.fill('#thing', 'Mouth organ'); await p.click('#own-save')
  await p.check('[data-item=torch]'); await p.reload()
  ok((await text('#groups')).includes('Mouth organ') && await p.isChecked('[data-item=torch]'), 'edits and ticks survive reload')
  await p.click('button[aria-label="Remove Mouth organ"]'); await p.click('[data-toast-action]'); ok((await text('#groups')).includes('Mouth organ'), 'removed item comes back')

  // Cancel and undo
  await p.goto(base + 'trips.html'); await p.click('[data-action=cancel]'); await p.keyboard.press('Escape'); ok((await p.locator('.pass').count()) === 1, 'Escape keeps the trip')
  await p.click('[data-action=cancel]'); await p.click('#cancel button[value=cancel]'); await p.locator('.empty').waitFor(); ok((await p.locator('.pass').count()) === 0, 'trip cancelled')
  await p.click('[data-toast-action]'); ok((await p.locator('.pass').count()) === 1, 'cancel can be undone')
  await p.click('.pass button:has-text("Plan it again")'); await p.waitForURL(/plan/); ok((await p.locator('#route li').count()) === 4, 'trip copied to the planner')
  await p.goto(base + 'index.html'); await p.click('[data-trip] >> nth=2'); await p.waitForURL(/plan/); ok((await p.locator('#route li').count()) === 8, 'borrowed trip fills the planner')
  await p.click('[data-toast-action]'); ok((await p.locator('#route li').count()) === 4, 'replaced draft can be restored')

  // A finished trip feeds the logbook
  await p.evaluate(() => { const k = 'hut-to-hut.bookings', d = JSON.parse(localStorage[k]); d.list[0].start = '2025-07-14'; localStorage[k] = JSON.stringify(d) })
  await p.goto(base + 'trips.html'); await p.click('button:has-text("Add nights to logbook")'); ok(await p.locator('button:has-text("In your logbook")').isDisabled(), 'walked trip goes to the logbook')
  await p.goto(base + 'logbook.html'); ok((await text('#count')).startsWith('2 of 12'), 'stamps counted', await text('#count'))
  await p.click('#save-entry'); ok(await p.locator('#hut-error').isVisible() && await p.locator('#date-error').isVisible(), 'entry validates')
  await p.selectOption('#hut', 'weissrand'); await p.fill('#date', '2025-05-02'); await p.click('#save-entry'); ok((await text('#date-error')).includes('only open'), 'closed season is refused')
  await p.fill('#date', '2025-08-02'); await p.fill('#note', '<b>Cold</b> & bright'); await p.click('#save-entry')
  ok((await text('#rows')).includes('<b>Cold</b> & bright'), 'note is kept as plain text')
  ok(await p.locator('[data-unlock-count="3"]').isEnabled() && await p.locator('[data-unlock-count="6"]').isDisabled(), 'three huts badge unlocks')
  await p.click('[data-unlock-count="3"]'); ok(await p.locator('#badge dialog').isVisible(), 'badge opens'); await p.keyboard.press('Escape')
  ok(await p.evaluate(() => document.activeElement.dataset.unlockCount === '3'), 'focus returns to the badge button')
  await p.click('button[aria-label^="Edit Weissrand"]'); await p.selectOption('#weather', 'Snow'); await p.click('#save-entry')
  await p.goto(base + 'huts/weissrand.html'); ok((await text('#entries')).includes('snow'), 'hut page shows the logbook note')
  await p.goto(base + 'logbook.html'); await p.click('button[aria-label^="Delete Weissrand"]'); ok((await text('#count')).startsWith('2 of 12'), 'deleting an entry takes the stamp'); await p.click('[data-toast-action]')
  ok((await text('#count')).startsWith('3 of 12'), 'undo gives it back')

  // Two tabs and a damaged save
  const q = await p.context().newPage(); await q.goto(base + 'plan.html'); await q.click('#clear')
  await p.waitForFunction(() => document.querySelector('[data-count=plan]').hidden); ok(true, 'other tabs follow the route'); await q.close()
  await p.evaluate(() => { localStorage['hut-to-hut.log'] = '{oops' }); await p.goto(base + 'logbook.html'); ok(await p.locator('#save-note').isVisible(), 'damaged save is reported')
  await p.evaluate(() => localStorage.removeItem('hut-to-hut.log'))

  // Keyboard
  await p.goto(base + 'huts.html'); await p.keyboard.press('Tab'); ok(await p.evaluate(() => document.activeElement.className === 'skip'), 'skip link comes first')
  await p.focus('#tab-cards'); await p.keyboard.press('ArrowRight'); ok(await p.locator('#table').isVisible(), 'arrow keys switch tabs')
  const ring = await p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle); ok(ring === 'solid', 'focus is visible', ring)
  await p.context().close()

  // Every page: width, labels, names, layout shift
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const s = await open(b, noise, { viewport: { width: w, height: h }, reducedMotion: 'reduce' })
    const steady = await open(b, noise, { viewport: { width: w, height: h }, reducedMotion: 'reduce' })
    await plainFonts(steady)
    await steady.addInitScript(() => { window.cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.cls += e.value }).observe({ type: 'layout-shift', buffered: true }) })
    for (const page of PAGES) {
      slow = 350; await s.goto(base + page + '.html'); await s.waitForTimeout(500); slow = 0
      const r = await s.evaluate(() => ({
        over: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll('h1').length,
        nameless: [...document.querySelectorAll('input,select,textarea')].filter((e) => !e.labels?.length && !e.getAttribute('aria-label')).map((e) => e.id),
        cut: [...document.querySelectorAll('.pr-button, .pr-heading, .pr-chip, select')].filter((e) => e.checkVisibility() && e.scrollWidth > e.clientWidth + 2).map((e) => e.textContent.trim().slice(0, 30)),
        ids: [...document.querySelectorAll('[id]')].map((e) => e.id).filter((x, i, a) => a.indexOf(x) !== i),
      }))
      ok(r.over <= 0 && r.h1 === 1 && !r.nameless.length && !r.cut.length && !r.ids.length, `${page} at ${w}px`, JSON.stringify(r))
      slow = 350; await steady.goto(base + page + '.html'); await steady.waitForTimeout(300); slow = 0
      const cls = await steady.evaluate(() => Math.round(window.cls * 1000) / 1000)
      ok(cls < 0.1, `${page} at ${w}px stays steady while scripts load`, 'CLS ' + cls)
    }
    await steady.context().close()
    await s.context().close()
  }
  // No JavaScript
  const n = await open(b, noise, { javaScriptEnabled: false, viewport: { width: 390, height: 844 } })
  await n.goto(base + 'index.html'); ok((await n.locator('.flag:visible').count()) === 12, 'no script: twelve hut links')
  await n.click('.flag:has-text("Murgel")'); ok(await n.locator('table').isVisible() && !(await n.locator('#add').isVisible()), 'no script: trails readable, no dead controls')
  await n.goto(base + 'huts.html'); ok(await n.locator('#cards').isVisible() && await n.locator('#table').isVisible() && !(await n.locator('#filters').isVisible()), 'no script: cards and table both readable')
  await n.goto(base + 'plan.html'); ok(await n.locator('noscript p').isVisible(), 'no script: planner says why')
  await n.context().close()
}
