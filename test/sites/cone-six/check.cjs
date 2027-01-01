// node check.cjs            checks site/ from a nested path
// URL=http://... node check.cjs   checks a running dev server, where StrictMode doubles effects
const { chromium } = require('playwright'), serve = require('./serve.cjs'), assert = require('assert'), fs = require('fs')
const NOW = new Date(2026, 11, 28, 10) // Monday 28 December
;(async () => {
  const s = process.env.URL ? { url: process.env.URL, close() {} } : await serve(__dirname + '/site')
  const browser = await chromium.launch()
  const problems = []
  let step = 'start', n = 0
  const ok = (value, text) => { n++; assert.ok(value, text) }
  const is = (a, b, text) => { n++; assert.deepStrictEqual(a, b, text) }
  try {
    const open = async (options) => {
      const c = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options })
      c.on('page', (p) => {
        p.setDefaultTimeout(5000)
        p.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(step + ': ' + m.text()))
        p.on('pageerror', (e) => problems.push(step + ': ' + e.message))
        p.on('request', (r) => !r.url().startsWith(new URL(s.url).origin) && !r.url().startsWith('data:') && problems.push('remote request ' + r.url()))
        p.on('response', (r) => r.status() >= 400 && problems.push('missing ' + r.url()))
      })
      const p = await c.newPage()
      await p.clock.setFixedTime(NOW)
      return p
    }
    const p = await open()
    const status = () => p.locator('main > div [role=status], main [role=status]').first().textContent()
    const names = (sel) => p.locator(sel).allTextContents()
    const data = () => p.evaluate(() => JSON.parse(localStorage.getItem('cone-six-club')))
    const h1 = (text) => p.locator('h1', { hasText: text }).waitFor()
    const toast = (text) => p.locator('.pr-toast', { hasText: text }).first().waitFor()

    step = 'home'
    await p.goto(s.url)
    await h1('Clay in')
    is(await p.locator('.bench-row').count(), 2)
    await p.getByRole('button', { name: 'Collect', exact: true }).click()
    await toast('Collected')
    is(await p.locator('.bench-row').count(), 3, 'collected bowl joins the bench')
    is((await data()).pots.find((x) => x.id === 's1').stage, 2)

    step = 'glaze wall'
    await p.getByRole('link', { name: 'Glazes', exact: true }).click()
    await h1('The glaze wall')
    ok(await p.evaluate(() => document.activeElement.localName === 'h1'), 'new view takes focus')
    is(await p.locator('.glaze').count(), 24)
    await p.getByLabel('Colour').selectOption('Blue')
    await p.getByLabel('Surface').selectOption('Gloss')
    is((await names('.glaze h2')).sort(), ['Harbour Blue', 'Loch Float', 'Willow Wash'])
    ok(p.url().includes('family=Blue') && p.url().includes('surface=Gloss'), 'filters are in the address')
    await p.reload()
    await h1('The glaze wall')
    is(await p.locator('.glaze').count(), 3, 'filters survive a reload')
    is(await status(), '3 of 24 glazes')
    await p.getByLabel('Sort').selectOption('-movement')
    is((await names('.glaze h2'))[0], 'Loch Float')

    step = 'favourites through a redraw'
    const star = p.getByRole('button', { name: 'Keep Loch Float on my shelf' })
    await star.focus()
    await p.keyboard.press('Enter')
    await toast('Loch Float is on your shelf')
    is(await star.getAttribute('aria-pressed'), 'true')
    ok(await star.evaluate((b) => b === document.activeElement), 'focus stays on the star after redraw')
    await p.getByLabel(/My shelf/).check()
    is((await names('.glaze h2')).sort(), ['Harbour Blue', 'Loch Float'], 'the catalog sees the new saved set')
    await p.reload()
    await star.focus()
    is(await star.getAttribute('aria-pressed'), 'true', 'the favorite survived remount')
    ok(await p.getByLabel(/My shelf/).isChecked(), 'restore the saved filter from the URL')
    await p.keyboard.press('Enter')
    await p.waitForFunction(() => document.querySelectorAll('.glaze').length === 1)
    ok(await p.evaluate(() => document.activeElement.matches('.glaze [data-action=keep]')), 'removal focuses the remaining favorite')
    await p.getByRole('button', { name: 'Clear' }).click()
    await p.waitForFunction(() => document.querySelectorAll('.glaze').length === 24)
    ok(!p.url().includes('?'), 'clearing empties the address: ' + p.url())
    await p.getByLabel('Search').fill('zebra')
    await p.getByText('No glaze matches all of that').waitFor()
    await p.getByLabel('Search').fill('')
    await p.getByLabel('Food safe').check()
    is(await p.locator('.glaze').count(), 20)
    await p.getByRole('link', { name: 'Pond Celadon' }).click()

    step = 'glaze detail'
    await h1('Pond Celadon')
    await p.goBack()
    await h1('The glaze wall')
    is(await p.locator('.glaze').count(), 20, 'Back restores the filter')
    await p.goForward()
    await h1('Pond Celadon')
    await p.getByRole('button', { name: 'Dark iron' }).click()
    await p.getByText('Shown on dark iron').waitFor()
    is(await p.getByRole('button', { name: 'Dark iron' }).getAttribute('aria-pressed'), 'true')
    const keep = p.getByRole('button', { name: 'Keep Pond Celadon on my shelf' })
    await keep.click(); await toast('is on your shelf'); is(await keep.getAttribute('aria-pressed'), 'true')
    await p.reload(); await h1('Pond Celadon')
    is(await keep.getAttribute('aria-pressed'), 'true')
    await p.getByLabel('Pots ready for glaze').selectOption({ label: 'Fern planter' })
    await p.getByRole('button', { name: 'Glaze it' }).click()
    await toast('Fern planter is glazed in Pond Celadon')
    await p.getByRole('button', { name: 'Undo' }).click()
    is((await data()).pots.find((x) => x.id === 's4').glaze, null, 'undo takes the glaze off')

    step = 'add a pot'
    await p.getByRole('link', { name: 'My pots', exact: true }).click()
    await h1('My pots')
    await p.getByRole('button', { name: 'Add a pot' }).click()
    const dialog = p.locator('dialog[open]')
    await dialog.getByRole('button', { name: 'Add pot' }).click()
    is(await dialog.locator('.pr-error').count(), 3, 'three empty fields are reported')
    ok(await p.evaluate(() => document.activeElement.name === 'name'), 'first problem takes focus')
    await dialog.getByLabel('Name').fill('Soup tureen')
    await dialog.getByLabel('Widest point').fill('99')
    await dialog.getByText('between 2 and 38 cm').waitFor()
    await dialog.getByLabel('Widest point').fill('30')
    await dialog.getByLabel('Height').fill('20')
    await dialog.getByLabel('Shape').selectOption('Jar')
    await dialog.getByText('Takes 6 shelf spaces').waitFor()
    await dialog.getByLabel('Speckled buff').check()
    await dialog.getByRole('button', { name: 'Add pot' }).click()
    await toast('Soup tureen is on your bench')
    is(await p.locator('dialog[open]').count(), 0)
    is(await p.locator('.ware-pot').count(), 7, 'catalog picks up a new items array')

    step = 'pots table'
    await p.getByRole('tab', { name: 'Table' }).click()
    const first = () => p.locator('tbody tr td:first-child').first().textContent()
    await p.getByRole('button', { name: 'Width' }).click()
    is(await first(), 'Morning mug')
    await p.getByRole('button', { name: 'Width' }).click()
    is(await first(), 'Soup tureen')
    await p.getByRole('button', { name: 'Remove Sunday teapot' }).click()
    is(await p.locator('tbody tr').count(), 6)
    await p.getByRole('button', { name: 'Undo' }).click()
    is(await p.locator('tbody tr').count(), 7)
    is(await names('tbody tr td:nth-child(4)'), ['30 cm', '26 cm', '22 cm', '21 cm', '16 cm', '11 cm', '9 cm'], 'sort survives React adding a row')
    await p.locator('[name=stage]').selectOption('2')
    is((await names('tbody tr td:first-child')).sort(), ['Fern planter', 'Porridge bowl'])
    await p.reload(); await h1('My pots')
    is(await p.getByRole('tab', { name: 'Table' }).getAttribute('aria-selected'), 'true', 'chosen view survives a reload')
    await p.getByRole('tab', { name: 'Table' }).focus()
    await p.keyboard.press('ArrowLeft')
    ok(await p.locator('#panel-shelf').isVisible() && !(await p.locator('#panel-table').isVisible()))

    step = 'dry and book a bisque'
    await p.locator('.ware-pot', { hasText: 'Soup tureen' }).click()
    await h1('Soup tureen')
    is(await p.locator('.pr-path [aria-current=step]').textContent(), 'Made')
    await p.getByRole('button', { name: 'Edit details' }).click()
    is(await dialog.getByLabel('Name').inputValue(), 'Soup tureen')
    await dialog.getByLabel('Name').fill('Big soup tureen')
    await dialog.getByRole('button', { name: 'Save changes' }).click()
    await h1('Big soup tureen')
    await p.getByRole('button', { name: 'It is bone dry' }).click()
    is(await p.locator('.pr-path [aria-current=step]').textContent(), 'Bone dry')
    await p.locator('.pr-path button').nth(3).click()
    await p.getByText('Still to come.').waitFor()
    is(await p.locator('.pr-path [aria-current=step]').textContent(), 'Glazed', 'inspecting a later stage')
    await p.getByRole('link', { name: 'Find a bisque firing' }).click()
    await h1('Kiln firings')
    const kinds = await names('.what strong')
    ok(kinds.length > 4 && kinds.every((k) => k === 'Bisque'))
    await p.reload(); await h1('Kiln firings')
    is(await p.getByLabel('Kind of firing').inputValue(), 'bisque')
    const all = kinds.length
    await p.getByLabel('Only with room').check()
    is((await names('.what')).filter((t) => t.includes('Full')).length, 0)
    ok((await names('.what')).length < all, 'a full firing was hidden')
    await p.getByLabel('Only with room').uncheck()

    step = 'a full kiln refuses'
    await p.locator('.firings a', { hasText: 'Full' }).first().click()
    await p.getByLabel(/Big soup tureen/).check()
    await p.getByText('will not fit on any shelf').waitFor()
    ok(await p.getByRole('button', { name: 'Book shelf space' }).isDisabled())
    await p.goBack(); await h1('Kiln firings')

    step = 'booking'
    // Six spaces need one nearly empty shelf, so take the emptiest kiln.
    const rooms = (await names('.what')).map((t) => Number(/(\d+) spaces? left/.exec(t)?.[1] ?? 0))
    await p.locator('.firings a').nth(rooms.indexOf(Math.max(...rooms))).click()
    await p.getByLabel(/Big soup tureen/).check()
    is(await p.locator('form output').textContent(), '£9.00')
    await p.getByRole('button', { name: 'Book shelf space' }).click()
    await dialog.getByRole('button', { name: 'Confirm booking' }).click()
    is(await dialog.locator('.pr-error').count(), 2, 'name and checkbox are required')
    await dialog.getByLabel(/Name for the ticket/).fill('Marnie')
    await dialog.getByRole('button', { name: 'Confirm booking' }).click()
    ok(await p.evaluate(() => document.activeElement.name === 'ready'))
    await dialog.getByLabel('They are completely dry').check()
    await dialog.getByRole('button', { name: 'Confirm booking' }).click()
    await p.locator('.kiln-ticket').waitFor()
    ok((await p.locator('.kiln-ticket').textContent()).includes('Marnie'))
    await p.reload(); await p.locator('.kiln-ticket').waitFor()
    const ticket = p.url()
    const booked = (await data()).bookings.at(-1)
    is([booked.units, booked.fee, booked.name], [6, 9, 'Marnie'])

    step = 'tab, cancel and undo'
    await p.getByRole('link', { name: 'My tab', exact: true }).first().click()
    await h1('My tab')
    is(await p.locator('.totals dd').first().textContent(), '£19.50')
    await p.getByRole('button', { name: 'Fee' }).click()
    is(await names('tbody td:nth-child(5)'), ['£3.00', '£7.50', '£9.00'])
    await p.getByRole('button', { name: 'Cancel booking ' + booked.id }).click()
    is(await p.locator('.totals dd').first().textContent(), '£10.50')
    await p.getByRole('button', { name: 'Undo' }).click()
    is(await p.locator('.totals dd').first().textContent(), '£19.50')

    step = 'the kiln fires and cools'
    const [y, m, d] = booked.firing.slice(-10).split('-').map(Number)
    await p.clock.setFixedTime(new Date(y, m - 1, d + 1, 9))
    await p.goto(s.url + '#/'); await p.reload()
    await p.locator('.collect', { hasText: 'Big soup tureen' }).getByRole('button').click()
    await p.goto(s.url + '#/pots'); await h1('My pots')
    await p.locator('.ware-pot', { hasText: 'Big soup tureen' }).click()
    is(await p.locator('.pr-path [aria-current=step]').textContent(), 'Bisque')

    step = 'glaze picker, inline render'
    await p.getByRole('button', { name: 'Choose a glaze' }).click()
    is(await dialog.locator('.pick').count(), 24)
    await dialog.getByLabel('Search the wall').fill('tenmoku')
    const pick = dialog.locator('.pick').first()
    ok((await pick.textContent()).startsWith('Hare Tenmoku'), 'the name match ranks first')
    await pick.focus(); await p.keyboard.press('Space')
    await dialog.getByText('Goes in a cone 10 firing').waitFor()
    is(await pick.getAttribute('aria-pressed'), 'true', 'inline render() sees the new choice')
    ok(await pick.evaluate((b) => b === document.activeElement), 'focus survives a new node')
    is(await dialog.getByLabel('Search the wall').inputValue(), 'tenmoku', 'the search is kept')
    await dialog.getByLabel('My shelf only').check()
    is(await names('dialog[open] .pick strong'), ['Pond Celadon'])
    await dialog.getByLabel('Search the wall').fill('zebra')
    await dialog.getByText('Nothing on your shelf matches').waitFor()
    await dialog.getByRole('button', { name: 'Glaze it' }).click()
    await toast('is glazed in Hare Tenmoku')
    is(await p.locator('.pr-path [aria-current=step]').textContent(), 'Glazed')
    await p.getByRole('link', { name: 'Find a cone 10 firing' }).click()
    await h1('Kiln firings')
    ok((await names('.what strong')).every((k) => k === 'Cone 10 glaze'), 'the glaze decides the firing')

    step = 'conflicting tabs'
    // Write behind this tab's back, as a tab that saved a moment earlier would.
    const meddle = () => p.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('cone-six-club'))
      d.pots.pop()
      localStorage.setItem('cone-six-club', JSON.stringify(d))
      return d.pots.length
    })
    for (const [button, mine] of [['Keep this one', true], ['Use the other tab', false]]) {
      await p.goto(s.url + '#/pots'); await h1('My pots')
      await p.getByRole('tab', { name: 'Table' }).click()
      const left = await meddle()
      await p.getByRole('button', { name: /^Remove/ }).first().click()
      await p.getByRole('button', { name: button }).click()
      await p.locator('.save').waitFor({ state: 'detached' })
      is((await data()).pots.length, left, 'one pot fewer on either side')
      is(await p.locator('tbody tr').count(), left, mine ? 'kept this tab' : 'took the other tab')
    }

    step = 'finder'
    await p.keyboard.press('Control+k')
    await p.keyboard.type('rhub')
    await p.keyboard.press('Enter')
    await h1('Rhubarb')

    step = 'two tabs'
    const q = await p.context().newPage()
    await q.clock.setFixedTime(new Date(y, m - 1, d + 1, 9))
    await q.goto(s.url + '#/glazes/rhubarb')
    await q.getByRole('button', { name: 'Keep Rhubarb on my shelf' }).click()
    await p.waitForFunction(() => document.querySelector('.pr-favorite').getAttribute('aria-pressed') === 'true')
    await q.close()

    step = 'missing pages'
    for (const bad of ['#/pots/nope', '#/glazes/nope', '#/kiln/bisque-2020-01-01', '#/ticket/x', '#/what', '#/pots/%E0']) {
      await p.goto(s.url + bad)
      await p.getByText(/We cannot find that/).waitFor()
    }
    await p.goto(ticket); await p.locator('.kiln-ticket', { hasText: 'Collected' }).waitFor()

    step = 'empty states'
    await p.goto(s.url + '#/tab')
    await p.getByRole('button', { name: 'Start with an empty bench' }).click()
    await dialog.getByRole('button', { name: 'Clear everything' }).click()
    await p.getByText('No kiln bookings').waitFor()
    await p.goto(s.url + '#/pots'); await p.getByText('Nothing on your bench').waitFor()
    await p.getByRole('button', { name: 'Add a pot' }).click()
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await p.goto(s.url + '#/glazes?shelf=1'); await p.getByText('Your shelf is empty').waitFor()
    await p.goto(s.url + '#/'); await p.getByText('Nothing needs you right now').waitFor()
    await p.context().close()

    for (const [name, viewport] of [['phone', { width: 390, height: 844 }], ['narrow', { width: 320, height: 700 }], ['desktop', { width: 1280, height: 800 }]]) {
      step = name
      const v = await open({ viewport, reducedMotion: 'reduce' })
      const shots = name === 'desktop' ? { home: '#/', booking: '#/kiln/cone6-2026-12-31', glazes: '#/glazes' } : { home: '#/' }
      for (const at of ['#/', '#/glazes', '#/glazes/floating', '#/pots', '#/pots/s4', '#/kiln', '#/kiln/cone6-2026-12-31', '#/tab', '#/ticket/C6-1058']) {
        await v.goto(s.url + at)
        await v.locator('h1').waitFor(); await v.evaluate(() => document.fonts.ready); await v.waitForTimeout(100)
        if (at.includes('/pots/s4') && !(await v.getByText('Change glaze').count())) {
          // Glaze the planter, so that the kiln page has something to offer.
          await v.getByRole('button', { name: 'Choose a glaze' }).click()
          await v.locator('dialog[open] .pick', { hasText: 'Lichen' }).click()
          await v.getByRole('button', { name: 'Glaze it' }).click()
        }
        if (at.includes('cone6')) await v.getByLabel(/Fern planter/).check()
        const wide = await v.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        ok(wide <= 0, `${name} ${at} scrolls sideways by ${wide}px`)
        const nameless = await v.evaluate(() => [...document.querySelectorAll('input,select,textarea')].filter((e) => !e.labels?.length && !e.ariaLabel).length)
        is(nameless, 0, at + ' has unlabelled fields')
        const shot = Object.keys(shots).find((k) => shots[k] === at)
        if (shot && name !== 'narrow' && !process.env.URL) {
          fs.mkdirSync(__dirname + '/shots', { recursive: true })
          await v.locator('.pr-toast:not(:empty)').waitFor({ state: 'detached' })
          await v.screenshot({ path: `${__dirname}/shots/${shot}-${name}.png` })
        }
      }
      await v.context().close()
    }
    is(problems, [], 'the console stayed clean')
    console.log(`${n} checks passed on ${s.url}`)
  } catch (e) {
    console.error(`FAILED at "${step}": ${e.message}`, problems)
    process.exitCode = 1
  } finally {
    await browser.close()
    s.close()
  }
})()
