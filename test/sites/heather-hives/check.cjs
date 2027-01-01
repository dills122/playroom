// End-to-end check of site/. Run: node check.cjs   Exits non-zero on failure. SHOTS=1 also writes shots/.
const { chromium } = require('playwright')
const path = require('path'), serve = require('./serve.cjs')
const fails = []; let passed = 0
const ok = (what, good, got = '') => { if (good) passed++; else { fails.push(what + (got !== '' ? '  got: ' + JSON.stringify(got) : '')); console.log('FAIL', fails.at(-1)) } }
const shots = path.join(__dirname, 'shots')

// A web font that replaces the computer's own font can rewrap text and move the page. That
// depends on the machine, so leave fonts out when measuring movement caused by scripts.
const plainFonts = (target) => target.route('**/*.css', async (route) => {
  const response = await route.fetch()
  await route.fulfill({ response, body: (await response.text()).replace(/@font-face\s*\{[^}]*\}/g, '') })
})
;(async () => {
  let slow = 0
  const web = await serve(path.join(__dirname, 'site'), (u) => (slow && /\.js/.test(u) ? slow : 0))
  const browser = await chromium.launch()
  const noise = [], remote = []
  async function open(options = {}) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, ...options })
    ctx.on('page', (p) => {
      p.on('console', (m) => ['error', 'warning'].includes(m.type()) && noise.push(p.url() + ' ' + m.text()))
      p.on('pageerror', (e) => noise.push(p.url() + ' ' + e.message))
      p.on('request', (r) => { if (!r.url().startsWith(web.url) && !r.url().startsWith('data:')) remote.push(r.url()) })
    })
    return ctx
  }
  const go = async (p, u) => { await p.goto(web.url + u); await p.waitForFunction(() => document.querySelector('#badge')?.textContent.trim()) }
  const text = (p, q) => p.locator(q).first().innerText()
  const focus = (p) => p.evaluate(() => { const a = document.activeElement; return a.getAttribute('aria-label') || a.id || a.name || a.dataset.id || a.textContent.trim().slice(0, 40) || a.tagName })

  try {
    let ctx = await open(), p = await ctx.newPage()

    // Moor board leads to a hive card
    await go(p, 'index.html')
    await p.waitForSelector('#moor[data-arranged]')
    ok('board arranged on desktop', !(await p.locator('#moor').getAttribute('data-fallback')))
    ok('path is drawn', (await p.locator('#moor .pr-connection path').first().getAttribute('d')).length > 40)
    ok('eight open jobs in the nav', (await text(p, '#badge')) === '8', await text(p, '#badge'))
    if (process.env.SHOTS) await p.screenshot({ path: shots + '/home-desktop.png' })
    await p.click('#plain')
    ok('list view shows seven places', await p.locator('#list a:visible').count() === 7 && !(await p.locator('#moor').isVisible()))
    await p.click('#list a:has-text("Curlew")')
    await p.waitForURL(/hive\.html\?id=curlew/)
    await p.goBack()
    await p.click('#moor [data-key=bracken]')
    await p.waitForURL(/id=bracken/)
    ok('hive heading', (await text(p, 'h1#name')) === 'Bracken')
    ok('all quiet state', (await text(p, '#todo')).includes('Nothing waiting'))
    await p.waitForSelector('#cut[data-arranged]')
    await p.click('#cut [data-key=floor]')
    ok('part note follows the button', (await text(p, '#part')).includes('mites a day'))
    await p.reload(); ok('chosen part survives refresh', (await text(p, '#part-title')) === 'Mite floor')

    // Inspection: validation, keyboard, back, refresh, save
    await p.click('#start')
    await p.waitForURL(/inspect\.html\?hive=bracken/)
    await p.click('#go')
    ok('name error', (await text(p, '#e-by')).includes('name')); ok('focus goes to the first error', (await focus(p)) === 'by', await focus(p))
    ok('later steps are locked', await p.locator('#steps button').nth(3).isDisabled())
    await p.fill('[name=by]', 'Odile Fenn'); await p.fill('[name=date]', '2031-01-01'); await p.check('[name=weather][value=breeze]'); await p.click('#go')
    ok('future date refused', (await text(p, '#e-date')).includes('not happened'))
    await p.fill('[name=date]', await p.evaluate(() => new Date().toLocaleDateString('sv'))); await p.keyboard.press('Enter')
    await p.waitForSelector('[data-page=entrance]:not([hidden])')
    ok('focus moves to the new step', (await focus(p)).startsWith('Stand to one side'), await focus(p))
    await p.check('[name=signs][value=wasps]'); await p.click('#hint'); ok('hint is spoken', (await text(p, '#say')).includes('Loaded'))
    await p.reload(); ok('step and ticks survive refresh', /#entrance/.test(p.url()) && await p.isChecked('[name=signs][value=wasps]') && await p.isVisible('#draft'))
    await p.click('#go'); await p.click('#go')
    ok('unmarked frames are refused', (await text(p, '#rack-sum')).includes('10 unmarked') && (await focus(p)).startsWith('Frame 1'))
    for (let i = 0; i < 5; i++) { await p.keyboard.press('Enter'); await p.keyboard.press('ArrowRight') }
    ok('arrow keys stop at the row end', (await focus(p)) === 'Frame 5, brood', await focus(p))
    await p.keyboard.press('ArrowDown'); ok('down moves a row', (await focus(p)).startsWith('Frame 10'), await focus(p))
    for (const i of [5, 6]) await p.locator('#rack button').nth(i).click()
    await p.click('#fillings [data-k=honey]'); for (const i of [7, 8, 9]) await p.locator('#rack button').nth(i).click()
    ok('frame sum', (await text(p, '#rack-sum')) === '7 brood, 3 honey. All ten done.', await text(p, '#rack-sum'))
    if (process.env.SHOTS) { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(700); await p.screenshot({ path: shots + '/inspect-frames-desktop.png' }) }
    await p.click('#go'); await p.goBack(); ok('Back returns to frames', await p.isVisible('#rack')); await p.goForward()
    await p.click('#go'); ok('queen error', (await text(p, '#e-queen')).includes('Choose')); await p.check('[name=queen][value=eggs]'); await p.click('#go')
    await p.fill('[name=mites]', '4.5'); await p.click('#go'); ok('mite error', (await text(p, '#e-mites')).includes('whole number'))
    await p.fill('[name=mites]', '12'); await p.focus('[name=temper]'); await p.keyboard.press('ArrowRight'); await p.click('#go')
    await p.waitForSelector('#will > *'); const will = await text(p, '#will'); ok('review foresees jobs', /Treat for mites/.test(will) && /Add a super/.test(will) && /Narrow the entrance/.test(will), will)
    await p.fill('[name=notes]', 'Windy <b>shoulder</b>.'); await p.click('#go')
    await p.waitForURL(/hive\.html\?id=bracken/)
    ok('saved message', (await text(p, '#saved')).includes('added 3 jobs')); ok('three jobs on the card', await p.locator('#todo .pr-list-item').count() === 3)
    ok('badge grew', (await text(p, '#badge')) === '11'); await p.reload(); ok('message is shown once', !(await p.isVisible('#saved'))); ok('record survives refresh', await p.locator('#past tbody tr').count() === 2)

    // Sort, edit, delete, undo
    await p.click('#past th:has-text("Mites") button'); ok('sorted by number', (await p.locator('#past tbody tr td:nth-child(4)').allInnerTexts()).join() === '2,12')
    ok('sort button keeps focus', (await focus(p)).startsWith('Mites'))
    await p.locator('#past tr:has-text("Odile") a').click(); await p.waitForURL(/edit=/)
    await p.locator('#steps button').nth(4).click(); await p.fill('[name=mites]', '3'); await p.click('#go'); await p.click('#go'); await p.waitForURL(/hive\.html/)
    ok('edit withdraws the mite job', await p.locator('#todo .pr-list-item').count() === 2 && await p.locator('#past tbody tr').count() === 2)
    await p.locator('#past tr:has-text("Odile") button').click(); await p.waitForSelector('[data-toast-action]'); ok('delete takes its jobs', (await text(p, '#todo')).includes('Nothing'))
    await p.click('[data-toast-action]'); await p.waitForFunction(() => document.querySelectorAll('#past tbody tr').length === 2); ok('undo restores jobs', await p.locator('#todo .pr-list-item').count() === 2)

    // Jobs
    await p.click('#todo a:has-text("Open these")'); await p.waitForURL(/jobs\.html\?hive=bracken/); ok('filter arrives by link', await p.inputValue('#f-hive') === 'bracken' && (await text(p, '#count')) === '2 jobs')
    await p.click('#filters button[type=reset]'); await p.waitForFunction(() => document.querySelector('#count').textContent === '10 jobs'); ok('clear resets the URL', !p.url().includes('?'))
    await p.fill('#q', 'mites'); ok('search', (await text(p, '#count')) === '1 job'); await p.fill('#q', 'zebra'); ok('empty state', (await text(p, '#none')).includes('fewer filters')); await p.reload(); ok('search survives refresh', await p.inputValue('#q') === 'zebra')
    await p.fill('#q', '')
    await p.locator('.job input').first().focus(); await p.keyboard.press('Space'); await p.waitForFunction(() => document.querySelector('#count').textContent === '9 jobs')
    ok('focus lands on the next job', await p.evaluate(() => document.activeElement.matches('.job input')))
    await p.click('[data-toast-action]'); await p.waitForFunction(() => document.querySelector('#count').textContent === '10 jobs')
    await p.click('#add'); await p.click('#job-form .pr-button:not([data-close])'); ok('job title is required', (await text(p, '#e-title')).includes('few words'))
    await p.fill('#job-form [name=title]', 'Mend <the> gate'); await p.click('#job-form .pr-button:not([data-close])'); await p.waitForFunction(() => document.querySelector('#count').textContent === '11 jobs')
    await p.locator('.job:has-text("Mend <the> gate") [data-action=edit]').click(); await p.fill('#job-form [name=title]', 'Mend the top gate'); await p.keyboard.press('Enter'); await p.waitForSelector('.job:has-text("top gate")'); ok('dialog returns focus', (await focus(p)).startsWith('Edit Mend'), await focus(p))
    await p.locator('.job:has-text("top gate") [data-action=delete]').click(); await p.waitForFunction(() => document.querySelector('#count').textContent === '10 jobs')
    ok('delete hands focus to the same action on a neighbour', await p.evaluate(() => document.activeElement.matches('.job [data-action=delete]')))
    await p.selectOption('#f-state', 'done'); ok('done list', (await text(p, '#jobs')).includes('nettles'))

    // Honey shed
    await go(p, 'honey.html'); await p.click('#weigh-go'); ok('harvest errors', (await text(p, '#e-hive')).includes('Choose') && (await text(p, '#e-kg')).includes('Weigh'))
    await p.selectOption('#weigh [name=hive]', 'curlew'); await p.fill('[name=kg]', '99'); await p.click('#weigh-go'); ok('weight limit', (await text(p, '#e-kg')).includes('60'))
    await p.fill('[name=kg]', '8,5'); await p.click('#weigh-go'); await p.waitForFunction(() => document.querySelector('#log tfoot').textContent.includes('50.0')); ok('jars on the shelf', await p.locator('.bay:has-text("Curlew") svg').count() === 5)
    await p.locator('#log tr:has-text("Curlew") button:has-text("Edit")').click(); await p.fill('[name=kg]', '10'); await p.click('#weigh-go'); await p.waitForFunction(() => document.querySelector('#log tfoot').textContent.includes('51.5'))
    if (process.env.SHOTS) { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(3600); await p.screenshot({ path: shots + '/honey-desktop.png' }) }
    await p.focus('#t-shelf'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); ok('tabs by keyboard', await p.isVisible('#slots') && /tab=extractor/.test(p.url()))
    await p.reload(); ok('tab survives refresh', await p.isVisible('#slots'))
    await p.locator('#slots button[data-state=taken]').first().click({ force: true }); ok('taken slot does not open', !(await p.locator('#book').isVisible()))
    await p.locator('#slots button[data-state=free]').nth(1).click(); ok('name is remembered', await p.inputValue('#book [name=name]') === 'Odile Fenn')
    await p.fill('#book [name=name]', ' '); await p.keyboard.press('Enter'); ok('booking needs a name', (await text(p, '#e-name')).includes('name')); await p.fill('#book [name=name]', 'Odile Fenn'); await p.keyboard.press('Enter')
    await p.waitForSelector('#mine .pr-list-item'); await go(p, 'index.html'); ok('booking and honey reach the moor', /afternoon/.test(await text(p, '#stats')) && /51\.5/.test(await text(p, '#stats')), await text(p, '#stats'))
    await go(p, 'honey.html?tab=labels'); await p.selectOption('#label-form [name=hive]', 'curlew'); await p.fill('[name=words]', 'Up where <it> blows'); await p.check('[name=finish][value=foil]'); await p.check('[name=size][value="454"]')
    ok('foil shows', await p.locator('.jar-label').evaluate((e) => getComputedStyle(e).backgroundImage.includes('gradient'))); ok('label preview', /Curlew/.test(await text(p, '#sheet')) && /<it>/.test(await text(p, '#sheet'))); ok('jar count', (await text(p, '#yield')).includes('22 jars'), await text(p, '#yield')); await p.waitForTimeout(300); await p.reload(); ok('label survives refresh', /Curlew/.test(await text(p, '#sheet')) && await p.isChecked('[name=finish][value=foil]'))
    await p.emulateMedia({ media: 'print' }); ok('print shows only the label', await p.isVisible('#sheet') && !(await p.isVisible('.top')) && !(await p.isVisible('#label-form'))); await p.emulateMedia({ media: 'screen' })

    // Field signs, and pins on the inspection
    await go(p, 'guide.html'); await p.fill('#q', 'smell'); ok('sign search', (await text(p, '#count')).startsWith('1 of')); await p.fill('#q', ''); await p.selectOption('#f-where', 'Entrance'); ok('sign filter', (await text(p, '#count')).startsWith('4 of'))
    await p.click('[data-id=wasps] .pr-favorite'); await p.waitForTimeout(200); await p.click('[data-id=wasps] h2 a'); await p.waitForSelector('#sign[open]'); ok('sign knows where it was seen', (await text(p, '#sign')).includes('Bracken'))
    await p.goBack(); await p.waitForSelector('#sign[open]', { state: 'detached' }).catch(() => {}); ok('Back closes the card', !(await p.locator('#sign').isVisible())); ok('filter is still there', await p.inputValue('#f-where') === 'Entrance')
    await go(p, 'guide.html#cups'); ok('deep link opens', await p.locator('#sign').isVisible()); await p.keyboard.press('Escape'); await p.waitForTimeout(100); ok('Escape clears the hash', !p.url().includes('#'))
    await p.check('#f-pins'); ok('pinned only', (await text(p, '#count')).startsWith('3 of')); await go(p, 'inspect.html?hive=ling'); ok('pins beside the inspection', (await text(p, '#pocket')).includes('Wasps at the door'))

    // Two tabs
    await go(p, 'jobs.html'); const p2 = await ctx.newPage(); await go(p2, 'jobs.html'); const before = Number(await text(p2, '#badge'))
    await p.locator('.job input').first().click(); await p2.waitForFunction((n) => Number(document.querySelector('#badge').textContent) === n - 1, before, { timeout: 4000 }); ok('other tab follows', true)
    await p2.locator('.job input').first().click(); await p.waitForFunction((n) => Number(document.querySelector('#badge').textContent) === n - 2, before, { timeout: 4000 }); ok('and back again', !(await p.isVisible('#save-warning'))); await p2.close()

    // Bad addresses and starting over
    await go(p, 'hive.html?id=nope'); ok('unknown hive', await p.isVisible('#missing') && !(await p.isVisible('#card'))); await go(p, 'inspect.html'); ok('inspection without a hive', await p.isVisible('#missing') && !(await p.isVisible('#walk')))
    await p.click('#start-over'); await p.click('[data-reset]'); await p.waitForFunction(() => document.querySelector('#badge').textContent === '8'); ok('start over', true); await ctx.close()

    // Damaged and refused storage
    ctx = await open(); await ctx.addInitScript(() => { if (location.protocol === 'http:' && !sessionStorage.once) { localStorage.setItem('heather-hives.club', '{"jobs":7}'); sessionStorage.once = 1 } }); p = await ctx.newPage(); await go(p, 'index.html'); ok('damaged save is explained', (await text(p, '#save-warning')).includes('could not be read')); await p.click('#save-warning button'); await p.waitForTimeout(200); ok('and can be repaired', !(await p.isVisible('#save-warning'))); await ctx.close()
    ctx = await open(); await ctx.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') } }); p = await ctx.newPage(); await go(p, 'jobs.html'); await p.locator('.job input').first().click(); await p.waitForTimeout(300); ok('refused save is explained', (await text(p, '#save-warning')).includes('will not save')); await ctx.close()

    // Every page at many widths: no sideways scroll, boards arranged, targets big enough
    ctx = await open({ hasTouch: true }); p = await ctx.newPage()
    const all = ['index.html', 'hive.html?id=bell', 'inspect.html?hive=gorse', 'jobs.html', 'honey.html', 'honey.html?tab=extractor', 'honey.html?tab=labels', 'guide.html', 'guide.html#cups']
    for (const w of [320, 360, 390, 480, 600, 768, 799, 800, 1024, 1280]) for (const u of all) {
      await p.setViewportSize({ width: w, height: 844 }); await go(p, u); await p.waitForTimeout(120)
      const r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, fall: [...document.querySelectorAll('.pr-composition')].map((b) => b.dataset.fallback).filter(Boolean), small: [...document.querySelectorAll('main :is(button, .pr-anchor, input:not([type=range]), select)')].filter((e) => { const b = (e.closest('label') || e).getBoundingClientRect(); return b.width && (b.height < 43.5 || b.width < 43.5) }).map((e) => e.outerHTML.slice(0, 80)) }))
      ok(`${u} at ${w}: no sideways scroll`, r.over <= 0, r.over); ok(`${u} at ${w}: board arranged`, !r.fall.length, r.fall); ok(`${u} at ${w}: touch targets`, !r.small.length, r.small.slice(0, 2))
    }
    await p.setViewportSize({ width: 390, height: 844 }); await go(p, 'index.html'); await p.waitForTimeout(300); if (process.env.SHOTS) await p.screenshot({ path: shots + '/home-phone.png' }); await ctx.close()

    // Reserved space: the board has its height before scripts arrive, and nothing jumps when they do
    slow = 900
    for (const [w, h] of [[390, 844], [600, 900], [1280, 860]]) for (const [u, q] of [['index.html', '#moor'], ['hive.html?id=bell', '#cut']]) {
      ctx = await open({ viewport: { width: w, height: h } }); await plainFonts(ctx); await ctx.addInitScript(() => { window.cls = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.cls += e.value))).observe({ type: 'layout-shift', buffered: true }) }); p = await ctx.newPage(); await p.goto(web.url + u, { waitUntil: 'commit' }); await p.waitForSelector(q); await p.waitForTimeout(350)
      const a = await p.locator(q).evaluate((b) => [b.offsetHeight, b.scrollHeight - b.clientHeight, b.hasAttribute('data-arranged')]); await p.waitForSelector(q + '[data-arranged]'); await p.waitForTimeout(300); const b = await p.locator(q).evaluate((x) => x.offsetHeight), cls = await p.evaluate(() => window.cls)
      ok(`${u} at ${w}: height reserved before scripts`, !a[2] && Math.abs(a[0] - b) <= 2 && a[1] <= 0, [a, b]); ok(`${u} at ${w}: layout shift under 0.1`, cls < 0.1, cls); console.log('  shift', u, w, cls.toFixed(4)); await ctx.close()
    }
    slow = 0
    ctx = await open({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } }); p = await ctx.newPage(); await p.goto(web.url + 'index.html'); ok('without scripts every hive link is on screen', await p.locator('#moor .spot').evaluateAll((l) => l.every((e) => { const a = e.getBoundingClientRect(), b = e.parentElement.getBoundingClientRect(); return a.width && a.bottom <= b.bottom + 1 })).catch(() => false)); await ctx.close()

    // Motion and keyboard on the board
    ctx = await open(); p = await ctx.newPage(); await go(p, 'index.html'); const moving = () => p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)
    ok('bees move', (await moving()) > 0); await p.click('#still'); ok('and can be paused', await p.evaluate(() => [...document.querySelectorAll('.swarm svg')].every((b) => b.getAnimations().every((a) => a.playState === 'paused')))); await ctx.close()
    ctx = await open({ reducedMotion: 'reduce' }); p = await ctx.newPage(); await go(p, 'index.html'); ok('reduced motion is still', (await moving()) === 0 && !(await p.isVisible('#still')))
    await p.keyboard.press('Tab'); ok('skip link comes first', (await focus(p)) === 'Skip to the page'); await p.keyboard.press('Enter'); const order = []; for (let i = 0; i < 8; i++) { await p.keyboard.press('Tab'); order.push(await p.evaluate(() => document.activeElement.querySelector('b')?.textContent || document.activeElement.id)) } ok('hives follow the path by Tab', order.join() === 'plain,Honey shed,Ling,Bell,Bilberry,Gorse,Bracken,Curlew', order)
    ok('focused hive has a ring', await p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== 'none')); await p.keyboard.press('Enter'); await p.waitForURL(/id=curlew/); await ctx.close()
  } catch (e) { fails.push('Stopped: ' + e.message); console.log(e) }
  // Two pages test missing records on purpose; none of them should log.
  ok('console is quiet', !noise.length, noise.slice(0, 5)); ok('nothing remote', !remote.length, remote.slice(0, 3))
  await browser.close(); web.close()
  console.log(`${passed} passed, ${fails.length} failed`); process.exit(fails.length ? 1 : 0)
})()
