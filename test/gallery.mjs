import assert from 'node:assert/strict'
import sourceFor from '../scripts/example-markup.cjs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const demos = require('../gallery/catalog.js')
export async function gallery(page, open, audit) {
  await open('showcase/index.html')
  await page.click('#demoLink')
  await page.waitForURL('**/gallery/index.html#?component=scene')
  const count = async (n) => assert.equal(await page.locator('.entry').count(), n)
  await count(5)
  await page.click('#filters [type=reset]')
  await count(demos.length)
  const loadPreviews = () =>
    page.evaluate(async () => {
      await Promise.all(
        [...document.images].map((img) => {
          img.loading = 'eager'
          return img.decode()
        })
      )
    })
  await loadPreviews()
  await page.click('#capsule')
  await count(12)
  await loadPreviews()
  await page.reload()
  await count(12)
  await loadPreviews()
  assert.equal(await page.inputValue('#collection'), 'Time capsule')
  await page.click('#filters [type=reset]')
  await count(demos.length)
  await audit('Demo gallery')
  assert.equal(new Set(demos.map((d) => d.path)).size, demos.length)
  const offline = (d) => d.collection === 'Complete sites' && d.id !== 'sprung-floor'
  const paths = await page
    .locator('.actions a')
    .evaluateAll((links) => links.map((a) => a.getAttribute('href')))
  assert.deepEqual(
    paths,
    demos.map((d) => offline(d) ? 'https://dills122.github.io/playroom/' + d.path : '../' + d.path)
  )
  const components = await page.evaluate(() => componentsByDemo)
  for (const demo of demos) {
    const html = sourceFor(demo)
    for (const [key, [, ids]] of Object.entries(components)) {
      const found =
        key === 'thread'
          ? html.includes('Playroom.thread(')
          : key === 'link-controls'
            ? html.includes('dist/links.js') && html.includes('Playroom.linkControls')
          : key === 'radio'
            ? /type=["']radio["']/.test(html)
            : key === 'select'
              ? /<select\b/i.test(html) && html.includes('pr-input')
              : ['atlas', 'question'].includes(key)
                ? html.includes('dist/' + key + '.js')
                : key === 'reactions'
                  ? html.includes('dist/reactions.css')
                  : new RegExp('(?<![-\\w])pr-' + key + '(?![\\w-])').test(html)
      assert.equal(ids.includes(demo.id), found, demo.name + ' ' + key)
    }
  }
  if (process.env.CAPTURE) await page.screenshot({ path: 'docs/gallery.png' })
  assert.equal(await page.getAttribute('#cards .entry:first-child', 'data-key'), 'lady-international')
  assert.deepEqual(demos.slice(1, 7).map(d => d.collection), Array(6).fill('After School'))
  await page.selectOption('#collection', 'After School')
  await count(6)
  assert.equal(await page.innerText('.entry:first-child [data-field="palette"]'), '8 pages')
  await loadPreviews()
  await page.reload()
  await count(6)
  await page.click('#filters [type=reset]')
  await page.fill('#search', 'React 19')
  await count(1)
  assert.equal(await page.innerText('.entry h3'), 'Cone Six Club')
  await page.click('#filters [type=reset]')
  await page.fill('#search', 'pr-swatch')
  assert.ok(components.swatch[1].includes('barbie'), 'Bedroom palettes are indexed')
  await count(components.swatch[1].length)
  await page.selectOption('#collection', 'Activity')
  await count(1)
  await page.click('.star')
  await page.click('#saved')
  await page.reload()
  await count(1)
  assert.equal(await page.getAttribute('.star', 'aria-pressed'), 'true')
  await page.click('.star')
  await count(0)
  await page.click('#empty button')
  await count(demos.length)
  await page.selectOption('#component', 'scene')
  await count(5)
  await page.selectOption('#palette', 'Shelf')
  await count(1)
  await page.click('#surprise')
  const frame = page.frameLocator('#demo')
  async function loaded() {
    await frame.locator('h1').first().waitFor()
    await frame.locator('body').evaluate(async () => {
      if (document.readyState !== 'complete') {
        await new Promise((resolve) => window.addEventListener('load', resolve, { once: true }))
      }
      await document.fonts.ready
    })
  }
  await loaded()
  await frame.locator('[data-room="0"]').click()
  assert.ok(await frame.locator('#room').isVisible())
  await page.click('#widths button:nth-child(2)')
  assert.equal(await frame.locator('body').evaluate(() => innerWidth), 375)
  assert.ok(await frame.locator('#room').isVisible())
  await page.click('[data-width="844"]')
  assert.deepEqual(
    await frame.locator('body').evaluate(() => [innerWidth, innerHeight]),
    [844, 390]
  )
  await page.click('#close')
  await page.waitForFunction(() => location.hash.startsWith('#?'))
  await page.click('#filters [type=reset]')
  // The next preview must share the same dimensions it displays.
  await page.locator('.entry .actions .preview').nth(1).click()
  await loaded()
  assert.match(page.url(), /[?&]width=844/)
  await page.reload()
  await loaded()
  assert.equal(await page.getAttribute('[data-width="844"]', 'aria-pressed'), 'true')
  assert.equal(await frame.locator('body').evaluate(() => innerWidth), 844)
  await page.click('#close')
  await page.waitForFunction(() => !location.hash)
  await page.reload()
  await page.selectOption('#order', 'name')
  assert.equal(await page.innerText('.entry:first-child h3'), 'Barbie’s Bedroom')
  await page.selectOption('#order', 'featured')
  await page.click('.entry:first-child .preview')
  for (const [i, d] of demos.entries()) {
    if (i) await page.click('#next')
    await loaded()
    assert.equal(await page.innerText('#title'), d.name)
    assert.equal(
      await page.getAttribute('#source', 'href'),
      'https://github.com/dills122/playroom/' + (d.collection === 'Complete sites'
        ? 'tree/main/test/sites/' + d.id : 'blob/main/' + d.path)
    )
    assert.ok(await page.locator('#partsList a').count(), d.name + ' has component recipes')
    const preview = offline(d) ? '/offline.html#' + d.id : '/' + d.path
    assert.ok((await page.getAttribute('#demo', 'src')).endsWith(preview), d.path)
    assert.ok((await page.getAttribute('#launch', 'href')).endsWith('/' + d.path))
  }
  await page.click('#next')
  await loaded()
  await page.click('#prev')
  await loaded()
  assert.equal(await page.innerText('#title'), demos.at(-1).name)
  await page.keyboard.press('Escape')
  assert.ok(await page.isHidden('#viewer'))
  await page.waitForFunction(() => !location.hash)
  await page.fill('#search', 'maple')
  await count(1)
  await page.press('.entry .actions .preview', 'Enter')
  await loaded()
  await page.waitForURL('**/gallery/index.html#maplewood?search=maple')
  const previewFrame = await page.locator('#demo').elementHandle()
  await page.goBack()
  await page.waitForURL('**/gallery/index.html#?search=maple')
  await page.locator('#viewer').waitFor({ state: 'hidden' })
  assert.ok(await page.locator('.entry .actions .preview').evaluate((el) => el === document.activeElement))
  await count(1)
  // Removing src on a live iframe navigates to about:blank, erasing Forward.
  await page.waitForFunction(() => !document.querySelector('#demo').hasAttribute('src'))
  assert.ok(await previewFrame.evaluate((frame) => frame === document.querySelector('#demo')))
  await previewFrame.dispose()
  await page.goForward()
  await page.waitForURL('**/gallery/index.html#maplewood?search=maple')
  await loaded()
  await page.click('#close')
  await page.waitForURL('**/gallery/index.html#?search=maple')
  await page.click('#complete')
  await page.waitForLoadState('domcontentloaded')
  assert.equal(await page.locator('#sites li').count(), 6)
  await loadPreviews()
  await page.click('#demos')
  await page.waitForURL('**/gallery/index.html#?search=maple')
  await count(1)
  const desktop = page.viewportSize()
  await page.setViewportSize({ width: 320, height: 760 })
  await page.click('#filters [type=reset]')
  await page.evaluate(() => document.fonts.ready)
  const tenth = page.locator('#cards .entry').nth(9)
  const { key, set } = await tenth.evaluate((card) => {
    card.scrollIntoView({ block: 'center' })
    return { ...card.dataset }
  })
  await page.click('#jump')
  await page.selectOption('#collection', set)
  await page.click('#apply')
  const focused = page.locator('.entry:focus-within')
  assert.equal(await focused.getAttribute('data-key'), key)
  assert.ok((await focused.boundingBox()).y > 48)
  await page.setViewportSize(desktop)
  // Restoring the desktop grid starts another row of lazy requests. Let them
  // decode before the browser suite navigates away and cancels those files.
  await loadPreviews()
  console.log(
    'Gallery filters, ' +
      demos.length +
      ' previews, local stars, live resizing and component links passed'
  )
}
