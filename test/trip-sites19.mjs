// Exercise the public pages with real navigation and a slow network. No test-only travel controller.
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
// Keep the state log outside the app. Even the first arrival happens before
// Playwright regains control on a rapid navigation.
function observeTrips() {
  window.phases = []
  new MutationObserver(mutations => {
    for (const { target } of mutations) {
      const state = target.dataset.prTravel
      if (state && state !== window.phases.at(-1)) {
        window.phases.push(state)
        if (state === 'waiting' && target.open) window.recordWait()
      }
    }
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-pr-travel'] })
}

async function cancelFrom(page, link) {
  await link.press('Enter')
  await page.waitForSelector(modal)
  assert.ok(await page.evaluate(() => document.activeElement.matches('dialog[data-pr-travel] button')))
  await page.keyboard.press('Escape')
  await page.waitForSelector(modal, { state: 'hidden' })
  assert.ok(await link.evaluate(el => el === document.activeElement), 'Return to the exact initiating link')
  assert.equal(await page.evaluate(() => phases.at(-1)), 'idle')
  assert.ok(await page.evaluate(() => phases.includes('leaving')))
}

async function follow(page, link, suffix) {
  const waits = page.waits
  await link.press('Enter')
  await page.waitForURL(sites + suffix)
  assert.equal(page.waits, waits + 1, 'The cover remains open for the request')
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
      page.waits = 0
      await page.exposeFunction('recordWait', () => { page.waits++ })
      await page.addInitScript(observeTrips)
      await page.route(/\/(show-fin|episode-fin-2|042)\.html$/, async route => {
        await wait(400)
        await route.continue()
      })
      await nick(page)
      await bureau(page)
      // Reduced motion and a missing classic script both leave the URL alone.
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(sites + 'nick/games.html')
      await page.locator('#game-fin .utilities a').press('Enter')
      await page.waitForURL(sites + 'nick/show-fin.html')
      assert.deepEqual(await page.evaluate(() => phases), [])
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.route('**/dist/travel.js', route => route.abort())
      await page.goto(sites + 'fffbi/index.html')
      await page.locator('footer [data-file=case]').press('Enter')
      await page.locator('#case a.full-copy').press('Enter')
      await page.waitForURL(sites + 'fffbi/cases/042.html')
      assert.equal(await page.locator('dialog[data-pr-travel]').count(), 0)
      assert.deepEqual(errors, [])
      console.log(engine.name() + ' opt-in site travel passed')
    } finally { await browser.close() }
  }
} finally { server.close() }
