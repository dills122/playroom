// Headless, origin-isolated checks. No server, CDN or network needed.
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
const engine = process.argv.includes('--webkit')
  ? webkit
  : process.argv.includes('--firefox')
  ? firefox
  : chromium
const browser = await engine.launch()
const dir = await mkdtemp(join(tmpdir(), 'pr-worlds-'))
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 840 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(6500)
  const fixture = `<main>
    <section id="deck" data-pr-room aria-label="Deck"><a data-pr-go="pool" href="#pool">Dive</a></section>
    <section id="pool" data-pr-room aria-label="Pool"><button data-pr-open="map">Where?</button></section>
    <dialog id="map"><button data-pr-close>Close</button></dialog><nav data-pr-directory></nav></main>`
  await page.route('https://test.example/**', (r) =>
    r.fulfill({ contentType: 'text/html', body: fixture })
  )
  await page.goto('https://test.example/')
  const setup = async () => {
    await page.addScriptTag({ path: 'dist/worlds.js' })
    await page.evaluate(() => {
      window.api = Playroom.worlds(document.querySelector('main'), {
        id: 'swim',
        destinations: [
          { kind: 'room', id: 'raft', title: 'Raft', next: 'pool', text: '<b>Hi!</b>' },
          { kind: 'dialog', id: 'tip', title: 'Tip' },
          { kind: 'activity', id: 'wave', title: 'Wave' },
          { kind: 'link', id: 'beach', title: 'Beach', href: 'beach.html' },
        ],
        activities: { wave: (api) => api.go('raft') },
      })
    })
  }
  assert.equal(await page.locator('section:visible').count(), 2)
  await setup()
  assert.equal(await page.locator('section:visible').count(), 1)
  await page.focus('#deck a')
  await page.keyboard.press('Enter')
  await page.waitForURL('**/#pool')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'pool')
  await page.keyboard.press(engine === webkit ? 'Alt+Tab' : 'Tab')
  await page.keyboard.press('Enter')
  await page.waitForSelector('#map[open]')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#map:not([open])', { state: 'attached' })
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Where?')
  await page.goBack()
  await page.waitForSelector('#deck:visible')
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Dive')
  await page.goForward()
  await page.waitForSelector('#pool:visible')
  await page.reload()
  await setup()
  assert.deepEqual(await page.evaluate(() => [api.current, ...api.visited]), [
    'pool',
    'deck',
    'pool',
    'map',
  ])
  await page.locator('nav [data-pr-go="wave"]').click()
  assert.equal(await page.innerText('#raft p'), '<b>Hi!</b>')
  assert.equal(await page.getAttribute('nav [aria-current]', 'href'), '#raft')
  assert.equal(await page.getAttribute('nav a:last-child', 'href'), 'beach.html')
  await page.locator('#raft a:first-of-type').click()
  await page.locator('nav [data-pr-go="tip"]').click()
  await page.locator('#tip button').click()
  await page.evaluate(() => api.back())
  await page.waitForSelector('#raft:visible')
  assert.deepEqual(
    await page.evaluate(() => {
      api.destroy()
      const state = [
        document.querySelector('nav').children.length,
        document.querySelectorAll('section:not([hidden])').length,
        api.go('pool'),
      ]
      const embedded = Playroom.worlds(document.querySelector('main'), { history: false })
      embedded.go('pool')
      embedded.destroy()
      return [...state, location.hash]
    }),
    [0, 2, false, '#raft']
  )
  await page.addScriptTag({ path: 'dist/connected.js' })
  const checks = await page.evaluate(() => {
    const { connected, resolveConnected, inspectRange } = Playroom
    const layers = [
      {
        key: 'badge',
        type: 'art',
        label: 'Badge',
        follow: 'sun',
        x: 8,
        y: -15,
        width: 10,
        height: 10,
        obstacle: true,
      },
      {
        key: 'sky',
        type: 'track',
        kind: 'trail',
        label: 'Curve',
        curve: [
          [60, 60],
          [120, 30],
          [180, 120],
          [240, 80],
        ],
        bind: { sag: [0, 40] },
      },
      {
        key: 'sun',
        type: 'control',
        label: 'Sun',
        track: 'sky',
        width: 50,
        height: 50,
        bind: { dx: [0, 80] },
      },
    ]
    const wide = { width: 450, height: 250, layers }
    const project = {
      format: 'playroom-connected',
      version: 1,
      title: 'Sky',
      parameter: 'Move',
      value: 0,
      wide,
    }
    const sweep = inspectRange(wide, {
      obstacles: (_, v) => [
        { key: 'bar', x: v === 60 ? 198 : 410, y: 100, width: 60, height: 200 },
      ],
    })
    const follows = sweep.samples.every((r) => {
      const art = r.layers[0].center,
        sun = r.controls[0].center
      return Math.abs(art.x - sun.x - 8) < 0.001 && Math.abs(art.y - sun.y + 15) < 0.001
    })
    const host = document.createElement('div')
    document.body.append(host)
    const view = connected(host, project)
    const fallback = view.report.fallbackReasons.map((i) => i.code)
    view.destroy()
    return [follows, sweep.issues.find((i) => i.keys.includes('bar'))?.values, fallback]
  })
  assert.deepEqual(checks, [true, [60], ['obstructed']])
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(resolve('docs/research/layout-lab/connected.html')).href + '#orbit')
  await page.click('#buildSite')
  await page.fill('#linkTitle', 'The star room')
  await page.fill('#linkText', 'Look up!')
  await page.fill('#linkId', 'sky-room')
  await page.press('#linkId', 'Tab')
  assert.equal(await page.inputValue('#linkTitle'), 'The star room')
  assert.equal(await page.inputValue('#linkText'), 'Look up!')
  await page.click('#linkApply')
  assert.match(await page.innerText('#linkStatus'), /both layouts/)
  await page.selectOption('#linkSign', { index: 1 })
  await page.selectOption('#linkKind', 'dialog')
  await page.fill('#linkTitle', 'Hint')
  await page.click('#linkApply')
  await page.selectOption('#linkSign', { index: 0 })
  await page.selectOption('#linkNext', { index: 1 })
  await page.click('#linkApply')
  await page.click('#trySite')
  const preview = page.frameLocator('#sitePreview iframe')
  assert.equal(
    await preview
      .locator('#drawing .pr-hit')
      .first()
      .evaluate((n) => getComputedStyle(n).backgroundColor),
    'rgba(0, 0, 0, 0)'
  )
  await preview.locator('#drawing button[data-destination]').first().click()
  assert.equal(
    await preview.locator('section[aria-label="The star room"] p').innerText(),
    'Look up!'
  )
  await preview.getByRole('button', { name: 'Hint' }).first().click()
  await preview.locator('dialog[open] button').click()
  await page.click('#sitePreview form button')
  await page.click('#roomBox form button')
  await page.click('#save')
  const exportFile = async (name) => {
    const ready = page.waitForEvent('download')
    await page.click('#' + name)
    const file = await ready,
      dest = join(dir, file.suggestedFilename())
    await file.saveAs(dest)
    return dest
  }
  const html = await exportFile('html'),
    zip = await exportFile('zip')
  execFileSync('unzip', ['-q', zip, '-d', dir])
  assert.equal(JSON.parse(await readFile(join(dir, 'project.json'), 'utf8')).destinations.length, 2)
  for (const file of [html, join(dir, 'index.html')]) {
    await page.goto(pathToFileURL(file).href)
    await page.waitForSelector('#drawing button')
    await page.getByRole('link', { name: 'The star room' }).click()
    await page.locator('section[aria-label="The star room"] button').click()
    await page.waitForSelector('dialog[open]')
    await page.keyboard.press('Escape')
    await page.locator('section[aria-label="The star room"] a').click()
    await page.waitForSelector('#drawing button')
    await page.setViewportSize({ width: 390, height: 844 })
    await page.locator('#drawing button[data-destination]').first().click()
    await page.waitForSelector('section[aria-label="The star room"]:visible')
  }
  assert.deepEqual(errors, [])
  console.log(
    engine.name(),
    'navigation, history, focus, movement, preview and offline room exports passed'
  )
} finally {
  await browser.close()
  await rm(dir, { recursive: true, force: true })
}
