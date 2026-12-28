import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
const browser = await chromium.launch()
try {
  const p = await browser.newPage({ offline: true, viewport: { width: 1080, height: 830 } })
  p.setDefaultTimeout(5000)
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  const visit = (file) => p.goto(pathToFileURL(file).href)
  await visit('docs/elements/index.html')
  if (process.env.PLAYROOM_PREVIEW)
    await p.screenshot({ path: process.env.PLAYROOM_PREVIEW, fullPage: true })
  await p.click('#add')
  await p.click('button[value=yes]')
  await p.getByRole('button', { name: 'Undo' }).click()
  assert.match(await p.innerText('#log'), /0 stars/)
  await p.click('#book')
  await p.locator('#demo th button').last().click()
  assert.equal(await p.locator('#demo th').last().getAttribute('aria-sort'), 'ascending')
  await p.click('#switch')
  assert.equal(await p.getAttribute('#demo', 'data-playroom'), 'garden')
  for (const width of [390, 320]) {
    await p.setViewportSize({ width, height: 820 })
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await p.click('footer a')
  await p.click('nav a[href="birds.html"]')
  assert.equal(await p.innerText('h1'), 'Pond Club')
  await p.setViewportSize({ width: 1120, height: 860 })
  await visit('docs/components/index.html')
  await p.focus('#find')
  await p.keyboard.press('Tab')
  assert.equal(await p.evaluate(() => document.activeElement.id), 'toExample')
  await p.keyboard.press('Enter')
  assert.equal(await p.evaluate(() => document.activeElement.id), 'example')
  await p.fill('#find', '<button class="pr-button">')
  assert.equal(await p.locator('#catalog a').first().innerText(), 'Button')
  for (const query of [
    'prose',
    'dark',
    'error',
    'mobile',
    'footer',
    'typescript',
    'tooltip',
    'blur',
    'font',
    'full screen',
    'delete',
    'undo',
    'scroll',
    'react',
    'save',
    'menu',
    '.pr-button',
    '<pr-select>',
  ]) {
    await p.fill('#find', query)
    assert.ok(await p.locator('#catalog a').count(), query)
  }
  await p.fill('#find', 'react')
  await p.press('#find', 'Enter')
  await p.waitForSelector('#title:text("Tabs")')
  await p.click('[data-code=element]')
  assert.match(await p.textContent('#output'), /<pr-tabs>/)
  await p.click('#finder summary')
  await p.fill('#markup', '<pr-toast></pr-toast> <a class="pr-spotlight">')
  assert.match(await p.textContent('#foundCSS'), /<link.*studio\.css/)
  assert.match(await p.textContent('#foundCSS'), /elements\.js/)
  await p.click('[data-type=tailwind]')
  assert.match(await p.textContent('#foundCSS'), /@import "playroom-theme\/studio\.css"/)
  await p.click('[data-code=module]')
  assert.match(await p.textContent('#output'), /from 'playroom-theme\/studio'/)
  await p.reload()
  await p.waitForSelector('#output .token.keyword')
  assert.equal(await p.getAttribute('[data-code=module]', 'aria-pressed'), 'true')
  await p.click('#dictionary summary')
  await p.fill('#lookup', '--pr-shade-color')
  assert.match(await p.innerText('#lookupList'), /Theme token/)
  await p.fill('#lookup', 'gap-4')
  assert.match(await p.innerText('#lookupList'), /Prebuilt utility/)
  // Run the same component source developers copy, substituting the local asset directory.
  const examples = await p.evaluate(async () => {
    const frame = document.getElementById('example')
    let count = 0
    for (const [id, entry] of Object.entries(library)) {
      for (const variant of entry.variants || ['']) {
        const html = recipeCode(entry, variant, { size: '48' })
        const files = recipeFiles(id, entry)
        const snippet = toolsForGuide.element({id, entry, html, files, palette: 'midnight'}, '../../dist/')
        if (!snippet) continue
        const ready = new Promise((resolve) => frame.addEventListener('load', resolve, { once: true }))
        frame.srcdoc = '<!doctype html><script>document.addEventListener("pr-error", e => { throw e.detail.error })</script>' + snippet
        await ready
        await new Promise(requestAnimationFrame)
        if (!frame.contentDocument.querySelector('[data-pr-host]')) throw Error('No upgrade in ' + id + ' ' + variant)
        count++
      }
    }
    return count
  })
  assert.ok(examples > 0)
  console.log(examples + ' Web Component snippets upgraded')
  await p.setViewportSize({ width: 390, height: 800 })
  for (const file of ['docs/components/index.html', 'gallery/index.html']) {
    await visit(file)
    await p.evaluate(() => document.fonts.ready)
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), file)
  }
  assert.deepEqual(errors, [])
  console.log('Chooser, starter, search, markup, code links, token and utility checks passed')
} finally {
  await browser.close()
}
