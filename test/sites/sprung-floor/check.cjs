// Drives the finished site in Chromium. Exits non-zero on any failure.
const { chromium } = require('playwright')
const serve = require('./serve.cjs')
const fs = require('fs'), path = require('path')
const shots = path.join(__dirname, 'shots')
let failed = 0, passed = 0
const ok = (yes, what) => { yes ? passed++ : failed++; console.log((yes ? 'ok    ' : 'FAIL  ') + what) }

;(async () => {
  const site = await serve(), url = (p) => site.base + p
  const browser = await chromium.launch()
  const noise = []
  const open = async (options = {}) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options })
    context.on('page', (p) => {
      p.on('console', (m) => ['error', 'warning'].includes(m.type()) && noise.push(p.url() + ' ' + m.text()))
      p.on('pageerror', (e) => noise.push(p.url() + ' ' + e.message))
      p.on('request', (r) => r.url().startsWith(site.base) || noise.push('outside request ' + r.url()))
      p.on('response', (r) => r.status() >= 400 && noise.push(r.status() + ' ' + r.url()))
      p.setDefaultTimeout(5000)
    })
    return context
  }
  const card = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('sprung-floor.card')))
  const shot = (p, name) => p.screenshot({ path: path.join(shots, name + '.png') })
  try {
    const context = await open(), page = await context.newPage()

    // Home and empty states
    await page.goto(url(''))
    ok(await page.getByText('Your dance card is empty.').isVisible(), 'home starts empty')
    ok(await page.locator('#next li').count() === 5, 'five upcoming classes on home')
    await page.goto(url('card.html'))
    ok(await page.getByText('Nothing pencilled in.').isVisible(), 'empty card state')

    // Search, filter, sort, share, reset
    await page.goto(url('classes.html'))
    await page.fill('#search', 'waltzes')
    ok((await page.textContent('#found')).startsWith('3 of'), 'plural search finds the three waltzes')
    await page.fill('#search', 'ines caldwell')
    ok((await page.textContent('#found')).startsWith('2 of'), 'search ignores accents')
    await page.fill('#search', '')
    await page.selectOption('#level', 'Beginner'); await page.check('#solo'); await page.selectOption('#sort', 'price')
    const prices = await page.locator('#list .foot b').allTextContents()
    ok(prices.length > 3 && prices.every((p, i) => !i || +p.slice(1) >= +prices[i - 1].slice(1)), 'filters combine and sort by price')
    const shared = page.url()
    await page.reload()
    ok(page.url() === shared && await page.isChecked('#solo') && await page.locator('#list > li').count() === prices.length, 'filters survive reload')
    await page.selectOption('#dance', 'tango'); await page.selectOption('#night', 'Monday')
    ok(await page.locator('#empty').isVisible(), 'empty result state')
    await page.click('#clear'); await page.waitForFunction(() => document.querySelectorAll('#list > li').length === 14)
    ok(!page.url().includes('?'), 'reset clears filters and address')

    // Star, then leave through an ordinary link while the lock is held by another tab
    await page.getByRole('button', { name: 'Star Tango, Quietly' }).focus()
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => localStorage.getItem('sprung-floor.stars')?.includes('tango-basics'))
    await page.waitForTimeout(100)
    ok(await page.evaluate(() => document.activeElement.getAttribute('aria-pressed')) === 'true', 'starred by keyboard, focus kept')
    await page.check('#only-starred')
    ok(await page.locator('#list > li').count() === 1 && page.url().includes('starred=1'), 'starred filter')
    const other = await context.newPage(); await other.goto(url('index.html'))
    await other.evaluate(() => { navigator.locks.request('playroom:sprung-floor.card', () => new Promise((r) => setTimeout(r, 500))) })
    const t = Date.now()
    await page.click('text=Tango, Quietly'); await page.waitForURL(/class\.html\?id=tango-basics/)
    ok(Date.now() - t > 350 && (await card(page)).recent === 'tango-basics', 'link waits for a save queued behind another tab')
    await page.goBack(); ok(await page.isChecked('#only-starred'), 'Back restores the filtered list')
    await page.goForward(); await page.reload()
    ok(await page.locator('#name').textContent() === 'Tango, Quietly' && await page.getAttribute('#star button', 'aria-pressed') === 'true', 'detail refreshes with its star')

    // Validation
    await page.click('#submit')
    ok(await page.getByText('Choose a date.').isVisible() && await page.getByText('Enter the name we').isVisible(), 'missing fields explained')
    ok(await page.evaluate(() => document.activeElement.name) === 'date', 'focus goes to the first problem')
    ok(!(await card(page)).bookings.length, 'invalid booking is not saved')
    await page.locator('.dates input:enabled').last().check({ force: true })
    await page.fill('[name=name]', 'Ada Pell'); await page.selectOption('[name=shoes]', '2')
    await page.click('#submit')
    ok(await page.getByText('more shoes than dancers').isVisible(), 'shoes limited to dancers')
    await page.selectOption('[name=shoes]', '1')
    ok((await page.textContent('.due')).endsWith('£12'), 'running total')
    await page.click('#submit'); await page.waitForURL(/card\.html\?booked=/)
    ok(await page.locator('#confirmed').isVisible() && await page.locator('#rows tr').count() === 1, 'booking confirmed on the card')
    await page.reload(); ok(await page.locator('#rows tr').count() === 1 && await page.textContent('#card-count') === '1', 'booking survives reload')
    await page.goto(url('class.html?id=tango-basics'))
    ok(await page.locator('#already').isVisible() && await page.inputValue('[name=name]') === 'Ada Pell', 'class page knows about the booking')
    await page.locator('.dates input:enabled').last().check({ force: true }); await page.click('#submit')
    ok(await page.getByText('already have a booking for this date').isVisible(), 'duplicate refused')

    // Couples rule and overlapping classes
    const book = async (p, id, places, date = p.locator('.dates input:enabled').last()) => {
      await p.goto(url('class.html?id=' + id))
      await date.check({ force: true })
      await p.fill('[name=name]', 'Ada Pell'); await p.selectOption('[name=places]', String(places)); await p.click('#submit')
    }
    // From 18:30 to 19:15 on Friday only Rumba has rolled over to next
    // week. Its third date is still offered by both classes.
    await book(page, 'rumba-partners', 1, page.locator('.dates input').nth(2))
    const friday = await page.locator('.dates input:checked').inputValue()
    ok(await page.getByText('book two places').isVisible(), 'couples rule')
    await page.selectOption('[name=places]', '2'); await page.click('#submit'); await page.waitForURL(/card/)
    await book(page, 'merengue-start', 1, page.locator(`.dates input[value="${friday}"]`))
    ok(await page.getByText('This overlaps Rumba for Two').isVisible(), 'overlap refused')

    // Two tabs book different classes at the same moment
    for (const [p, id] of [[page, 'first-waltz'], [other, 'lunch-foxtrot']]) {
      await p.goto(url('class.html?id=' + id)); await p.locator('.dates input:enabled').last().check({ force: true }); await p.fill('[name=name]', 'Ada Pell')
    }
    await Promise.all([page.click('#submit'), other.click('#submit')])
    await Promise.all([page.waitForURL(/card/), other.waitForURL(/card/)])
    ok((await card(page)).bookings.length === 4, 'two tabs booking together both succeed')

    // Sort, change, cancel, undo, live update of the other tab
    await other.goto(url('card.html')); await page.goto(url('card.html'))
    await page.getByRole('button', { name: 'Pay' }).click()
    const pay = (await page.locator('#rows td:nth-child(3)').allTextContents()).map((x) => +x.slice(1))
    ok(pay.every((n, i) => !i || n >= pay[i - 1]), 'table sorts by cost ' + pay)
    await page.getByRole('button', { name: 'Change Waltz from Nothing' }).click()
    ok(await page.isChecked('dialog [name=role][value=lead]') && await page.inputValue('dialog [name=name]') === 'Ada Pell', 'dialog is filled in')
    await page.fill('dialog [name=name]', ''); await page.getByRole('button', { name: 'Save changes' }).click()
    ok(await page.locator('dialog').isVisible() && await page.getByText('Enter the name we').isVisible(), 'dialog validates')
    await page.keyboard.press('Escape'); ok(!await page.locator('dialog').isVisible(), 'Escape closes the dialog')
    await page.getByRole('button', { name: 'Change Waltz from Nothing' }).click()
    await page.check('dialog [value=follow]', { force: true }); await page.selectOption('dialog [name=places]', '2')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await page.getByText('Following, two places').waitFor()
    await page.getByText('Booking changed.').waitFor()
    ok((await card(page)).bookings.find((b) => b.classId === 'first-waltz').places === 2, 'change saved')
    await other.getByText('Following, two places').waitFor(); ok(true, 'other tab follows without a reload')
    await page.getByRole('button', { name: 'Cancel Rumba for Two' }).click()
    await page.getByText('Rumba for Two cancelled.').waitFor()
    ok(await page.locator('#rows tr').count() === 3, 'cancel removes the row')
    await page.getByRole('button', { name: 'Undo' }).click()
    await page.waitForFunction(() => document.querySelectorAll('#rows tr').length === 4)
    await page.reload(); ok(await page.locator('#rows tr').count() === 4, 'undo is saved')
    await shot(page, 'card-desktop')

    // Tabs on the card
    await page.getByRole('tab', { name: /Booked/ }).focus(); await page.keyboard.press('ArrowRight')
    ok(await page.locator('#stars li').count() === 1 && page.url().endsWith('#starred'), 'arrow keys reach Starred')
    await page.reload(); ok(await page.locator('#starred-panel').isVisible(), 'chosen tab survives reload')

    // Footwork: walk, reload midway, finish through a link that saves on the way out
    await page.goto(url('steps.html?dance=waltz'))
    await page.click('#next'); await page.click('#next')
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('sprung-floor.card')).steps.length === 2)
    await page.reload(); ok((await page.textContent('#tally')).startsWith('2 of 6'), 'half-walked figure survives reload')
    await page.locator('#path button').nth(0).click(); for (let i = 0; i < 5; i++) await page.click('#next')
    await page.locator('#finish').waitFor()
    await shot(page, 'steps-desktop')
    await page.check('#view [value=follow]', { force: true })
    ok(/back/.test(await page.textContent('#say')) || /beside/.test(await page.textContent('#say')), 'follower view')
    await page.locator('#path button').nth(0).click()
    ok((await page.textContent('#say')).includes('Step back onto your right foot'), 'follower mirrors the leader')
    await page.click('#onward'); await page.waitForURL(/dance=foxtrot/)
    ok((await card(page)).learned.includes('waltz') && await page.isChecked('#view [value=follow]'), 'learned saved by the link, view remembered')
    await page.fill('#tempo', '140'); await page.click('#play')
    await page.waitForFunction(() => document.querySelector('#tally').textContent.startsWith('4 of 4'), null, { timeout: 9000 })
    ok(true, 'play in time walks the whole figure'); await page.click('#play')
    await page.click('#restart'); await page.getByRole('button', { name: 'Undo' }).click()
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('sprung-floor.card')).steps.filter((s) => s.startsWith('foxtrot')).length === 4)
    ok((await page.textContent('#tally')).startsWith('4 of 4'), 'clearing practice can be undone')
    await page.goto(url('')); ok(await page.getByText('1 of 6 dances learned').isVisible(), 'home shows footwork progress')
    await page.goto(url('class.html?id=rumba-slow')); ok(await page.isChecked('[name=role][value=follow]'), 'practice role fills the booking form')

    // Errors: unknown class, damaged save, no storage
    await page.goto(url('class.html?id=polka')); ok(await page.getByText('We don’t run that class.').isVisible(), 'unknown class')
    await page.evaluate(() => localStorage.setItem('sprung-floor.card', '{broken')); await page.goto(url('card.html'))
    ok(await page.locator('#storage').isVisible(), 'damaged save is reported')
    const full = await open(); await full.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') } })
    const fp = await full.newPage(); await book(fp, 'first-waltz', 1)
    await fp.getByText('would not save the booking').waitFor(); ok(fp.url().includes('class.html'), 'failed save stays on the form'); await full.close()

    // Layout at both sizes, with bookings present
    await page.evaluate(() => localStorage.clear()); await page.goto(url(''))
    await shot(page, 'home-desktop')
    await book(page, 'first-waltz', 2); await page.waitForURL(/card/)
    const state = await context.storageState()
    for (const [name, width, height] of [['phone', 390, 844], ['desktop', 1280, 800]]) {
      const c = await open({ viewport: { width, height }, storageState: state, reducedMotion: 'reduce', hasTouch: name === 'phone' }), p = await c.newPage()
      for (const u of ['index.html', 'classes.html', 'class.html?id=wedding-waltz', 'steps.html?dance=chacha', 'card.html', 'card.html#starred', 'card.html#footwork']) {
        await p.goto(url(u)); await p.waitForTimeout(100)
        const bad = await p.evaluate(() => {
          const out = []
          if (document.documentElement.scrollWidth > innerWidth || document.body.scrollWidth > innerWidth) out.push('page scrolls sideways')
          for (const e of document.querySelectorAll('main *')) {
            const r = e.getBoundingClientRect()
            if (r.width && !e.closest('svg,.sr') && (r.right > innerWidth + 1 || r.left < -1)) out.push('off screen ' + e.outerHTML.slice(0, 80))
          }
          for (const f of document.querySelectorAll('input,select,progress')) if (!f.labels?.length && !f.ariaLabel) out.push('no label ' + f.outerHTML)
          return out.slice(0, 5)
        })
        ok(!bad.length, `${name} ${u} ${bad}`)
        if (name === 'phone' && u === 'index.html') await shot(p, 'home-phone')
      }
      await c.close()
    }
    await context.close()
    ok(!noise.length, 'no console errors, failed or outside requests ' + noise.join('\n'))
  } catch (error) { failed++; console.error('FAIL ', error) }
  await browser.close(); site.close()
  console.log(`${passed} passed, ${failed} failed`)
  process.exit(failed ? 1 : 0)
})()
