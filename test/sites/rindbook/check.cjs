// Drives the built site in Chromium. Exits 1 if anything fails.  node check.cjs [--shots]
const http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process')
const { chromium } = require('playwright')
const root = path.join(__dirname, 'site'), shots = path.join(__dirname, 'shots')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' }
let failed = 0, passed = 0
const ok = (v, name, extra = '') => { v ? passed++ : (failed++, console.log('FAIL', name, extra)) }
;(async () => {
  // Served from a subfolder to prove the asset paths are relative.
  const server = http.createServer((q, r) => {
    const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/a\/b\//, '').replace(/^\/$/, '') || 'index.html')
    if (!q.url.startsWith('/a/b/') || !fs.existsSync(f)) { r.writeHead(404); return r.end() }
    r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r)
  })
  await new Promise((d) => server.listen(0, '127.0.0.1', d))
  const url = `http://127.0.0.1:${server.address().port}/a/b/`
  const browser = await chromium.launch()
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true })
    const p = await ctx.newPage()
    p.setDefaultTimeout(6000)
    const errors = []
    const listen = (pg) => { pg.on('console', (m) => ['error', 'warning'].includes(m.type()) && errors.push(m.text())); pg.on('pageerror', (e) => errors.push(String(e))); pg.on('request', (r) => { if (!r.url().startsWith(url) && !/^(data|blob):/.test(r.url())) errors.push('remote ' + r.url()) }) }
    listen(p)
    const go = async (h) => { await p.goto(url + '#' + h); await p.waitForTimeout(80) }
    const h1 = () => p.locator('[data-page]:not([hidden]) h1').innerText()
    // A queued saveAsync() can take a second to land (see FEEDBACK.md), so give it that long.
    const book = () => p.waitForTimeout(1150).then(() => p.evaluate(() => JSON.parse(localStorage.getItem('rindbook-v1'))))
    const saved = () => p.waitForTimeout(150)
    const act = (a) => p.locator(`[data-page]:not([hidden]) [data-act="${a}"]`)

    // Today: turn a cave, undo, turn again, survive a reload.
    await p.goto(url); await p.waitForTimeout(200)
    const due0 = parseInt(await h1())
    ok(due0 > 5, 'wheels due at start', await h1())
    await act('turn-cave').first().click(); await saved()
    const due1 = parseInt(await h1())
    ok(due1 < due0, 'turning lowers the count')
    ok((await p.evaluate(() => document.activeElement.textContent)) !== '', 'focus is kept after redraw')
    await p.getByRole('button', { name: 'Undo' }).click(); await saved()
    ok(parseInt(await h1()) === due0, 'undo restores the count')
    await act('turn-cave').first().click(); await saved(); await p.reload(); await p.waitForTimeout(200)
    ok(parseInt(await h1()) === due1, 'turns survive a reload')
    // Arrow keys on the shelves.
    await p.locator('[data-shelves]').first().locator('button').first().focus()
    await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown')
    ok((await p.evaluate(() => document.activeElement.dataset.key)) === 'north-7', 'arrow keys walk the shelf')
    await p.locator('.spot[data-id]').first().click(); await p.waitForTimeout(100)
    ok(/#wheel\//.test(p.url()), 'a shelf wheel opens its page')
    await p.goBack(); await p.waitForTimeout(100); ok(/to turn|turned/.test(await h1()), 'Back returns to Today')

    // Ledger: filters, search, sort, totals, URL, Back, reload.
    await p.locator('.pr-nav a', { hasText: 'Ledger' }).click(); await p.waitForTimeout(100)
    const rows = p.locator('#ledger-table tbody tr')
    const allRows = await rows.count(); ok(allRows > 45, 'ledger rows', allRows)
    await p.locator('[name=cheese]').first().selectOption('Blue Hush')
    const hush = await rows.count(); ok(hush > 3 && hush < allRows, 'filter by cheese')
    ok((await p.locator('#ledger-table tfoot').innerText()).includes(hush + ' wheels'), 'totals follow the filter')
    await p.getByRole('button', { name: 'Lost' }).click(); await p.getByRole('button', { name: 'Lost' }).click()
    const lost = await rows.evaluateAll((r) => r.map((x) => +x.cells[6].dataset.sortValue))
    ok(lost.every((v, i) => !i || lost[i - 1] >= v), 'sorted by loss, descending')
    ok(p.url().includes('by=lost&dir=desc') && p.url().includes('cheese=Blue+Hush'), 'filters and sort are in the address', p.url())
    await p.reload(); await p.waitForTimeout(200)
    ok((await rows.count()) === hush && (await p.locator('th[aria-sort=descending]').innerText()).includes('Lost'), 'filters and sort survive a reload')
    ok((await p.locator('.pr-nav [aria-current]').innerText()) === 'Ledger', 'nav marks the filtered ledger')
    await rows.first().locator('a').click(); await p.waitForTimeout(100); await p.goBack(); await p.waitForTimeout(100)
    ok((await rows.count()) === hush, 'Back restores the filtered ledger')
    await p.locator('[name=search]').fill('zzzz'); ok(await p.locator('#ledger-empty').isVisible(), 'empty state')
    await act('clear-filters').click(); ok((await rows.count()) === allRows, 'clear shows every wheel')
    const [dl] = await Promise.all([p.waitForEvent('download'), act('csv').click()])
    ok(fs.readFileSync(await dl.path(), 'utf8').split('\r\n').length === allRows + 1, 'CSV has every shown row')

    // Selection to order.
    await go('ledger?stage=Ready'); const pick = p.locator('#ledger-table tbody [data-pick]')
    await pick.nth(0).check(); await pick.nth(1).check()
    ok((await p.locator('#picked').innerText()).includes('2 wheels'), 'selection totals')
    await act('order-picked').click(); await p.waitForTimeout(150)
    ok((await h1()) === 'New order', 'selection opens the order'); ok((await p.locator('#order-lines tbody tr').count()) === 2, 'both wheels in the order')
    await p.locator('#order-ready button').first().click(); await saved()
    ok((await p.locator('#order-lines tbody tr').count()) === 3, 'add from the ready list')
    await p.getByRole('button', { name: 'Pack this order' }).click()
    ok((await p.locator('#order-errors li').count()) === 2, 'order validation lists shop and date')
    await p.locator('#order-errors button').first().click(); ok((await p.evaluate(() => document.activeElement.id)) === 'order-shop', 'summary moves to the field')
    await p.locator('#order-shop').selectOption('Hob & Thistle'); await p.locator('#order-discount').fill('10')
    const ids = (await book()).draft.wheels
    const price = p.locator('[data-price]').first(); await price.fill('abc'); ok((await price.getAttribute('aria-invalid')) === 'true', 'bad price is flagged')
    await price.fill('40'); await saved(); await p.reload(); await p.waitForTimeout(200)
    ok((await p.locator('#order-shop').inputValue()) === 'Hob & Thistle' && (await p.locator('[data-price]').first().inputValue()) === '40', 'draft survives a reload')
    await p.locator('#order-date').fill('2020-01-01'); await p.getByRole('button', { name: 'Pack this order' }).click()
    ok((await p.locator('#order-date-error').innerText()).includes('today'), 'past date refused')
    const tomorrow = await p.evaluate(() => { const d = new Date(Date.now() + 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') })
    await p.locator('#order-date').fill(tomorrow)
    const total = await p.locator('#order-lines tfoot tr').last().innerText()
    await p.getByRole('button', { name: 'Pack this order' }).click(); await p.waitForTimeout(250)
    ok((await h1()) === 'Order 1043', 'order confirmed'); ok((await p.locator('#view-order tfoot tr').last().innerText()).replace(/\s+/g, '') === total.replace(/\s+/g, ''), 'confirmed total matches the draft')
    // Recompute the money independently.
    const o = (await book()).orders.find((x) => x.id === 1043), r = (n) => Math.round((n + 1e-9) * 100) / 100
    const goods = r(o.lines.reduce((n, l) => n + r(l.kg * l.price), 0)), kg = o.lines.reduce((n, l) => n + l.kg, 0)
    ok(total.replace(/[^\d.]/g, '') === r(goods - r(goods * 0.1) + Math.ceil(kg / 20) * 6.5).toFixed(2), 'total is right', total)
    await go('wheel/' + ids[0]); ok((await p.locator('#view-wheel').innerText()).includes('Reserved'), 'wheel shows as reserved')
    await go('order/1043'); await act('send').click(); await saved()
    await go('ledger?stage=Sent'); ok((await p.locator('#ledger-table').innerText()).includes(ids[0]), 'sent wheel leaves the caves')
    await go('orders'); await act('x').count(); await p.locator('#orders-table').getByRole('button', { name: 'Total' }).click()
    const tot = await p.locator('#orders-table tbody tr').evaluateAll((x) => x.map((y) => +y.cells[6].dataset.sortValue)); ok(tot.length === 4 && tot.every((v, i) => !i || tot[i - 1] <= v), 'orders sort by total')
    await go('order/1042'); await act('cancel-order').click(); await saved(); ok((await h1()) === 'Orders' && !(await book()).orders.some((x) => x.id === 1042), 'order cancelled')
    await p.getByRole('button', { name: 'Undo' }).click(); await saved(); ok((await h1()) === 'Order 1042', 'cancel undone')

    // Weigh-in: errors, warnings, draft, save, and it reaches the wheel page.
    await go('weigh/crypt'); const inputs = p.locator('[data-weigh]'); const wid = await inputs.first().getAttribute('data-weigh')
    const last = (await book()).wheels.find((w) => w.id === wid).weights.at(-1).kg
    await inputs.nth(0).fill('99'); ok((await p.locator(`#weigh-${wid}-out`).innerText()).includes('Heavier'), 'heavier is refused')
    await p.getByRole('button', { name: 'Save weights' }).click(); ok((await p.evaluate(() => document.activeElement.dataset.weigh)) === wid, 'focus goes to the bad weight')
    await inputs.nth(0).fill((last * 0.8).toFixed(2)); ok((await p.locator(`#weigh-${wid}-out`).innerText()).includes('Check the scales'), 'big drop warns')
    const fresh = (last * 0.98).toFixed(2); await inputs.nth(0).fill(fresh); await p.keyboard.press('Enter')
    ok((await p.evaluate(() => document.activeElement.dataset.weigh)) !== wid, 'Enter moves down')
    await saved(); await p.reload(); await p.waitForTimeout(200); ok((await inputs.first().inputValue()) === fresh, 'half-finished round survives a reload')
    await p.getByRole('button', { name: 'Save weights' }).click(); await saved()
    await go('wheel/' + wid); ok((await p.locator('#view-wheel dl').innerText()).includes(fresh), 'new weight is on the wheel page')

    // Wheel page: edit, note, hold, remove, undo.
    await act('edit').click(); await p.locator('#edit-kg').fill('0'); await p.getByRole('button', { name: 'Save changes' }).click()
    ok(await p.locator('#edit-kg-error').innerText(), 'edit validates'); await p.keyboard.press('Escape'); ok(!(await p.locator('#edit dialog').isVisible()), 'Escape closes the dialog')
    ok((await p.evaluate(() => document.activeElement.dataset.act)) === 'edit', 'focus returns to Edit')
    await act('edit').click(); await p.locator('#edit-form [name=cave]').selectOption('north'); await p.getByRole('button', { name: 'Save changes' }).click(); await saved()
    ok((await p.locator('#view-wheel dl').innerText()).includes('North Vault'), 'wheel moved')
    await p.getByRole('button', { name: 'Add note' }).click(); ok(await p.locator('#note-text-error').innerText(), 'empty note refused')
    await p.locator('#note-text').fill('Lovely <b>rind</b>'); await p.getByRole('button', { name: 'Add note' }).click(); await saved()
    ok((await p.locator('#view-wheel').innerText()).includes('<b>rind</b>'), 'note is added and escaped')
    await act('remove').click(); await saved(); ok(!(await book()).wheels.some((w) => w.id === wid), 'wheel removed')
    await p.getByRole('button', { name: 'Undo' }).click(); await saved(); ok((await h1()).includes(wid), 'removal undone')

    // Add wheels.
    await go('make?cave=long'); ok((await p.locator('#make-cave').inputValue()) === 'long', 'cave carried over from the shelf')
    await p.locator('#make-count').fill('40'); await p.getByRole('button', { name: 'Put them' }).click(); ok(await p.locator('#make-errors').isVisible(), 'make validates')
    await p.locator('.pr-choice', { hasText: 'Goatsgate' }).click(); await p.locator('#make-count').fill('2'); const before = (await book()).wheels.length
    await p.getByRole('button', { name: 'Put them' }).click(); await saved()
    ok((await book()).wheels.length === before + 2 && (await h1()) === 'Ledger', 'two wheels added'); ok((await rows.first().innerText()).includes('0 days'), 'newest first')

    // Yield tabs, journal paging and filter.
    await go('yield?tab=journal'); ok(await p.locator('#journal').isVisible(), 'tab from the address'); ok((await p.locator('#journal').innerText()).includes('2 wheels of Goatsgate'), 'journal has the new batch')
    const first = await p.locator('#journal tbody').innerText(); await p.getByRole('button', { name: 'Older' }).click(); ok((await p.locator('#journal tbody').innerText()) !== first && p.url().includes('page=2'), 'journal pages')
    await p.reload(); await p.waitForTimeout(200); ok((await p.locator('#journal [aria-current]').innerText()) === '2', 'journal page survives a reload')
    await p.locator('#journal-kind').selectOption('Order'); ok(!(await p.locator('#journal tbody').innerText()).includes('Turned'), 'journal filter')
    await p.locator('#tab-journal').focus(); await p.keyboard.press('Home'); ok(await p.locator('#by-cheese').isVisible(), 'tabs work from the keyboard')

    // Finder, theme, unknown pages, second tab, damaged save, reset.
    await p.keyboard.press('Control+k'); await p.keyboard.type(wid); await p.keyboard.press('Enter'); await p.waitForTimeout(100); ok(p.url().endsWith(wid), 'finder opens a wheel')
    await p.locator('#theme').click(); await saved(); await p.reload(); await p.waitForTimeout(150); ok((await p.evaluate(() => document.body.dataset.playroom)) === 'midnight', 'Midnight survives a reload'); await p.locator('#theme').click(); await saved()
    await go('nonsense'); ok((await h1()).includes('Nothing'), 'unknown page'); await go('wheel/X-1'); ok((await h1()).includes('No such'), 'unknown wheel')
    await go('today'); const two = await ctx.newPage(); listen(two); await two.goto(url + '#today'); await two.waitForTimeout(200)
    await two.locator('[data-page=today] [data-act="turn-cave"]:not([disabled])').first().click(); await two.waitForTimeout(300)
    ok((await h1()) === (await two.locator('#view-today h1').innerText()), 'a second tab stays in step'); await two.close()
    await p.locator('[data-act="ask-reset"]').click(); await p.locator('[data-act="reset"]').click(); await saved(); ok(parseInt(await h1()) === due0, 'sample stock restored')
    ok(!errors.length, 'no console errors, warnings or remote requests', errors.join(' | '))

    const spots = (await book()).wheels.filter((w) => !w.sent).map((w) => w.cave + w.spot); ok(new Set(spots).size === spots.length && !spots.some((x) => x.includes('undefined')), 'one wheel per spot')
    // Every page at both sizes and in both themes: no sideways scroll, no unnamed controls, readable contrast.
    const one = (await book()).wheels.find((w) => w.weights.length > 5 && !w.order).id
    await p.evaluate((ids) => { const b = JSON.parse(localStorage.getItem('rindbook-v1')); b.draft.wheels = b.wheels.filter((w) => w.id !== ids && !w.order && !w.hold && (Date.now() - new Date(w.made)) / 864e5 > 280).slice(0, 2).map((w) => w.id); localStorage.setItem('rindbook-v1', JSON.stringify(b)) }, one)
    const views = { home: 'today', ledger: 'ledger', weigh: 'weigh/north', orders: 'orders', build: 'build', order: 'order/1042', yield: 'yield', caves: 'yield?tab=cave', journal: 'yield?tab=journal', make: 'make', wheel: 'wheel/' + one, lost: 'nope' }
    const html = fs.mkdtempSync(path.join(__dirname, '.render-')), all = process.argv.includes('--shots') ? path.join(__dirname, '.look') : null
    if (all) fs.mkdirSync(all, { recursive: true })
    for (const theme of ['day', 'cave']) for (const [size, width, height] of [['desktop', 1280, 800], ['phone', 390, 844], ['small', 320, 640]]) {
      const c = await browser.newContext({ viewport: { width, height }, hasTouch: size !== 'desktop', isMobile: size !== 'desktop', reducedMotion: 'reduce', storageState: await ctx.storageState() })
      const q = await c.newPage(); listen(q)
      await q.addInitScript((t) => { if (location.protocol === 'about:') return; const b = JSON.parse(localStorage.getItem('rindbook-v1')); b.theme = t; localStorage.setItem('rindbook-v1', JSON.stringify(b)) }, theme)
      for (const [name, h] of Object.entries(views)) {
        await q.goto('about:blank'); await q.goto(url + '#' + h); await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(180)
        const bad = await q.evaluate((width) => {
          const out = []
          const de = document.documentElement
          if (de.scrollWidth > width) out.push(`page is ${de.scrollWidth} wide`)
          const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
          const rgb = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data] }
          const lum = ([r, g, b]) => { const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
          const back = (el) => { for (; el; el = el.parentElement) { const s = getComputedStyle(el), c = rgb(s.backgroundColor); if (c[3] > 250) return c; const g = s.backgroundImage.match(/(?:color|rgba?|oklab)\([^()]*\)/g); if (g) { const x = rgb(g.at(-1)); if (x[3] > 250) return x } } return [255, 255, 255] }
          for (const el of document.querySelectorAll('body *')) {
            if (!el.checkVisibility({ visibilityProperty: true }) || el.closest('svg, [disabled], .sr-only, script')) continue
            if ([...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && getComputedStyle(el).clip !== 'rect(0px, 0px, 0px, 0px)') {
              const s = getComputedStyle(el), a = lum(rgb(s.color)), b = lum(back(el)), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
              if (k < (parseFloat(s.fontSize) >= 24 ? 3 : 4.5)) out.push(`contrast ${k.toFixed(1)} "${el.textContent.trim().slice(0, 24)}"`)
              const r = el.getBoundingClientRect()
              if (el.scrollWidth > el.clientWidth + 1 && ['hidden', 'clip'].includes(s.overflowX) && r.width) out.push('cut off: ' + el.textContent.trim().slice(0, 30))
            }
            if (el.matches('a, button, input, select, textarea') && !(el.ariaLabel || el.textContent.trim() || el.labels?.length)) out.push('no name: ' + el.outerHTML.slice(0, 60))
          }
          // Money totals must not hide behind a sideways scroll on a 390px phone.
          if (width === 390) for (const f of document.querySelectorAll('#order-lines tfoot td, #view-order tfoot td')) if (f.checkVisibility() && f.getBoundingClientRect().right > width) out.push('total off screen')
          if (/NaN|undefined|null/.test(document.body.innerText)) out.push('broken value')
          return [...new Set(out)]
        }, width)
        ok(!bad.length, `${theme} ${size} ${name}`, bad.slice(0, 6).join('; '))
        if (all && size !== 'small') await q.screenshot({ path: path.join(all, `${theme}-${size}-${name}.png`), fullPage: true })
        if (all && theme === 'day' && size === 'desktop' && ['home', 'ledger', 'wheel'].includes(name)) await q.screenshot({ path: path.join(shots, `${name}-desktop.png`) })
        if (all && theme === 'day' && size === 'phone' && name === 'home') await q.screenshot({ path: path.join(shots, 'home-phone.png') })
        if (theme === 'day' && size === 'desktop') fs.writeFileSync(path.join(html, name + '.html'), (await q.content()).replace(/<link[^>]*stylesheet[^>]*>/g, '').replace('</head>', '<style>@import "tailwindcss"; @import "playroom-theme"; @import "playroom-theme/elements.css"; @import "playroom-theme/studio.css"; @import "playroom-theme/collection.css";</style></head>').replace(/<script type="module"[^>]*><\/script>/, ''))
      }
      await c.close()
    }
    ok(!errors.length, 'still no console errors', errors.join(' | '))

    // Playroom's own checker: the sources, then the markup TypeScript wrote.
    const bin = path.join(__dirname, 'node_modules/.bin/playroom')
    for (const args of [['index.html', 'src'], fs.readdirSync(html).map((f) => path.basename(html) + '/' + f)]) try { execFileSync(bin, ['check', ...args], { cwd: __dirname, stdio: 'pipe' }); passed++ } catch (e) { ok(false, 'playroom check ' + args[0], '\n' + String(e.stderr).slice(0, 1500)) }
    fs.rmSync(html, { recursive: true })
  } catch (e) { failed++; console.log('FAIL', e.stack) } finally { await browser.close(); server.close() }
  console.log(`${passed} passed, ${failed} failed`)
  process.exit(failed ? 1 : 0)
})()
