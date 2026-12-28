// Checks keyboard and accessibility-tree prerequisites. Only a listener can judge speech.
import { chromium, firefox, webkit } from 'playwright'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const sample = resolve(process.argv[2] || 'test/web-components/voiceover.html')
const dir = resolve(process.argv[3] || 'test-results/listening')
mkdirSync(dir, { recursive: true })
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  const result = { engine: engine.name(), errors: [], snapshots: {}, audit: [], overflow: [] }
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      offline: true,
      hasTouch: true,
    })
    p.on('pageerror', (e) => result.errors.push(e.message))
    p.setDefaultTimeout(4500)
    await p.goto(pathToFileURL(sample).href)
    await p.waitForSelector('#tabs .station select')
    await p.evaluate(() => document.fonts.ready)
    const snap = async (id) => (result.snapshots[id] = await p.locator('#' + id).ariaSnapshot())
    await p.addScriptTag({ path: resolve('node_modules/axe-core/axe.min.js') })
    for (const width of [320, 390, 1024]) {
      await p.setViewportSize({ width, height: 844 })
      for (const color of await p
        .locator('#palette option')
        .evaluateAll((nodes) => nodes.map((n) => n.value))) {
        await p.selectOption('#palette', color)
        const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        if (over > 0) result.overflow.push({ color, width, over })
        if (engine === chromium && width === 390) {
          const findings = await p.evaluate(async () =>
            (
              await axe.run(document, {
                runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
              })
            ).violations.map((v) => [v.id, v.impact, v.nodes.length, v.nodes[0].target])
          )
          result.audit.push({ color, findings })
        }
      }
    }
    await p.selectOption('#palette', 'midnight')
    await p.setViewportSize({ width: 390, height: 844 })
    await p.evaluate(() => window.scrollTo(0, 0))
    if (engine === chromium) await p.screenshot({ path: join(dir, 'phone.png') })
    await p.focus('#dusk')
    await p.keyboard.press('ArrowRight')
    assert.match(await snap('tabs'), /Dawn.*selected/)
    assert.equal(await p.isVisible('#early'), false)
    await p.press('#name', 'Enter')
    await p.waitForSelector('#name[aria-invalid=true]')
    assert.equal(await p.evaluate(() => document.activeElement.id), 'name')
    await snap('form')
    await p.keyboard.type('Nova')
    await p.keyboard.press('Enter')
    assert.equal(await p.innerText('#saved'), 'Saved Nova.')
    await p.press('pr-favorite button', 'Space')
    assert.match(await snap('toggle'), /pressed/)
    await p.keyboard.press('Space')
    assert.equal(await p.getAttribute('pr-favorite button', 'aria-pressed'), 'false')
    await p.press('#open', 'Enter')
    await p.waitForSelector('dialog[open]')
    await snap('modal')
    assert.equal(await p.evaluate(() => document.activeElement.closest('dialog')?.open), true)
    await p.keyboard.press('Escape')
    await p.waitForFunction(
      () => !document.querySelector('dialog').open && document.activeElement.id === 'open'
    )
    await p.press('#add', 'Enter')
    await p.waitForSelector('[data-toast-action]')
    assert.equal(await p.evaluate(() => document.activeElement.id), 'add')
    await snap('toast')
    await p.keyboard.press(engine === webkit ? 'Alt+Tab' : 'Tab')
    assert.equal(
      await p.evaluate(() => document.activeElement.hasAttribute('data-toast-action')),
      true
    )
    await p.keyboard.press('Enter')
    assert.match(await p.innerText('#total'), /0$/)
    assert.equal(await p.evaluate(() => document.activeElement.id), 'add')
    await p.press('th button', 'Enter')
    await snap('table')
    assert.equal(await p.innerText('tbody tr:first-child th'), 'Robin')
    await p.keyboard.press('Enter')
    assert.equal(await p.innerText('tbody tr:first-child th'), 'Owl')
    await p.press('#read', 'Enter')
    await p.waitForSelector('pr-drawer dialog[open]')
    await snap('drawer')
    await p.keyboard.press('Escape')
    await p.waitForFunction(() => document.activeElement.id === 'read')
    await p.press('pr-match button:first-child', 'Enter')
    await p.press('pr-match button:last-child', 'Enter')
    assert.equal(await p.locator('pr-match button:disabled').count(), 2)
    await snap('pairs')
    for (const select of await p.locator('.station select').all())
      await select.selectOption({ label: 'Unsure' })
    await p.fill('#notes', 'Practice')
    await p.tap('#summary')
    assert.equal((await p.inputValue('#results')).match(/Unsure/g)?.length, 8)
    assert.match(await p.inputValue('#results'), /Practice/)
  } catch (e) {
    result.errors.push(e.stack.slice(0, 350))
  } finally {
    await browser.close()
  }
  writeFileSync(join(dir, engine.name() + '.json'), JSON.stringify(result, null, 2))
  console.log(
    result.engine,
    Object.keys(result.snapshots).length,
    'snapshots',
    result.errors,
    result.overflow.length,
    'overflows',
    result.audit.flatMap((a) => a.findings).length,
    'axe findings'
  )
  if (result.errors.length || result.overflow.length || result.audit.some((a) => a.findings.length))
    process.exitCode = 1
}
