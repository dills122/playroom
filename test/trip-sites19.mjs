// Add one public script and an opt-in selector to real pages in a fresh browser
// context. The shipped Nick and FFFBI documents stay byte-for-byte unchanged.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const theme = process.env.PLAYROOM_CONSUMER &&
  pathToFileURL(resolve(process.env.PLAYROOM_CONSUMER, 'node_modules/playroom-theme') + '/')
const engines = [chromium, firefox, webkit]
const requested = process.argv.slice(2)
for (const name of requested) assert.ok(engines.some(e => e.name() === name), name)
const { server, base } = await exampleServer(theme)
const sites = base + 'after-school/'
const modal = 'dialog[data-pr-travel][open]'
const script = '<script src="' + base + `dist/travel.js"></script>
<script>
  window.phases = []
  Playroom.travel(document, {
    selector: '#game-fin .utilities a, .eps li:nth-child(2) a, .full-copy',
    leave({ signal }) {
      if (window.holdTrip) return new Promise(done => signal.addEventListener('abort', done, { once: true }))
    },
    arrive: () => new Promise(done => setTimeout(done, 80)),
    onState(state) { phases.push(state) },
  })
</script>`

async function cancelFrom(page, link) {
  await page.evaluate(() => { window.holdTrip = true })
  await link.press('Enter')
  await page.waitForSelector(modal)
  assert.ok(await page.evaluate(() => document.activeElement.matches('dialog[data-pr-travel] button')))
  await page.keyboard.press('Escape')
  await page.waitForSelector(modal, { state: 'hidden' })
  assert.ok(await link.evaluate(el => el === document.activeElement), 'Return to the exact initiating link')
  assert.deepEqual(await page.evaluate(() => {
    window.holdTrip = false
    return phases.slice(-2)
  }), ['leaving', 'idle'])
}

async function follow(page, link, suffix) {
  await link.press('Enter')
  await page.waitForURL(sites + suffix)
  await page.waitForFunction(() => phases.includes('idle'))
  assert.deepEqual(await page.evaluate(() => phases), ['arriving', 'idle'])
}

async function nick(page) {
  await page.goto(sites + 'nick/games.html')
  await page.waitForFunction(() => document.querySelector('pr-catalog')?.controller)
  await page.selectOption('#category', 'Action')
  const games = page.locator('#directory [id^=game-]:visible')
  const fin = page.locator('#game-fin .utilities a')
  assert.equal(await games.count(), 1)
  await cancelFrom(page, fin)
  assert.equal(await page.inputValue('#category'), 'Action')
  assert.equal(await games.count(), 1)
  await page.locator('#game-fin button[data-game]').press('Enter')
  await page.waitForSelector('pr-dialog dialog[open]')
  assert.equal(await page.locator('pr-dialog dialog #save-notice').count(), 1,
    'A storage warning must stay in Nick’s game dialog')
  assert.equal(await page.locator(modal).count(), 0)
  await page.keyboard.press('Escape')
  await follow(page, fin, 'nick/show-fin.html')
  const star = page.locator('pr-favorite [data-star=fin]')
  await page.waitForFunction(() => document.querySelector('pr-favorite')?.controller)
  await star.press('Enter')
  assert.equal(await star.getAttribute('aria-pressed'), 'true')
  const episode = page.locator('.eps li:nth-child(2) a')
  await cancelFrom(page, episode)
  assert.equal(await star.getAttribute('aria-pressed'), 'true')
  await follow(page, episode, 'nick/episode-fin-2.html')
  await page.goBack()
  await page.waitForSelector('pr-favorite [data-star=fin][aria-pressed=true]')
  await page.goBack()
  await page.waitForFunction(() => document.querySelector('pr-catalog')?.controller)
  const category = await page.inputValue('#category')
  assert.ok(category === 'Action' || category === '', 'Allow native form restoration')
  await page.waitForFunction(n => document.querySelectorAll('#directory [id^=game-]').length === n, category ? 1 : 9)
  assert.equal(await games.count(), category ? 1 : 9)
  assert.equal(await page.locator(modal).count(), 0)
  console.log('Nick retained favorites, restored', category || 'All games', 'and kept its game dialog independent')
}

async function bureau(page) {
  await page.goto(sites + 'fffbi/index.html')
  const quick = page.locator('footer [data-file=case]')
  const memo = await page.innerText('#memo')
  await page.locator('#next').press('Enter')
  const second = await page.innerText('#memo')
  assert.notEqual(second, memo)
  await quick.press('Enter')
  await page.waitForSelector('#dossier[open]')
  const full = page.locator('#case a.full-copy')
  await cancelFrom(page, full)
  assert.ok(await page.isVisible('#dossier[open] #case'))
  assert.equal(await page.innerText('#memo'), second)
  await page.locator('#case [data-file=finn]').press('Enter')
  await page.locator('#next-desk').press('Enter')
  assert.ok(await page.isVisible('#desks [data-agent=faye]'))
  await page.keyboard.press('Escape')
  assert.ok(await quick.evaluate(el => el === document.activeElement))
  await page.locator('#next').press('Enter')
  assert.notEqual(await page.innerText('#memo'), second)
  await quick.press('Enter')
  await follow(page, full, 'fffbi/cases/042.html')
  await page.goBack()
  await quick.waitFor()
  assert.equal(await page.locator(modal).count(), 0)
  if (await page.isVisible('#dossier[open]')) await page.keyboard.press('Escape')
  const back = await page.innerText('#memo')
  await page.locator('#next').press('Enter')
  assert.notEqual(await page.innerText('#memo'), back)
  console.log('FFFBI preserved the open case, desk sequence and memo controls across nested travel')
}

try {
  for (const engine of engines) {
    if (requested.length && !requested.includes(engine.name())) continue
    const browser = await engine.launch()
    try {
      const page = await browser.newPage({ reducedMotion: 'no-preference' })
      page.setDefaultTimeout(6000)
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.route('**/after-school/**/*.html', async route => {
        const response = await route.fetch()
        const html = await response.text()
        assert.ok(html.includes('</head>'))
        if (/show-fin|episode-fin|042\.html/.test(route.request().url())) await wait(240)
        await route.fulfill({ response, body: html.replace('</head>', script + '</head>') })
      })
      await nick(page)
      await bureau(page)
      assert.deepEqual(errors, [])
      console.log(engine.name() + ' opt-in site travel passed')
    } finally { await browser.close() }
  }
} finally { server.close() }
