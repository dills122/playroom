import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const demos = require('../gallery/catalog.js')
export async function gallery(page, open, audit) {
  await open('showcase/index.html')
  await page.click('#demoLink')
  await page.waitForURL('**/gallery/index.html#?component=scene')
  const count = async (n) => assert.equal(await page.locator('.entry').count(), n)
  await count(3)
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
  const paths = await page
    .locator('.actions a')
    .evaluateAll((links) => links.map((a) => a.getAttribute('href')))
  assert.deepEqual(
    paths,
    demos.map((d) => '../' + d.path)
  )
  const components = await page.evaluate(() => componentsByDemo)
  for (const demo of demos) {
    const html = readFileSync(new URL('../' + demo.path, import.meta.url), 'utf8')
    for (const [key, [, ids]] of Object.entries(components)) {
      const found =
        key === 'thread'
          ? html.includes('Playroom.thread(')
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
  await page.fill('#search', 'pr-swatch')
  await count(2)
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
  await count(3)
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
  await page.click('#filters [type=reset]')
  await page.selectOption('#order', 'name')
  assert.equal(await page.innerText('.entry:first-child h3'), 'Blink-O-Matic')
  await page.selectOption('#order', 'featured')
  await page.click('.entry:first-child .preview')
  for (const [i, d] of demos.entries()) {
    if (i) await page.click('#next')
    await loaded()
    assert.equal(await page.innerText('#title'), d.name)
    assert.equal(
      await page.getAttribute('#source', 'href'),
      'https://github.com/dills122/playroom/blob/main/' + d.path
    )
    assert.ok(await page.locator('#partsList a').count(), d.name + ' has component recipes')
    assert.ok((await page.getAttribute('#demo', 'src')).endsWith('/' + d.path))
    assert.ok((await page.getAttribute('#launch', 'href')).endsWith('/' + d.path))
  }
  await page.click('#next')
  await loaded()
  await page.click('#prev')
  await loaded()
  assert.equal(await page.innerText('#title'), demos.at(-1).name)
  await page.keyboard.press('Escape')
  assert.ok(await page.isHidden('#viewer'))
  console.log(
    'Gallery filters, ' +
      demos.length +
      ' previews, local stars, live resizing and component links passed'
  )
}
