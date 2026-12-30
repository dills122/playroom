import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const live = await exampleServer()
const guide = live.base + 'starters/moon-mail/'
const expected = ['lessons/1.astro', 'lessons/2.astro', 'lessons/3.astro', 'lessons/4.astro', 'src/pages/index.astro']
  .map(path => readFileSync('examples/moon-mail/' + path, 'utf8'))
const normalize = source => source.replace(/\s+/g, ' ').trim()

// Reconstruct the page from the edits on screen, without using the complete-file shortcut.
function apply(source, parts) {
  if (parts.page) return parts.page
  if (parts.import) source = parts.import + '\n\n' + source
  if (parts.body) return source.replace(/<body[^>]*>[\s\S]*<\/body>/, parts.body)
  if (parts.elements) return source
    .replace('\n---', '\n' + parts.elements + '\n---')
    .replace('</article>', parts.button + '\n</article>')
    .replace('</article>', '</article>\n' + parts.dialog)
    .replace('</main>', '</main>\n' + parts.script)
  if (parts.palette) return source
    .replace(/<body[^>]*>/, parts.palette)
    .replace('<div>', parts.image + '\n<div>')
    .replace('</script>', '</script>\n' + parts.css)
  return source
}

const letters = [
  ['luna', 'Luna', 'Missing moon rock'],
  ['pip', 'Pip', 'A very long tail'],
  ['nova', 'Nova', 'Special delivery!'],
]
async function inbox(browser) {
  const p = await browser.newPage({ viewport: { width: 320, height: 740 } })
  p.setDefaultTimeout(6000)
  await p.goto(guide + 'preview/')
  const rows = p.locator('article details')
  const summary = rows.locator('summary')
  const dialog = p.locator('dialog')
  assert.equal(await dialog.count(), 1)
  assert.equal(await summary.count(), letters.length)
  const seen = new Set()
  for (const index of [1, 2, 1, 0]) {
    const [key, sender, title] = letters[index]
    const opener = summary.nth(index)
    await opener.press('Enter')
    await p.getByRole('dialog', { name: title, exact: true }).waitFor()
    assert.equal(await dialog.getAttribute('aria-labelledby'), key)
    assert.equal(await dialog.locator('[data-pr-content]').count(), 1)
    assert.equal(await dialog.locator('h2').innerText(), title)
    assert.equal(await dialog.locator('p').last().innerText(), 'Love, ' + sender)
    assert.equal(await p.locator('[data-pr-content]').count(), letters.length)
    if (index === 2) await dialog.locator('button').click()
    else await p.keyboard.press('Escape')
    await rows.nth(index).locator('[data-pr-content]').waitFor({ state: 'attached' })
    await p.waitForFunction(key => document.activeElement?.dataset.key === key, key)
    assert.equal(await dialog.getAttribute('aria-labelledby'), null)
    assert.equal(await p.locator('details[open]').count(), 0)
    seen.add(key)
    for (const [id] of letters) {
      const row = rows.filter({ has: p.locator('#' + id) })
      assert.equal(await row.locator('summary').getAttribute('data-key'), id)
      assert.equal(await row.locator('.pr-chip').isVisible(), seen.has(id))
    }
  }
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320)
  await p.close()
}

async function fallback(browser) {
  for (const javaScriptEnabled of [false, true]) {
    const page = await browser.newPage({ javaScriptEnabled, viewport: { width: 320, height: 720 } })
    page.setDefaultTimeout(6000)
    if (javaScriptEnabled) await page.route('**/*.js', route => route.abort())
    for (const path of ['preview/4/', 'preview/']) {
      await page.goto(guide + path)
      const rows = page.locator('details')
      assert.equal(await rows.count(), letters.length)
      for (const [index, [, sender]] of letters.entries()) {
        const row = rows.nth(index)
        const opener = row.locator('summary')
        assert.equal(await opener.getAttribute('aria-haspopup'), null)
        await opener.press('Enter')
        await row.locator('[data-pr-content]').waitFor()
        assert.equal(await row.locator('p').last().innerText(), 'Love, ' + sender)
      }
      assert.equal(await page.locator('[data-pr-content]').count(), letters.length)
      assert.equal(await page.locator('details[open]').count(), letters.length)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
    }
    await page.close()
  }
  // A reader who opened the inline letter during download should keep reading.
  const slow = await browser.newPage()
  slow.setDefaultTimeout(6000)
  let resume
  const wait = new Promise(done => { resume = done })
  await slow.route('**/*.js', async route => { await wait; await route.continue() })
  await slow.goto(guide + 'preview/', { waitUntil: 'commit' })
  await slow.locator('summary').nth(1).press('Enter')
  resume()
  await slow.waitForLoadState('load')
  await slow.locator('details[open] [data-pr-content]').waitFor()
  await slow.locator('summary').nth(1).press('Enter')
  await slow.locator('summary[data-key="pip"][aria-haspopup="dialog"]').press('Enter')
  await slow.locator('dialog[open] [data-pr-content] #pip').waitFor()
  await slow.close()
}

