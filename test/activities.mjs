import { gallery } from './gallery.mjs'
import { adventures } from './adventures.mjs'
import { kidsWeb } from './web.mjs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)

async function verifyLayout(page, slug) {
  await page.evaluate(async () => {
    for (const img of document.images) img.loading = 'eager'
    await Promise.all([...document.images].map((img) => img.decode()))
    await document.fonts.ready
  })
  assert.equal(await page.locator('h1').count(), 1, slug)
  for (const href of await page.locator('a[href]').evaluateAll((links) => links.map((a) => a.href))) {
    const url = new URL(href)
    if (url.protocol === 'https:') {
      assert.ok(
        href.startsWith('https://dills122.github.io/playroom/docs/research/') ||
          require('../gallery/catalog.js').some(
            (d) => d.collection === 'Complete sites' && href === 'https://dills122.github.io/playroom/' + d.path
          ) ||
          [
            'https://github.com/dills122/playroom',
            'https://github.com/dills122/playroom/releases/tag/v' + require('../package.json').version,
            'https://github.com/dills122/playroom#readme',
            'https://github.com/dills122/playroom/blob/main/ASSETS.md',
            'https://github.com/dills122/playroom#print-and-png-recipes',
            'https://github.com/dills122/playroom/archive/refs/heads/main.zip',
            'https://www.npmjs.com/package/playroom-theme',
          ].includes(href),
        href
      )
      continue
    }
    assert.equal(url.protocol, 'file:', href)
    assert.ok(existsSync(fileURLToPath(url)), href)
  }
  for (const width of [320, 375, 414, 768, 1180]) {
    await page.setViewportSize({ width, height: 805 })
    const overflow = await page.evaluate(() =>
      [...document.querySelectorAll('body *')]
        .filter((el) => {
          const box = el.getBoundingClientRect()
          return (
            box.width > 0 &&
            (box.left < -1 ||
              box.right > innerWidth + 1 ||
              (el.matches('button,select,nav a,.pr-heading,.pr-display,.pr-choice,.title') &&
                el.scrollWidth > el.clientWidth + 2))
          )
        })
        .map((el) => el.tagName + '#' + (el.id || el.className))
    )
    assert.deepEqual(overflow, [], slug + ' at ' + width + 'px: ' + overflow.join(', '))
  }
}

