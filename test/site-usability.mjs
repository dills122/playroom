import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'

const engines = process.argv.includes('--chromium')
  ? [chromium]
  : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]
for (const engine of engines) {
  const browser = await engine.launch()
  try {
    const viewport = { width: 390, height: 844 }
    const page = await browser.newPage({ offline: true, viewport })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.setDefaultTimeout(5000)
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { async writeText(text) { window.copied = text } },
      })
    })
    const open = (file) => page.goto(pathToFileURL(file).href)
    const focused = (selector) => page.evaluate((s) => document.activeElement.matches(s), selector)
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
    async function copy(id) {
      await page.locator('#' + id).press('Enter')
      return page.evaluate(() => window.copied)
    }

    await open('showcase/index.html')
    assert.ok(await page.isHidden('#copyCustom'))
    await page.click('[data-preset="arcade"]')
    await page.selectOption('#axis-density', 'compact')
    await page.click('details:has(#corners) summary')
    await page.fill('#corners', '29')
    await page.click('a[href="#setup"]')
    assert.ok(await page.isVisible('#copyCustom'))
    assert.ok(await page.locator('#customCSS .token.property').count())
    assert.match(await copy('copyImports'), /@import "playroom-theme"/)
    const wrapper = await copy('copyWrapper')
    const css = await copy('copyCustom')
    assert.match(css, /--pr-radius:\s*29px/)
    assert.doesNotMatch(css, /@import/)
    assert.ok(await fits())
    const starter = await browser.newPage({ offline: true, viewport })
    await starter.setContent('<!doctype html>' + wrapper.replace('<!-- Your page -->', '<div class="pr-card">Example</div>'))
    await starter.addStyleTag({ path: 'dist/playroom.css' })
    await starter.addStyleTag({ content: css })
    assert.equal(await starter.getAttribute('body', 'data-playroom'), 'arcade')
    assert.equal(await starter.getAttribute('body', 'data-density'), 'compact')
    assert.equal(await starter.locator('.pr-card').evaluate((el) => getComputedStyle(el).borderRadius), '29px')
    await starter.close()
    await page.click('#reset')
    assert.ok(await page.isHidden('#copyCustom'))
    await page.locator('#color-gold').evaluate((el) => {
      el.value = '#ffe033'
      el.dispatchEvent(new Event('input', { bubbles: true }))
    })
    assert.match(await copy('copyCustom'), /--pr-gold:\s*#ffe033/)
    await page.click('[data-preset="garden"]')
    assert.ok(await page.isHidden('#copyCustom'))

    await open('docs/theme-studio/index.html')
    await page.press('#see', 'Enter')
    assert.ok(await focused('#chosen'))
    await page.keyboard.press('Tab')
    assert.ok(await focused('#preview #paint'))
    assert.ok(await page.evaluate(() => document.querySelector('#preview').getBoundingClientRect().top < 80))
    await page.keyboard.press('Enter')
    assert.ok(await focused('#see'))
    assert.ok(await fits())

    await open('gallery/index.html')
    await page.evaluate(() => document.fonts.ready)
    assert.ok(await page.isVisible('#search'))
    assert.ok(await page.isVisible('#component'))
    assert.ok(await page.isVisible('#saved'))
    assert.ok(await page.isHidden('#collection'))
    const first = await page.locator('#cards .entry').first().boundingBox()
    assert.ok(first.y < 600, 'First card starts at ' + first.y)
    assert.equal(await page.locator('#cards [data-parts]').count(), await page.locator('.entry').count())
    await page.fill('#search', 'maps')
    const matches = await page.locator('.entry').count()
    assert.ok(matches > 0)
    await page.reload()
    assert.equal(await page.inputValue('#search'), 'maps')
    assert.equal(await page.locator('.entry').count(), matches)
    await page.click('#filters [type=reset]')
    await page.click('#refine summary')
    await page.selectOption('#collection', 'Adventure')
    await page.selectOption('#component', 'button')
    await page.click('#refine summary')
    assert.match(await page.textContent('#activeFilters'), /1 active/)
    assert.ok(await fits())
    const action = '.entry[data-key="maplewood"] [data-parts]'
    await page.press(action, 'Enter')
    assert.ok(await page.isVisible('#viewer #parts'))
    assert.ok(await page.isHidden('#stage'))
    assert.ok(await focused('#partsTitle'))
    await page.keyboard.press('Escape')
    assert.ok(await focused(action))
    await page.click(action)
    await page.locator('#partsList [href$="#button"]').click()
    await page.waitForURL('**/docs/components/index.html#button')
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'workshop exports, Theme Studio focus and gallery guides passed. First card y =', first.y)
  } finally {
    await browser.close()
  }
}