async function test(engine) {
  const browser = await engine.launch()
  try {
    const p = await browser.newPage({ viewport: { width: 1180, height: 850 } })
    p.setDefaultTimeout(6000)
    const errors = []
    p.on('pageerror', err => errors.push(err.message))
    p.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
    await p.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
      value: { async writeText(text) { window.copied = text } },
    }))
    await p.goto(guide)
    const preview = p.frameLocator('#sample')
    const open = preview.locator('article summary[aria-haspopup="dialog"]').first()
    const dialog = preview.locator('dialog')
    await open.click()
    await dialog.waitFor()
    await dialog.locator('button').click()
    await p.click('#stage')
    let source = ''
    for (let i = 0; i < 6; i++) {
      if (i) await p.click('#next')
      await p.locator('[data-step]').nth(i).waitFor()
      const route = i >= 4 ? 'preview/' : 'preview/' + (i + 1) + '/'
      await p.waitForFunction(path => document.querySelector('#sample').contentDocument?.URL === path, guide + route)
      await preview.locator('h1').waitFor()
      const pieces = await p.locator('section:visible [data-source]').evaluateAll(blocks =>
        Object.fromEntries(blocks.map(el => [el.dataset.source, el.textContent])))
      source = apply(source, pieces)
      const file = expected[Math.min(i, 4)]
      assert.equal(normalize(source), normalize(file), 'Follow the instructions for step ' + (i + 1))
      const complete = i ? '#complete' : '[data-source="page"]'
      if (i) await p.click('#fileLink')
      await p.locator('.docs-code').filter({ has: p.locator(complete) }).locator('.docs-copy').click()
      assert.equal((await p.evaluate(() => window.copied)).trim(), file.trim())
      if (i) await p.click('#whole summary')
      if (!i) assert.equal(await preview.locator('body').getAttribute('data-playroom'), null)
      else assert.equal(await preview.locator('body').getAttribute('data-playroom'), i < 4 ? 'shelf' : 'cosmic')
      if (i >= 2) assert.equal(await preview.locator('article').evaluate(a => getComputedStyle(a).flexDirection), 'column')
      if (i >= 3) {
        await open.press('Enter')
        await dialog.waitFor()
        await p.keyboard.press('Escape')
        await dialog.waitFor({ state: 'hidden' })
        assert.ok(await open.evaluate(el => el === document.activeElement))
      }
      for (const width of [320, 390, 1180]) {
        await p.setViewportSize({ width, height: 850 })
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'tutorial ' + width)
        assert.ok(await preview.locator('body').evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'page ' + width)
      }
    }
    await p.goBack()
    await p.locator('#palette').waitFor()
    await p.selectOption('#palette', 'midnight')
    await p.selectOption('#radius', '0px')
    await p.setViewportSize({ width: 320, height: 720 })
    await p.click('.progress a[href="#result"]')
    assert.equal(await p.evaluate(() => document.activeElement.id), 'result')
    await p.click('#result a[href="#lesson"]')
    assert.equal(await p.evaluate(() => document.activeElement.id), 'lesson')
    assert.equal(await preview.locator('body').getAttribute('data-playroom'), 'midnight')
    assert.equal(await open.evaluate(el => getComputedStyle(el).borderRadius), '0px')
    assert.match(await p.textContent('#complete'), /data-playroom="midnight"[\s\S]*--pr-button-radius: 0px/)
    await open.click()
    assert.notEqual(await dialog.locator('button').evaluate(el => getComputedStyle(el).borderRadius), '0px')
    await dialog.locator('button').click()
    // Preview changes within an iframe must not consume a Back press.
    await p.goBack()
    await p.locator('[data-step="letter"]').waitFor()
    await preview.locator('body[data-playroom="shelf"] article summary[aria-haspopup="dialog"]').first().waitFor()
    await p.click('#final')
    await preview.locator('article img').waitFor()
    assert.match(await p.getAttribute('#separate', 'aria-label'), /original Cosmic/)
    await p.goBack()
    await p.locator('[data-step="card"]').waitFor()
    await preview.locator('body[data-playroom="shelf"] article').waitFor()
    assert.equal(await open.count(), 0)
    assert.deepEqual(errors, [])
    await inbox(browser)
    await fallback(browser)
    console.log(engine.name(), 'Moon Mail edits, copy, six steps, three messages, shared dialog, keyboard, responsive widths, scoped styles and fallback passed')
  } finally {
    await browser.close()
  }
}

try {
  const engines = process.argv.includes('--chromium') ? [chromium]
    : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]
  for (const engine of engines) await test(engine)
} finally {
  live.server.close()
}
