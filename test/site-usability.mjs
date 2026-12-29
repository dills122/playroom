import demos from '../gallery/catalog.js'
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

    await open('index.html')
    async function menuHover() {
      const menu = page.locator('.ps-menu')
      await menu.hover()
      return menu.evaluate(el => {
        const { color, backgroundColor } = getComputedStyle(el)
        return { color, backgroundColor }
      })
    }
    const homeMenu = await menuHover()
    await page.click('.ps-menu')
    assert.ok(await page.isVisible('#ps-links'))
    await page.press('.ps-menu', 'Escape')
    assert.ok(await page.isHidden('#ps-links'))
    assert.ok(await focused('.ps-menu'))
    const sketches = await page.locator('#which option').evaluateAll(options => options.map(o => o.value))
    assert.equal(sketches.length, 6)
    for (const key of sketches) {
      await page.selectOption('#which', key)
      await page.press('#dial', 'End')
      assert.equal(await page.innerText('#amount'), '100')
      assert.equal(await page.getAttribute('#editSketch', 'href'),
        'docs/research/layout-lab/connected.html#' + key + '?value=100&variant=tall')
      assert.ok(await page.locator('#drawing .pr-hit').count() > 0)
      assert.ok(await fits())
    }
    await page.selectOption('#which', 'orbit')
    await page.locator('#drawing [data-key="planet0"]').press('Enter')
    assert.match(await page.getAttribute('#editSketch', 'href'), /selected=planet0/)
    await page.click('#editSketch')
    await page.waitForSelector('#stage')
    assert.equal(await page.evaluate(() => [...document.body.childNodes]
      .filter(node => node.nodeType === Node.TEXT_NODE)
      .map(node => node.textContent.trim()).join('')), '', 'No stray markup above the editor')
    assert.deepEqual(await menuHover(), homeMenu, 'Editor controls leave the site menu readable')
    assert.equal(await page.inputValue('#dial'), '100')
    assert.equal(await page.getAttribute('#tall', 'aria-pressed'), 'true')

    await open('docs/research/layout-lab/index.html')
    await page.click('#showLesson')
    assert.ok(await page.isHidden('#firstMove'))
    await page.click('#toEditor')
    const easel = page.locator('#easel')
    const geometry = page.locator('#geometry input[type=range]').first()
    await geometry.evaluate(el => el.scrollIntoView({ block: 'center' }))
    await geometry.press('ArrowRight')
    const view = await easel.boundingBox()
    assert.ok(view.y > 0 && view.y + view.height <= (await geometry.boundingBox()).y)
    assert.equal(await page.getAttribute('#pinView', 'aria-pressed'), 'true')
    await page.click('#toCanvas')
    assert.equal(await page.getAttribute('#pinView', 'aria-pressed'), 'false')
    assert.ok(await fits())

    for (const study of ['kids-web-atlas', 'where-links-live']) {
      await open('docs/research/' + study + '/index.html')
      await page.evaluate(() => document.fonts.ready)
      await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight / 2, behavior: 'instant' }))
      const top = await page.evaluate(() => scrollY)
      await page.click('.field-return button:first-child')
      assert.ok(await focused('#search'))
      assert.ok((await page.locator('#search').boundingBox()).y < viewport.height / 2)
      await page.click('.field-return button:last-child')
      assert.ok(Math.abs((await page.evaluate(() => scrollY)) - top) < 4)
    }

    await open('showcase/index.html')
    await page.keyboard.press(engine === webkit ? 'Alt+Tab' : 'Tab')
    assert.ok(await focused('.skip'))
    assert.ok(await page.evaluate(() => {
      const link = document.activeElement
      const box = link.getBoundingClientRect()
      return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) === link
    }), 'The keyboard skip link should appear above the main navigation')

    // Old section links still lead to the full workshop.
    await page.goto(pathToFileURL('index.html').href + '#controls')
    await page.waitForURL('**/showcase/index.html#controls')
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

    await page.click('[data-preset="midnight"]')
    await page.selectOption('#axis-density', 'compact')
    await page.fill('#corners', '29')
    await page.locator('#color-gold').evaluate((el) => {
      el.value = '#ffe033'
      el.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await page.click('#studioLink')
    await page.waitForSelector('#draft[data-playroom="midnight"]', { state: 'attached' })
    assert.equal(await page.getAttribute('#draft', 'data-density'), 'compact')
    assert.deepEqual(await page.locator('#draft').evaluate(el => ['radius', 'gold'].map(key =>
      el.style.getPropertyValue('--pr-' + key).trim())), ['29px', '#ffe033'])
    await page.click('#fresh')
    assert.ok(await page.isHidden('#fresh'))
    assert.ok(!page.url().includes('workshop?'))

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
    await page.click('#refine summary')
    await page.selectOption('#collection', 'Time capsule')
    await page.selectOption('#order', 'name')
    await page.reload()
    assert.match(page.url(), /collection=Time\+capsule/)
    assert.match(page.url(), /order=name/)
    assert.equal(await page.locator('.entry').count(), 12)
    await page.click('#filters [type=reset]')
    assert.equal(await page.inputValue('#order'), 'featured')
    assert.equal(await page.inputValue('#collection'), '')
    assert.equal(await page.locator('.entry').count(), demos.length)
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
    console.log(engine.name(), 'sketches, scene tools, research, theme handoff and gallery guides passed. First card y =', first.y)
  } finally {
    await browser.close()
  }
}