export async function activities(page, open) {
  const click = (selector) => page.click(selector)
  const read = (selector) => page.innerText(selector)
  const text = async (selector, pattern) => assert.match(await read(selector), pattern)
  const range = (selector, n) =>
    page.locator(selector).evaluate((input, value) => {
      input.value = value
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }, String(n))
  const press = (name) => page.getByRole('button', { name, exact: true }).click()
  const checkPrint = async (selector) => {
    await page.evaluate(() => {
      window.print = () => (document.body.dataset.printed = 'yes')
    })
    await click('#print')
    assert.equal(await page.getAttribute('body', 'data-printed'), 'yes')
    await page.emulateMedia({ media: 'print' })
    assert.ok(await page.isVisible(selector))
    assert.ok(await page.isHidden('.guide'))
    await page.emulateMedia({ media: 'screen' })
  }
  const checks = {
    async tidepool() {
      await page.fill('#notes', 'Bumpy arms')
      for (let n = 0; n < 4; n++) {
        await click('#spot')
        await click('#next')
      }
      await text('#total', /All four/)
      assert.equal(await page.inputValue('#notes'), 'Bumpy arms')
      assert.ok(await page.isDisabled('#spot'))
    },
    async quilt() {
      await click('#mirror')
      await press('violet')
      await click('#quilt button:first-child')
      assert.match(await page.getAttribute('#quilt button:nth-child(8)', 'aria-label'), /violet/)
      await page.keyboard.press('ArrowDown')
      assert.match(await page.getAttribute('#quilt button:focus', 'aria-label'), /Row 2, column 1/)
      await click('#undo')
      assert.match(await page.getAttribute('#quilt button:first-child', 'aria-label'), /aqua/)
      const [download] = await Promise.all([page.waitForEvent('download'), click('#save')])
      assert.equal(download.suggestedFilename(), 'my-quilt.png')
      assert.equal(await download.failure(), null)
    },
    async pancakes() {
      await click('#ingredients input')
      await range('#plates', 6)
      await text('#yield', /12 pancakes/)
      await text('#ingredients', /1½ cups/)
      assert.ok(await page.isChecked('#ingredients input'))
    },
    async space() {
      await press('Jupiter')
      await text('#position', /5 of 8/)
      await click('#out')
      await text('#name', /Saturn/)
      await press('Neptune')
      assert.ok(await page.isDisabled('#out'))
    },
    async library() {
      await page.fill('#search', 'breakfast')
      await text('#count', /^1 of 4$/)
      await click('article button')
      await text('#book', /One Last Toot/)
      await click('#turn')
      await text('#number', /2 \/ 3/)
      await page.keyboard.press('Escape')
      assert.ok(await page.isHidden('dialog'))
      assert.ok(await page.locator('article button').evaluate((b) => b === document.activeElement))
      await page.fill('#search', 'tomatoes')
      assert.ok(await page.isVisible('#empty'))
      assert.equal(await page.locator('article').count(), 0)
      await press('Show all')
      await page.waitForSelector('article')
      await press('Read Moon for Two')
      await text('#number', /^1 \/ 3$/)
      await text('#story', /telescope/)
      for (let i = 0; i < 3; i++) await click('#turn')
      assert.ok(await page.isHidden('dialog'))
      await text('#count', /^4 of 4$/)
    },
    async garden() {
      await press('Tomato')
      await click('#plot button:nth-child(3)')
      await text('#count', /Tomato · 3/)
      await press('Erase')
      await click('#plot button:nth-child(3)')
      await text('#count', /Empty · 5/)
    },
    async cinema() {
      assert.ok(await page.isDisabled('#seats button:nth-child(2)'))
      await press('A1')
      await press('D2')
      await text('#price', /\$10/)
      await click('#preview')
      await text('#slips', /Seat D2/)
      await page.keyboard.press('Escape')
      await press('A1')
      await text('#price', /\$5/)
    },
    async fossil() {
      const count = await page.locator('#sand button:enabled').count()
      for (let i = 0; i < count; i++) await click('#sweep')
      assert.ok(await page.isDisabled('#sweep'))
      await click('[value=Triceratops]')
      await text('#answer', /Yes/)
      await click('#reset')
      assert.equal(await page.locator('#sand button:enabled').count(), count)
    },
    async post() {
      await page.fill('#message', 'Hello <friend>!')
      await text('#copy', /Hello <friend>!/)
      await click('button[aria-pressed]:last-child')
      assert.match(await page.getAttribute('#front', 'src'), /fox.webp/)
      await text('#position', /^4 \/ 4$/)
      await click('#next')
      assert.equal(new URL(page.url()).hash, '#picture/harbor')
      assert.equal(await page.getAttribute('#scenes [aria-pressed=true]', 'data-key'), 'harbor')
      await page.goBack()
      await page.waitForSelector('#scenes [data-key=woods][aria-pressed=true]')
      await text('#copy', /Hello <friend>!/)
      await checkPrint('.postcard')
    },
    async clock() {
      await range('#hours', 7)
      await range('#minutes', 30)
      await click('#check')
      await text('#feedback', /Exactly right/)
      assert.equal(await page.getAttribute('#short', 'transform'), 'rotate(225)')
      await click('#next')
      await text('#challenge', /9:00/)
    },
    async camp() {
      await page.fill('#item', 'Compass')
      await page.press('#item', 'Enter')
      await page.getByLabel('Compass', { exact: true }).check()
      await text('#count', /1 of 7/)
      await press('Remove Compass')
      await text('#count', /0 of 6/)
    },
    async train() {
      for (const word of ['The', 'train', 'crosses', 'the', 'bridge.']) {
        await page.locator('#yard').getByRole('button', { name: word, exact: true }).click()
      }
      await click('#check')
      await text('#status', /All aboard/)
      await click('#next')
      await text('#level', /2 of 4/)
    },
    async market() {
      await click('[value="25"]')
      await click('[value="10"]')
      await click('#buy')
      await text('#hint', /Exact change/)
      await click('#buy')
      await text('#cost', /62¢/)
    },
    async weather() {
      await page.locator('#chart [data-key=Tue]').press('Space')
      assert.equal(await page.inputValue('#day'), 'Tue')
      assert.equal(await page.inputValue('#temp'), '12')
      await page.selectOption('#day', 'Sat')
      assert.equal(await page.getAttribute('#chart [aria-pressed=true]', 'data-key'), 'Sat')
      await page.fill('#temp', '-3')
      await page.selectOption('#sky', 'Snowy')
      await press('Log day')
      await text('#summary', /Low -3°C/)
      await click('#clear')
      await text('#summary', /1 of 7/)
      await click('#clear')
      await text('#summary', /No readings/)
    },
    async club() {
      await page.locator('fieldset input').first().check()
      await page.getByLabel('Print a leaf').check()
      await page.getByLabel('Build a kite').check()
      await text('ol', /Build a kite/)
      await checkPrint('ol')
      await click('#reset')
      assert.ok(await page.isDisabled('#print'))
    },
  }
  const issues = []
  async function audit(slug) {
    await verifyLayout(page, slug)
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
    const violations = await page.evaluate(async () =>
      (
        await window.axe.run(document, {
          // The browser already loaded the stylesheets. file: pages cannot fetch them again via XHR.
          preload: false,
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
        })
      ).violations.map((rule) => [rule.id, rule.nodes.map((node) => node.target)])
    )
    if (violations.length) issues.push([slug, violations])
  }
  await open('showcase/index.html')
  await audit('workshop')
  await gallery(page, open, audit)
  await open('example.html')
  await audit('Story Spinner')
  await open('examples/index.html')
  await audit('gallery')
  const links = await page
    .locator('.activity')
    .evaluateAll((items) => items.map((item) => item.getAttribute('href')))
  assert.equal(links.length, 15)
  assert.deepEqual(
    links,
    Object.keys(checks).map((slug) => slug + '/index.html')
  )
  await press('Read')
  assert.equal(await page.locator('.activity:visible').count(), 2)
  await press('All')
  for (const [slug, run] of Object.entries(checks)) {
    await open('examples/' + slug + '/index.html')
    await audit(slug)
    await run()
    console.log('Checked ' + slug)
  }
  await adventures(page, open, audit)
  await kidsWeb(page, open, audit)
  assert.deepEqual(issues, [], JSON.stringify(issues))
}
