import { chromium, firefox, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
const require = createRequire(import.meta.url)
const art = require('playroom-theme/art.js')
const esm = await import('playroom-theme/art')
assert.deepEqual(Object.keys(art).sort(), Object.keys(esm).sort())
const engine = process.argv.includes('--webkit')
  ? webkit
  : process.argv.includes('--firefox')
  ? firefox
  : chromium
const browser = await engine.launch()
const errors = []
try {
  const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' })
  page.setDefaultTimeout(5500)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('requestfailed', (r) => errors.push(r.url() + ' ' + r.failure().errorText))
  const tick = () =>
    page.evaluate(async () => {
      await document.fonts.ready
      for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame)
    })
  const click = async (text) => page.getByRole('button', { name: text, exact: true }).click()
  for (const name of ['canopy', 'sonar', 'papermoon']) {
    await page.goto(pathToFileURL('adventures/' + name + '/index.html').href)
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [480, 640],
      [640, 360],
      [740, 750],
      [768, 960],
      [800, 600],
      [844, 390],
      [1024, 768],
      [1120, 748],
      [1180, 760],
      [1280, 720],
    ]) {
      await page.setViewportSize({ width, height })
      await tick()
      const result = await page.evaluate(() => {
        const missed = [...document.querySelectorAll('main .pr-anchor')]
          .filter((el) => {
            const { left, top, width, height } = el.getBoundingClientRect()
            return (
              Math.min(width, height) < 43.5 ||
              !el.contains(document.elementFromPoint(left + width / 2, top + height / 2))
            )
          })
          .map((el) => el.textContent)
        return {
          missed,
          horizontal: document.documentElement.scrollWidth > innerWidth + 1,
          vertical: document.documentElement.scrollHeight > innerHeight + 1,
          fallback:
            document.querySelector('.pr-composition[data-fallback]')?.dataset.fallback || '',
        }
      })
      assert.deepEqual(
        result,
        { missed: [], horizontal: false, vertical: false, fallback: '' },
        name + ' ' + width
      )
    }
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
    const audit = await page.evaluate(async () =>
      (
        await axe.run(document, {
          preload: false,
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
        })
      ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)])
    )
    assert.deepEqual(audit, [], name)
    await page.setViewportSize({ width: 375, height: 667 })
    await tick()
    if (name === 'canopy') {
      assert.equal(await page.getByRole('heading', { name: 'Canopy Courier' }).count(), 1)
      assert.match(await page.getAttribute('.pr-thread path:first-child', 'd'), /^M.+Q.+Q/)
      await click('Bunny')
      assert.match(await page.textContent('#hint'), /antennae/)
      for (const species of ['Bee', 'Bunny', 'Owl']) await click(species)
      assert.match(await page.textContent('#progress'), /3 of 3/)
      await click('Again')
      assert.match(await page.textContent('#progress'), /1 of 3/)
      assert.equal(await page.locator('[data-stamped]').count(), 0)
    }
    if (name === 'sonar') {
      await click('Ray')
      assert.match(await page.textContent('#message'), /Try another/)
      await click('Squid')
      await page.locator('.station').first().focus()
      await page.keyboard.press('ArrowRight')
      assert.equal(await page.textContent('#channel'), 'Channel 2')
      await click('Turtle')
      await page.locator('.station').nth(1).focus()
      await page.keyboard.press('End')
      assert.equal(await page.textContent('#channel'), 'Channel 3')
      await click('Ray')
      assert.equal(await page.locator('.lit').count(), 3)
      assert.match(await page.textContent('#message'), /Mission complete/)
      await click('Reset log')
      assert.equal(await page.textContent('#count'), '0 of 3 logged')
      assert.equal(await page.locator('.station[aria-pressed=true]').count(), 1)
    }
    if (name === 'papermoon') {
      for (const actor of ['Pip', 'Fern'])
        for (const place of ['Snow', 'Sea']) {
          await click(actor)
          await click(place)
          assert.match(await page.innerText('#first'), new RegExp(actor))
          assert.match(await page.innerText('#first'), new RegExp(place.toLowerCase()))
          await click('Turn page')
          await click('Back')
          assert.equal(await page.locator('[data-page]:visible').count(), 1)
          await click('Turn page')
          assert.match(await page.innerText('#last'), actor === 'Fern' ? /crown/ : /wand/)
          await click('Play again')
        }
    }
  }
  // Initialize and dispose the independent helpers outside of the demos.
  const state = await page.evaluate(() => {
    const root = document.createElement('section')
    document.body.append(root)
    root.innerHTML =
      '<h2 class="pr-arch">Star &amp; Sun</h2><button data-station>One</button><button data-station disabled>Two</button><button data-station>Three</button><p data-page>Page one</p><p data-page hidden>Page two</p><button data-prev>Back</button><button data-next>Next</button>'
    const title = Playroom.archedTitle(root.querySelector('h2'))
    const dial = Playroom.sceneDial(root)
    const book = Playroom.turnPage(root, { loop: true })
    const one = root.querySelector('button')
    one.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    const selected = dial.index
    const skipped = !dial.select(1)
    book.select(-1)
    const last = book.index
    title.destroy()
    book.destroy()
    dial.destroy()
    const disposed =
      root.querySelectorAll('svg,[aria-pressed],[data-enter]').length === 0 &&
      !book.select(1) &&
      !dial.select(2) &&
      root.querySelector('[data-page]').nextElementSibling.hidden
    root.remove()
    return { selected, skipped, last, disposed }
  })
  assert.deepEqual(state, { selected: 2, skipped: true, last: 1, disposed: true })
  assert.deepEqual(errors, [])
  console.log(
    'Three illustrated scenes passed at 12 sizes, including nested controls, all story branches, keyboard and teardown.'
  )
} finally {
  await browser.close()
}
