// Exercise the same public Web Component journeys under a GitHub Pages prefix in all engines.
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { readdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { execFileSync } from 'node:child_process'
import { treehouse } from './treehouse.mjs'
import { sectorV, sectorDependencies } from './sector-v.mjs'
import { layoutImpact } from './after-school-consumer/layout.mjs'
import { exampleServer } from './worlds/server.mjs'

const options = process.argv.slice(2)
const engines = [chromium, firefox, webkit]
const requested = options.filter((arg) => arg !== '--npm')
for (const arg of requested) assert.ok(engines.some((e) => e.name() === arg), 'Unknown engine ' + arg)
let theme
if (options.includes('--npm')) {
  const consumer = process.env.PLAYROOM_CONSUMER
    ? pathToFileURL(resolve(process.env.PLAYROOM_CONSUMER) + '/')
    : (await import('./after-school-consumer/install.mjs')).install()
  theme = new URL('node_modules/playroom-theme/', consumer)
  execFileSync(process.execPath, ['scripts/site-registrations.cjs', fileURLToPath(consumer)], { stdio: 'inherit' })
  const manifest = async (root) => JSON.parse(await readFile(new URL('package.json', root), 'utf8'))
  const installed = await manifest(theme)
  assert.equal(installed.name, 'playroom-theme')
  const expected = (await manifest(new URL('../', import.meta.url))).version
  assert.equal(installed.version, expected)
  console.log('Serving dist/ and fonts/ only from npm playroom-theme@' + installed.version)
}
const { server, base } = await exampleServer(theme)
const album = base + 'after-school/'
const size = (width) => ({ width, height: 768 })
const storageOff = () => {
  Object.defineProperty(window, 'localStorage', {
    get() {
      throw new Error('Unavailable')
    },
  })
  Object.defineProperty(window, 'sessionStorage', {
    get() {
      throw new Error('Unavailable')
    },
  })
}

async function journeys(browser) {
  const context = await browser.newContext({ viewport: size(390), reducedMotion: 'reduce' })
  context.setDefaultTimeout(10000)
  const errors = []
  context.on('page', (page) => page.on('pageerror', (err) => errors.push([page.url(), err.message])))
  context.on('response', (res) => {
    if (res.status() >= 400) errors.push([res.url(), res.status()])
  })
  await context.exposeBinding('recordError', (_, message) => errors.push(message))
  await context.addInitScript(() => {
    document.addEventListener('pr-error', (e) =>
      window.recordError([location.pathname, e.target.localName, String(e.detail.error)])
    )
    document.addEventListener('pr-ready', (e) => {
      e.target.dataset.testMounted = 'yes'
    })
  })
  const p = await context.newPage()
  const visit = async (site, path = 'index.html') => {
    await p.goto(album + site + '/' + path)
    await p.evaluate(() => document.fonts.ready)
  }
  const click = async (selector, path) => {
    await p.locator(selector).filter({ visible: true }).first().click()
    if (path) await p.waitForURL((url) => url.pathname.endsWith('/' + path))
  }
  const controller = async (selector) => {
    await p.waitForFunction((s) => {
      const host = document.querySelector(s)
      return host?.dataset.testMounted && host.controller
    }, selector)
  }
  const focus = (selector) => p.waitForFunction((s) => document.activeElement.matches(s), selector)
  await visit('sector-v')
  await controller('pr-connected#pins')
  await p.press('#pins [data-key=command]', 'Enter')
  await p.waitForSelector('[data-room=command][aria-pressed=true]', { state: 'attached' })
  await p.waitForSelector('.enter-pin')
  await p.keyboard.press('Escape')
  assert.equal(await p.isVisible('.enter-pin'), false)
  await click('#pins [data-key=command]')
  await click('.enter-pin', 'command.html')
  await controller('pr-sequence')
  const link = () => p.getAttribute('.read', 'href')
  const first = await link()
  await click('[data-step="1"]')
  assert.notEqual(await link(), first)
  await p.goBack()
  await p.waitForSelector('.enter-pin')
  console.log('Treehouse entry, Escape, controls and return passed')

  await p.setViewportSize(size(314))
  await visit('barbie')
  await controller('pr-connected#map')
  await click('#hints')
  await p.waitForSelector('#map.show')
  await p.focus('#map [data-key=diary]')
  await p.setViewportSize({ width:313, height:320 })
  await focus('nav [data-page=diary]')
  await p.waitForFunction(() => {
    const rect = document.activeElement.getBoundingClientRect()
    return rect.top >= 0 && rect.bottom <= innerHeight
  })
  await p.setViewportSize(size(390))
  await click('nav [data-page=planner]', 'calendar.html')
  await click('.month a[href="june-12.html"]', 'june-12.html')
  const blocked = await context.newPage()
  await blocked.addInitScript(storageOff)
  await blocked.goto(album + 'barbie/index.html#style')
  await blocked.click('#change-top')
  await blocked.click('#change-skirt')
  await blocked.click('#pocket-link')
  await blocked.waitForURL('**/paper-pocket.html#outfit=1,2')
  for (const [key, color] of [
    ['top', '#56dedd'],
    ['bottom', '#c797fc'],
  ])
    await blocked.waitForFunction(
      ([k, c]) => document.querySelector('[data-ink=' + k + ']')?.getAttribute('fill') === c,
      [key, color]
    )
  await blocked.close()
  console.log('Bedroom navigation, focus and color transfer with storage blocked passed')

  await visit('kids-wb')
  await controller('pr-sequence#channels')
  await click('#prev')
  assert.match(await p.innerText('#tuned'), /05/)
  await click('#next')
  assert.match(await p.innerText('#tuned'), /01/)
  await click('[data-mode=guide]')
  await click('#screen a[href="schedule.html"]', 'schedule.html')
  await click('a[href="schedule-22.html"]', 'schedule-22.html')
  await p.goBack()
  await p.goBack()
  await p.press('#screen [data-show="2"]', 'Enter')
  await focus('#screen .screen-links a[href="boo-crew/index.html"]')
  await click('.screen-links a', 'boo-crew/index.html')
  await click('.show-intro .jump')
  await click('.tile:nth-child(3) h3 a', 'boo-crew/rain-of-terror.html')

  await visit('nick', 'games.html')
  await controller('pr-catalog')
  await p.selectOption('#category', 'Action')
  await p.waitForSelector('#directory #game-fin')
  const games = '#directory [id^=game-]:visible'
  assert.equal(await p.locator(games).count(), 1)
  await p.selectOption('#category', '')
  await p.reload()
  assert.equal(await p.locator(games).count(), 9)
  await visit('nick')
  await p.press('#faces [data-id=fin]', 'Enter')
  await p.waitForURL('**/show-fin.html')
  const second = await context.newPage()
  await second.goto(album + 'nick/mynick.html')
  const star = 'pr-favorite [data-star=fin]'
  await controller('pr-favorite')
  await click(star)
  await second.waitForSelector(star + '[aria-pressed=true]')
  await second.click(star)
  await p.waitForSelector(star + '[aria-pressed=false]')
  await second.close()
  await click('.eps li:nth-child(2) a', 'episode-fin-2.html')

  await visit('playhouse')
  await controller('pr-sequence.pr-scene')
  await click('[data-visit=sun]')
  await p.waitForSelector('.pr-scene.night')
  for (const name of [
    'bear',
    'smallest-light',
    'smallest-light-2',
    'smallest-light-3',
    'smallest-light-4',
    'night-window',
  ])
    await click('main a[href^="' + name + '.html"]', name + '.html')
  await p.emulateMedia({ media: 'print' })
  assert.ok(await p.isVisible('main .directions'))
  await p.emulateMedia({ media: 'screen' })

  await visit('fffbi')
  await controller('pr-sequence.memo')
  const memo = await p.innerText('#memo')
  await p.press('#next', 'Enter')
  assert.notEqual(await p.innerText('#memo'), memo)
  assert.ok(await p.isVisible('#next span'))
  await click('[data-file=case]')
  await p.waitForSelector('pr-dialog dialog[open]')
  await p.keyboard.press('Escape')
  await focus('[data-file=case]')
  for (const name of [
    'agents/flo',
    'reports/041-flo',
    'exhibits/041-chalk',
    'reports/041-izzy',
    'exhibits/041-feather',
    'reports/041-faye',
    'cases/041-closed',
  ])
    await click('a[href$="' + name + '.html"]', name + '.html')
  await p.goBack()
  assert.ok(p.url().endsWith('041-faye.html'))
  assert.deepEqual(errors, [])
  await context.close()
}

async function paired(browser) {
  const page = await browser.newPage({ viewport: size(1024), reducedMotion: 'reduce' })
  page.setDefaultTimeout(9000)
  await page.goto(base + 'docs/research/layout-lab/targets.html')
  const rows = (n) =>
    page.waitForFunction((n) => document.querySelectorAll('tbody tr').length === n, n)
  await rows(6)
  await page.fill('#pad', '30')
  await page.locator('#issues li').filter({ hasText: 'overlap' }).first().waitFor()
  await page.fill('#pad', '0')
  await page.selectOption('#site', 'barbie')
  await rows(8)
  await page.click('button[value="313"]')
  await page.waitForFunction(() =>
    document.querySelector('#status').textContent.includes('Text list')
  )
  await page.click('button[value="314"]')
  await page.waitForFunction(() => document.querySelector('#status').textContent.includes('Picture'))
  await page.selectOption('#site', 'kids-wb')
  await rows(5)
  for (const w of [700, 701]) {
    await page.click('button[value="' + w + '"]')
    await page.waitForFunction(
      (w) =>
        [...document.querySelectorAll('iframe')].every(
          (frame) => frame.contentWindow.innerWidth === w
        ),
      w
    )
  }
  if (browser.browserType() === chromium) {
    const [zip] = await Promise.all([page.waitForEvent('download'), page.click('#download')])
    assert.equal(zip.suggestedFilename(), 'moonlight-post.zip')
    assert.equal(await zip.failure(), null)
  }
  await page.close()
}

// Check every document, including interior pages reached through plain links.
// Reuse the no-script crawl for registration so the two inventories cannot drift.
async function pages(browser) {
  const files = []
  const layouts = {}
  const errors = []
  let total = 0,
    interactive = 0
  for (const id of ['sector-v', 'barbie', 'kids-wb', 'nick', 'playhouse', 'fffbi']) {
    const dir = 'after-school/' + id + '/'
    const html = (await readdir(dir, { recursive: true })).filter((path) => path.endsWith('.html'))
    files.push(...html.map((path) => dir + path))
  }
  for (const javaScriptEnabled of [false, true]) {
    const context = await browser.newContext({
      javaScriptEnabled,
      viewport: size(1280),
      reducedMotion: 'reduce',
    })
    const links = new Map()
    await context.addInitScript(() => {
      window.bad = []
      document.addEventListener('pr-error', (e) =>
        window.bad.push(e.target.localName + ' ' + String(e.detail.error))
      )
      document.addEventListener('pr-ready', (e) => (e.target.dataset.mounted = 'yes'))
    })
    const queue = [...files]
    await Promise.all(
      Array.from({ length: 3 }, async () => {
        const p = await context.newPage()
        p.on('pageerror', (error) => errors.push([p.url(), error.message]))
        p.on('response', (r) => {
          if (r.status() >= 400) errors.push([r.status(), r.url()])
        })
        while (queue.length) {
          const file = queue.shift()
          await p.goto(base + file)
          const result = await p.evaluate(async (prefix) => {
            await document.fonts.ready
            const hosts = [...document.querySelectorAll('*')].filter((node) =>
              node.localName.startsWith('pr-')
            )
            const destinations = [...document.links]
              .filter((node) => {
                const r = node.getBoundingClientRect()
                return (
                  r.width &&
                  r.height &&
                  getComputedStyle(node).visibility === 'visible' &&
                  !node.closest('[hidden],[inert]') &&
                  node.href.startsWith(prefix)
                )
              })
              .map((node) => new URL(node.href).pathname.slice(new URL(prefix).pathname.length))
            return {
              destinations,
              tags: hosts.length,
              controllers: hosts.filter((el) => el.controller).length,
              errors: window.bad || [],
              missing: hosts.filter((el) => !el.dataset.mounted).map((el) => el.localName),
            }
          }, base)
          if (javaScriptEnabled) {
            assert.ok(result.tags > 0, file + ' has no Web Components')
            assert.deepEqual(result.errors, [], file)
            assert.deepEqual(result.missing, [], file)
            const [impact] = await p.evaluate(layoutImpact)
            assert.ok(impact, file + ' has no visible layout that depends on Playroom')
            layouts[impact.layout] = (layouts[impact.layout] || 0) + 1
            total += result.tags
            interactive += result.controllers
          } else links.set(file, result.destinations)
        }
      })
    )
    if (!javaScriptEnabled) {
      const reachable = new Set(
        files.filter((path) => path.split('/').length === 3 && path.endsWith('/index.html'))
      )
      for (const path of reachable)
        for (const link of links.get(path)) {
          if (links.has(link) && link.split('/')[1] === path.split('/')[1]) reachable.add(link)
        }
      assert.deepEqual(
        files.filter((f) => !reachable.has(f)),
        [],
        'Pages unreachable without scripts'
      )
    }
    await context.close()
  }
  assert.deepEqual(errors, [])
  console.log(
    files.length,
    'pages reachable without scripts.',
    total,
    'elements mounted,',
    interactive,
    'active controllers. First affected layout per page',
    layouts
  )
}

async function sketch(browser) {
  const page = await browser.newPage()
  try {
    await page.goto(base + 'after-school/sector-v-sketch/')
    const pin = page.locator('#pins [data-key="command"]')
    const entry = page.locator('.rooms [data-key="command"]')
    await entry.press('Enter')
    assert.equal(await pin.getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('#pins [data-layer=command][data-partner]').count(), 1)
    for (const [width, height] of [[375,740], [740,375], [320,568]]) {
      await page.setViewportSize({ width, height })
      await page.locator('[data-view=inside]').click()
      assert.equal(await page.locator('.memo h2').textContent(), 'Command center')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    await pin.press('Escape')
    assert.equal(await entry.getAttribute('aria-pressed'), 'false')
    await pin.click()
    assert.equal(await entry.getAttribute('aria-pressed'), 'true')
    await entry.press('Enter')
    assert.equal(await pin.getAttribute('aria-pressed'), 'false')
  } finally { await page.close() }
}

async function doorway(browser) {
  const root = base + 'starters/doorway/'
  const context = await browser.newContext({ viewport: size(890) })
  context.setDefaultTimeout(9000)
  const p = await context.newPage()
  await p.goto(root + 'index.html')
  const door = '#door-element'
  await p.waitForSelector('button' + door)
  await p.focus(door)
  await p.setViewportSize(size(345))
  await p.press(door, 'Enter')
  await p.waitForSelector('#element-preview[open]')
  await p.keyboard.press('Escape')
  await p.waitForFunction(() => document.activeElement.id === 'door-element')
  await p.press(door, 'Enter')
  const enter = p.locator('#element-preview a')
  const address = await enter.evaluate((a) => a.href)
  const second = await context.newPage()
  await second.goto(address)
  await p.bringToFront()
  await enter.press('Enter')
  await p.waitForURL(address)
  await p.click('#save')
  await second.waitForFunction(() =>
    document.querySelector('#status').textContent.includes('Saved on')
  )
  await second.click('#remove')
  await p.waitForFunction(() => document.querySelector('#status').textContent.includes('not saved'))
  await p.goBack()
  await p.waitForFunction(() => document.activeElement.id === 'door-element')
  await p.press('#door-helper', 'Enter')
  const helper = p.locator('#helper-preview a')
  const room = await helper.evaluate(a => a.href)
  await helper.click()
  await p.waitForURL(room)
  await p.locator('#back #helper').click()
  await p.waitForFunction(() => document.activeElement.id === 'door-helper')
  const blocked = await context.newPage()
  await blocked.addInitScript(storageOff)
  await blocked.goto(address)
  await blocked.click('#save')
  await blocked.waitForSelector('#notice')
  await blocked.waitForFunction(() =>
    document.querySelector('#status').textContent.includes('memory')
  )
  // Keep a disclosure already opened by a visitor intact during a late upgrade.
  const late = await context.newPage()
  let resume
  const held = new Promise((resolve) => {
    resume = resolve
  })
  await late.route('**/dist/elements.js', async (route) => {
    await held
    await route.continue()
  })
  const loading = late.goto(root + 'index.html')
  try {
    await late.click('summary#door-element', { noWaitAfter: true })
  } finally {
    resume()
  }
  await loading
  assert.ok(await late.isVisible('details[open] a[href="room.html#element"]'))
  await late.close()

  const plain = await browser.newPage({ javaScriptEnabled: false })
  await plain.goto(root + 'index.html')
  await plain.click('#door-html')
  await plain.click('details[open] a')
  await plain.waitForURL('**/room.html#html')
  await plain.close()
  await context.close()
}

try {
  for (const engine of engines) {
    if (requested.length && !requested.includes(engine.name())) continue
    console.log('Testing', engine.name())
    const browser = await engine.launch()
    try {
      await sectorV(browser, base)
      await treehouse(browser, base)
      if (engine === chromium) await sectorDependencies(browser, base)
      await journeys(browser)
      await paired(browser)
      await sketch(browser)
      await doorway(browser)
      if (engine === chromium) await pages(browser)
      console.log(
        engine.name(),
        'six Web Component journeys, three paired views and the independent starter passed'
      )
    } finally {
      await browser.close()
    }
  }
} finally {
  server.close()
}
