// Run locally under the same project path as Pages, or against the live deployment.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import demos from '../gallery/catalog.js'
import { treehouse } from './treehouse.mjs'

const live = process.argv.includes('--live')
const catalog = JSON.parse(await readFile(new URL('../catalog.json', import.meta.url)))
const release = JSON.parse(await readFile(new URL('../package.json', import.meta.url))).version
const site = new URL('https://dills122.github.io/playroom/')
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
}
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://127.0.0.1').pathname
  if (!path.startsWith(site.pathname)) return res.writeHead(404).end()
  const file = path.slice(site.pathname.length) + (path.endsWith('/') ? 'index.html' : '')
  const type = types[extname(file)]
  if (!type || !/^[a-zA-Z0-9_.\/-]+$/.test(file)) return res.writeHead(404).end()
  try {
    const data = await readFile(new URL('../' + file, import.meta.url))
    res.writeHead(200, { 'content-type': type }).end(data)
  } catch {
    res.writeHead(404).end()
  }
})
const browser = await chromium.launch()
try {
  if (!live) {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    site.protocol = 'http:'
    site.host = '127.0.0.1:' + server.address().port
  }
  if (!live) await treehouse(browser, site)
  const failures = []
  const page = await browser.newPage({
    viewport: { width: 1180, height: 760 },
    reducedMotion: 'reduce',
  })
  page.on('pageerror', (e) => failures.push(e.message))
  page.on('requestfailed', (r) => failures.push(r.url() + ' ' + r.failure().errorText))
  page.on('response', (r) => {
    if (r.status() >= 400) failures.push(r.url() + ' ' + r.status())
  })
  // Navigation can finish before lazy thumbnails start. Decode them before
  // navigating again so a canceled transfer cannot mask a missing asset.
  async function checkAssets(path, scope = page) {
    await scope.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(
        [...document.images].map((img) => {
          img.loading = 'eager'
          return img.decode().catch((error) => {
            throw Error(document.URL + ' could not decode ' + (img.currentSrc || img.src) + ' · ' + error.message)
          })
        })
      )
    })
    assert.deepEqual(failures, [], path)
  }
  async function open(path) {
    // A hash-only jump does not make a new HTTP request. Test every permalink cold.
    if (path.startsWith('docs/components/')) await page.goto('about:blank')
    const response = await page.goto(new URL(path, site).href)
    assert.ok(response, 'Expected a document navigation to ' + path + ', landed on ' + page.url())
    assert.equal(response.status(), 200, path)
    if (path.startsWith('docs/components/')) {
      const key = path.split('#')[1].split('?')[0]
      await page.locator('#catalog [aria-current][href*="#' + key + '"]').waitFor()
      await page.frameLocator('#example').locator('main').waitFor()
    }
    await checkAssets(path)
  }
  await open('')
  await page.waitForSelector('#drawing .pr-hit')
  assert.equal(catalog.version, release)
  assert.equal(await page.innerText('#version'), 'v' + release + ' ↗')
  const description = await page.getAttribute('meta[name="description"]', 'content')
  assert.ok(description.includes(Object.keys(catalog.guides).length + ' component guides'))
  assert.ok(description.includes(demos.length + ' working demos'))
  await page.locator('#dial').press('End')
  assert.match(await page.getAttribute('#editSketch', 'href'), /value=100/)
  assert.equal(
    await page.locator('link[rel="canonical"]').getAttribute('href'),
    'https://dills122.github.io/playroom/'
  )
  assert.equal(
    await page.locator('.gallery-link').evaluate((el) => el.href),
    new URL('gallery/index.html', site).href
  )
  assert.equal(await page.locator('a[href="docs/v0.12/index.html"]').count(), 1)
  assert.equal(await page.locator('a[href="wireframes/index.html"]').count(), 1)
  await open('showcase/')
  await page.waitForSelector('#campScene[data-ready]')
  const paletteCount = await page.locator('#palettes button').count()
  assert.equal(paletteCount, catalog.presets.length)
  assert.ok((await page.getAttribute('meta[name="description"]', 'content')).includes(paletteCount + ' palettes'))
  assert.equal(await page.innerText('.workshop .pr-chip'), 'v' + release)
  assert.equal(await page.locator('#componentMenu button').count(), 32)
  await page.click('[data-preset="garden"]')
  assert.equal(await page.getAttribute('body', 'data-playroom'), 'garden')
  await page.click('#demoLink')
  await page.waitForURL('**/gallery/index.html#?component=scene')
  await page.waitForSelector('.entry')
  assert.equal(await page.locator('.entry').count(), 5)
  await checkAssets('scene thumbnails')
  await open('gallery/')
  assert.equal(await page.locator('a[href="../wireframes/index.html#all"]').count(), 1)
  assert.equal(await page.locator('.entry').count(), demos.length)
  const demo = page.frameLocator('#demo')
  // The featured card, its direct URL and its in-gallery preview share one office.
  const office = 'adventures/lady-international/index.html'
  const featured = page.locator('#cards .entry').first()
  assert.equal(await featured.getAttribute('data-key'), 'lady-international')
  assert.equal(await featured.locator('.actions a').evaluate(a => a.href), new URL(office, site).href)
  await featured.locator('[data-parts]').click()
  await page.locator('#partsList a[href$="#connected"]').waitFor()
  assert.match(await page.getAttribute('#study a', 'href'), /lady-international\/README\.md$/)
  await page.click('#inspect')
  const safe = demo.locator('#floor .pr-hit[data-key="budapest"]')
  await safe.waitFor()
  const tip = demo.locator('#tip')
  const safeRing = demo.locator('#floor [data-layer="budapest"][data-partner] .pr-hit-ring')
  await demo.locator('#directory [data-key="budapest"]').focus()
  assert.ok(await safeRing.isVisible())
  assert.match(await tip.textContent(), /Budapest/)
  await demo.locator('#floor .pr-hit[data-key="prague"]').hover()
  assert.ok(await demo.locator('#directory [data-key="prague"][data-partner]').isVisible())
  assert.match(await tip.textContent(), /Prague/)
  await demo.locator('#brand').hover()
  assert.ok(await safeRing.isVisible())
  assert.match(await tip.textContent(), /Budapest/)
  await demo.locator('#clues').focus()
  assert.equal(await demo.locator('#directory [data-partner]').count(), 0)
  assert.match(await tip.textContent(), /Explore the office/)
  const mute = demo.locator('#office [data-pr-sound]')
  if (await mute.getAttribute('aria-pressed') === 'true') await mute.click()
  assert.equal(await demo.locator('#movie').evaluate(video => video.muted), true)
  await safe.click()
  await demo.locator('#file[open] #stills img').first().waitFor()
  assert.equal(await demo.locator('#file [data-pr-sound]').getAttribute('aria-pressed'), 'false')
  await demo.locator('#file [data-pr-sound]').click()
  assert.equal(await mute.getAttribute('aria-pressed'), 'true')
  assert.equal(await demo.locator('#movie').evaluate(video => video.muted), false)
  assert.equal(await demo.locator('#directory [data-pr-discovery][data-pr-discovered]').count(), 1)
  assert.equal(await demo.locator('#directory [data-pr-discovered]').getAttribute('data-key'), 'budapest')
  assert.equal(await demo.locator('#directory [data-pr-discovery]:not([data-pr-discovered])[data-pr-visited]').count(), 0)
  assert.equal(await demo.locator('#ledger').textContent(), '1 of 3 files opened')
  await demo.locator('button[data-key="witness"]').click()
  assert.ok(await demo.locator('#paper').isVisible())
  // CI uses reduced motion and may have no H.264 decoder. Check the actual MP4s too.
  for (const city of ['budapest', 'prague', 'warsaw']) {
    // Switching files or closing the preview can cancel an in-flight still on Pages.
    assert.equal(await demo.locator(`#stills[data-id="${city}"] img`).count(), 3, city)
    await checkAssets('Lady International ' + city, demo.locator('body'))
    const film = await demo.locator('#download').evaluate(a => a.href)
    assert.equal(film, new URL('films/' + city + '.mp4', new URL(office, site)).href)
    const response = await page.request.get(film, { headers: { Range: 'bytes=0-31' } })
    assert.ok(response.ok(), film)
    assert.equal((await response.body()).toString('ascii', 4, 8), 'ftyp', film)
    if (city !== 'warsaw') await demo.locator('#next').click()
  }
  assert.equal(await demo.locator('#ledger').textContent(), '3 of 3 files opened')
  assert.equal(await demo.locator('#trips [data-pr-discovered]').count(), 3)
  await demo.locator('#file [data-pr-close]').click()
  await demo.locator('#directory [data-key="map"]').click()
  await demo.locator('#trips [data-pr-discovery="prague"]').click()
  await demo.locator('#file[open] #stills[data-id="prague"] img').first().waitFor()
  await checkAssets('Lady International reopened case', demo.locator('body'))
  assert.equal(await demo.locator('#ledger').textContent(), '3 of 3 files opened')
  await demo.locator('#file [data-pr-close]').click()
  await page.click('#close')
  await page.waitForURL(new URL('gallery/', site).href)
  console.log('Lady International featured preview, eyewitness panel and all three films passed')
  await page.click('.entry[data-key="maplewood"] .preview')
  await demo.locator('#school[data-ready]').waitFor()
  await checkAssets('school preview', demo.locator('body'))
  await demo.locator('[data-room="1"]').click()
  assert.ok(await demo.locator('#room').isVisible())
  await page.click('#widths button:nth-child(2)')
  assert.equal(await demo.locator('body').evaluate(() => innerWidth), 375)
  await page.click('#close')
  // The dialog's queued close event clears the frame and traverses history.
  // Wait for the original listing before starting an unrelated navigation.
  await page.waitForURL(new URL('gallery/', site).href)
  assert.equal(await page.getAttribute('#demo', 'src'), null)
  console.log('Workshop, gallery, scene filters and interactive phone preview passed')
  await open('docs/research/layout-lab/')
  await page.click('a[href="../../../wireframes/index.html#all"]')
  await page.waitForSelector('#catalog[open]')
  await checkAssets('Wireframes from Layout Lab')
  await open('wireframes/')
  await page.click('#browseAll')
  assert.equal(await page.locator('#tiles article').count(), 24)
  await page.click('#tiles [href="#gears"]')
  await page.waitForSelector('[data-layout="gears"] #board[data-arranged]')
  await page.locator('#dial').press('End')
  await page.click('#guides')
  assert.equal(await page.locator('#overlay circle').count(), 15)
  await page.click('#editLab')
  await page.waitForSelector('#board .pr-hit')
  assert.equal(await page.locator('#board .pr-hit').count(),15)
  await page.click('#tall')
  assert.equal(await page.locator('#board .pr-hit').count(),14)
  await page.click('#stress')
  assert.match(await page.innerText('#summary'),/101 slider/)
  await page.selectOption('#add', 'Picture')
  await page.waitForSelector('#board [aria-label="Lucky star"]')
  await page.getByRole('button', { name: 'Find free space' }).click()
  assert.match(await page.innerText('#hint'), /101 slider positions/)
  await page.getByLabel('Picture role').selectOption('reserve')
  assert.equal(await page.locator('#board .pr-hit').count(),14)
  await checkAssets('Connected starters in Layout Lab')
  await open('docs/v0.12/')
  await page.waitForSelector('#artboard[data-arranged]')
  await page.locator('.rc-tuner').press('Home')
  assert.match(await page.innerText('.rc-show'), /Storm Watch/)
  await page.click('[data-rc="swap"]')
  await page.click('[data-station-role="air"]')
  assert.equal(await page.innerText('.rc-window[open] h2'), 'Storm Watch')
  await page.keyboard.press('Escape')
  await page.click('[data-text-only]')
  await page.click('.pr-directory [data-key="sign7"]')
  assert.equal(await page.innerText('.rc-window[open] h2'), 'Sound studio')
  await page.keyboard.press('Escape')
  await open('docs/research/where-links-live/')
  assert.equal(await page.locator('#cards article').count(),25)
  for (const path of [
    'docs/research/',
    'sites/',
    'after-school/',
    'worlds/',
    'docs/elements/',
    'examples/',
    'docs/v0.4/',
    'docs/v0.5/',
    'docs/v0.6/',
    'docs/v0.7/',
    'docs/v0.8/',
    'docs/v0.9/',
    'docs/v0.11/',
    'docs/theme-studio/',
    'docs/components/#arch',
    'docs/research/docs-field-guide/',
    'docs/components/#orb?style=railroad',
    'docs/components/#object',
    'docs/components/#select',
    'designer/',
    'docs/research/kids-web-atlas/',
    'docs/research/cd-rom-shelf/',
    ...demos.map((d) => d.path),
  ]) {
    await open(path)
    assert.ok(await page.title(), path)
  }
  // A child page adds its own entry to the joint browser history. Closing
  // the preview must leave a shareable list URL even after a second page.
  await open('gallery/#?collection=After+School')
  await page.locator('.entry[data-key="fffbi"] [data-preview]').first().click()
  await demo.getByRole('link', { name: 'Agent Flo, Surveillance', exact: true }).click()
  await demo.locator('a[href="../reports/041-flo.html"]').first().waitFor()
  await checkAssets('inside the bureau', demo.locator('body'))
  await page.click('#close')
  await page.waitForURL(new URL('gallery/#?collection=After+School', site).href)
  assert.equal(await page.locator('.entry').count(), 6)
  await open('404.html')
  assert.equal(
    await page
      .locator('main a')
      .first()
      .evaluate((el) => el.href),
    site.href
  )
  assert.deepEqual(failures, [])
  console.log(
    'Checked the component guide, the research guides and Radio Club, the comparison, all ' +
      demos.length +
      ' demos and the 404 page on ' +
      site.href
  )
} finally {
  await browser.close()
  if (server.listening) server.close()
}
