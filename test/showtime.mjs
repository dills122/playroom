import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
export async function showtime(browser) {
  const page = await browser.newPage({ offline: true, viewport: { width: 1180, height: 805 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.stack))
  page.setDefaultTimeout(4500)
  const open = (path) => page.goto(new URL('../' + path + '/index.html', import.meta.url).href)
  const click = (s) => page.click(s)
  const text = async (s, re) => assert.match(await page.innerText(s), re)
  const arranged = () => page.waitForSelector('#layout[data-arranged]')
  const fit = async (width) => {
    await page.setViewportSize({ width, height: 805 })
    await page.evaluate(async () => {
      await document.fonts.ready
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
    })
  }
  for (const id of ['saturday', 'workshop', 'moonbeam', 'designer']) {
    await open(id === 'designer' ? id : 'adventures/' + id)
    for (const width of [320, 375, 768, 1180]) {
      await fit(width)
      if (width === 1180) await arranged()
      if (width < 500) await page.waitForSelector('#layout[data-fallback=width]')
      const fits = await page.evaluate(() => {
        const a = [...document.querySelectorAll('#layout > *')].map((el) =>
          el.getBoundingClientRect()
        )
        return (
          document.documentElement.scrollWidth <= innerWidth &&
          a.every(
            (r, i) =>
              r.left >= 0 &&
              r.right <= innerWidth + 1 &&
              a
                .slice(i + 1)
                .every(
                  (b) =>
                    r.right <= b.left || r.left >= b.right || r.bottom <= b.top || r.top >= b.bottom
                )
          )
        )
      })
      assert.ok(fits, id + ' fit at ' + width)
    }
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
    const violations = await page.evaluate(async () =>
      (
        await axe.run(document, {
          preload: false,
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
        })
      ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)])
    )
    if (violations.length) errors.push([id, violations])
    console.log('Verified geometry for ' + id)
    if (id === 'saturday') {
      for (let n = 0; n < 3; n++) await click('#next')
      await text('#next', /Replay/)
      await click('#next')
      await text('#position', /1 \/ 4/)
      await click('[data-go="5"]')
      await text('#episode', /Parcel/)
      await click('[data-go="3"]')
      await click('#list button:nth-child(3)')
      await page.reload()
      await click('[data-go="0"]')
      await text('#list', /Your pick.*Parcel/)
      await page.keyboard.press('Escape')
      await page.evaluate(() => {
        window.print = () => {
          window.printed = true
        }
      })
      await click('[data-go="2"]')
      await click('#list button')
      assert.ok(await page.evaluate(() => window.printed))
      await page.emulateMedia({ media: 'print' })
      assert.ok(await page.isVisible('#sheet'))
      await page.emulateMedia({ media: 'screen' })
    } else if (id === 'workshop') {
      await click('[data-action="1"]')
      await click('[data-action="4"]')
      await text('#report', /parked/)
      await click('#repeat')
      await text('#report', /ring without/)
      await click('#fire')
      await text('#report', /Try changing/)
      for (const [i, switches, speed] of [
        [1, ['bell'], 0],
        [2, ['bell', 'lamp'], 1],
        [3, ['lamp'], 3],
      ]) {
        await click('[data-action="' + i + '"]')
        for (const button of switches) await click('#' + button)
        await page.locator('#speed').fill(String(speed))
        await click('#fire')
        await text('#report', /It works/)
      }
      await page.reload()
      assert.ok(await page.isVisible('#diploma'))
      await page.emulateMedia({ media: 'print' })
      assert.ok(await page.isVisible('#diploma'))
      assert.ok(await page.isHidden('#controls'))
      await page.emulateMedia({ media: 'screen' })
    } else if (id === 'moonbeam') {
      await click('[data-word="1"]')
      await text('#inside', /Lantern/)
      await page.keyboard.press('Escape')
      await click('#next')
      await click('#choices button:last-child')
      await text('#words', /lighthouse/)
      await click('[data-menu="1"]')
      await page.reload()
      await text('#position', /3 \/ 4/)
      await click('[data-menu="2"]')
      await text('#inside', /Lantern/)
      await page.keyboard.press('Escape')
      await click('[data-menu="0"]')
      await click('#inside button:last-child')
      await text('#name', /Hat/)
      await click('#next')
      await click('#choices button')
      await click('#next')
      await text('#next', /Again/)
    } else {
      for (const mode of ['arc', 'free', 'orbit']) {
        await click('[data-mode="' + mode + '"]')
        await arranged()
      }
      const link = page.locator('.pr-anchor').first()
      await link.focus()
      await page.keyboard.press('ArrowLeft')
      assert.match(await link.getAttribute('style'), /--pr-x/)
      const r = await link.boundingBox()
      await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2)
      await page.mouse.down()
      await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2 - 20, { steps: 3 })
      await page.mouse.up()
      assert.ok(Number(await page.inputValue('#y')) < 50)
      await page.fill('#label', '<b>Hi</b>')
      await page.fill('#target', 'javascript:alert(1)')
      await page.selectOption('#palette', 'garden')
      const output = await page.inputValue('#source')
      assert.match(output, /&lt;b&gt;/)
      assert.doesNotMatch(output, /javascript:|data-editing|data-arranged|--pr-step/)
      assert.match(output, /data-playroom="garden"/)
      await click('#phone')
      await page.waitForSelector('[data-fallback=width]')
      await click('#reset')
      await arranged()
      await page.locator('#x').fill('50')
      await page.waitForSelector('#layout[data-fallback=overlap]')
      await click('#reset')
      await page.fill('#label', 'Long label '.repeat(5))
      await page.waitForSelector('#layout[data-fallback]')
      await click('#reset')
      await click('aside summary')
      await page.setInputFiles('#image', 'adventures/workshop/art.webp')
      await page.waitForSelector('#hub img')
      await page.fill('#alt', 'My picture')
      const code = await page.inputValue('#source')
      assert.match(code, /src="art.webp"/)
      assert.doesNotMatch(code, /blob:/)
      await click('#export summary')
      const downloading = page.waitForEvent('download')
      await click('#download')
      const download = await downloading
      assert.equal(readFileSync(await download.path(), 'utf8'), code)
      const prefix = new URL('../dist/', import.meta.url).href
      const cdn = 'https://cdn.jsdelivr.net/npm/playroom-theme@' + require('../package.json').version + '/dist/'
      assert.ok(code.includes(cdn + 'composition.js'), 'Export must load the current composition helper')
      await page.goto(new URL('../example.html', import.meta.url).href)
      await page.setContent(
        code
          .replaceAll(cdn, prefix)
          .replace('src="art.webp"', 'src="adventures/workshop/art.webp"')
      )
      await arranged()
      // Match the README example, with the palette on the component itself.
      await page.evaluate(() => {
        document.querySelector('#canvas').removeAttribute('data-playroom')
        document.querySelector('#layout').dataset.playroom = 'garden'
      })
      await fit(1180)
      await arranged()
      assert.equal(
        await page.locator('#layout').evaluate((node) => getComputedStyle(node).position),
        'relative'
      )
      await page.evaluate(() => document.querySelector('#hub img').removeAttribute('src'))
      await page.waitForSelector('#layout[data-fallback=image]')
    }
  }
  await open('docs/v0.7')
  assert.equal(await page.locator('#metrics tr').count(), 7)
  for (const item of await page.locator('#sitePicker button').all()) {
    await item.click()
    for (const w of [375, 1180]) {
      await click('[data-size="' + w + '"]')
      for (const id of ['before', 'after'])
        assert.equal(
          await page.locator('#' + id).evaluate(async (i) => {
            await i.decode()
            return i.naturalWidth
          }),
          w
        )
    }
  }
  assert.deepEqual(errors, [], JSON.stringify(errors))
  await page.close()
  console.log(
    'Three interactive adventures, saved choices, print views, editor, keyboard, drag and exported markup passed'
  )
}
