import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'

const engines = process.argv.includes('--chromium') ? [chromium] : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]
for (const engine of engines) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage({ offline: true, viewport: { width: 320, height: 800 } })
    const errors = []
    page.setDefaultTimeout(5000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { async writeText(text) {
          if (window.deny) throw new Error('Permission denied')
          window.copied = text
        } },
      })
    })
    const open = (file) => page.goto(pathToFileURL(file).href)
    async function check(selector, lang, token) {
      const block = page.locator('.docs-code').filter({ has: page.locator(selector) }).first()
      assert.equal(await block.locator('strong').innerText(), lang)
      assert.ok(await block.locator('.token.' + token).count(), selector + ' ' + token)
      const source = await block.locator('pre').textContent()
      const copy = block.locator('.docs-copy')
      await copy.press('Enter')
      assert.equal(await page.evaluate(() => window.copied), source)
      assert.equal(await block.locator('[role=status]').textContent(), 'Copied!')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), selector)
    }

    await open('docs/components/index.html')
    await page.fill('#find', 'dialog')
    await page.press('#find', 'Enter')
    await page.waitForSelector('#title:text("Dialog")')
    await check('#output', 'HTML', 'tag')
    const wrap = page.locator('.docs-code:has(#output) .docs-wrap')
    await wrap.press('Space')
    assert.equal(await wrap.getAttribute('aria-pressed'), 'false')
    assert.equal(await page.locator('#output').evaluate(e => getComputedStyle(e).whiteSpace), 'pre')
    await wrap.press('Space')
    await page.click('[data-code=page]')
    assert.equal(await page.getAttribute('#copy', 'data-copied'), null)
    await check('#output', 'HTML', 'property')
    assert.ok(await page.locator('#output .language-javascript').count())
    await page.click('[data-type=tailwind]')
    await page.click('[data-code=css]')
    await check('#output', 'CSS', 'atrule')
    await page.click('#finder summary')
    await page.fill('#markup', 'pr-spotlight')
    await check('#foundCSS', 'CSS', 'atrule')
    await page.fill('#markup', '')
    assert.equal(await page.isVisible('#copyFound'), false)
    await page.evaluate(() => { window.deny = true })
    await page.click('#copy')
    assert.equal(await page.inputValue('.docs-manual textarea'), await page.textContent('#output'))
    await page.keyboard.press('Escape')
    await page.locator('.docs-manual').waitFor({ state: 'detached' })

    for (const path of ['index.html#setup', 'showcase/index.html']) {
      await page.goto(new URL('../' + path, import.meta.url).href)
      await page.waitForURL('**/showcase/index.html*')
      await check('[data-snippet=bash]', 'Shell', 'function')
      await check('#themeCode', 'HTML', 'attr-name')
      await page.click('#inspectLayout')
      await check('#layoutCode', 'HTML', 'tag')
      await page.click('details:has(#componentCode) summary')
      await check('#componentCode', 'HTML', 'tag')
    }
    await open('docs/theme-studio/index.html')
    await page.click('details:has(#snippet) summary')
    await check('#snippet', 'HTML', 'tag')
    await open('designer/index.html')
    await page.click('#export summary')
    await check('.docs-export', 'HTML', 'tag')
    await open('docs/research/layout-lab/index.html')
    await page.click('#export')
    for (const [format, lang, token] of [
      ['css', 'CSS', 'property'], ['js', 'JS', 'punctuation'], ['tailwind', 'CSS', 'atrule'],
      ['project', 'JSON', 'property'], ['json', 'JSON', 'property'], ['html', 'HTML', 'tag'],
    ]) {
      await page.selectOption('#format', format)
      await check('.docs-export', lang, token)
      assert.equal(await page.textContent('.docs-export'), await page.inputValue('#source'))
    }
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'offline snippets passed')
  } finally {
    await browser.close()
  }
}
