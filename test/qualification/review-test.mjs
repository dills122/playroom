// Check the report itself on disk, including links and deliberately incomplete runs.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
const root = resolve(process.argv[2] || 'test-results/qualification')
const url = pathToFileURL(root + '/index.html').href
const data = JSON.parse(readFileSync(root + '/evidence.json'))
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ offline: true })
  const errors = []
  page.setDefaultTimeout(5000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('requestfailed', (r) => errors.push(r.url()))
  await page.goto(url)
  await page.addScriptTag({ path: createRequire(import.meta.url).resolve('axe-core/axe.min.js') })
  assert.ok(data.finished)
  assert.equal(await page.locator('.rows details').count(), data.jobs.length)
  const links = new Set()
  for (const section of ['overview', 'components', 'recipes', 'visuals', 'sites']) {
    await page.locator('nav a[href="#' + section + '"]').click()
    await page.locator('nav a[href="#' + section + '"][aria-current]').waitFor()
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        section + ' overflows at ' + width
      )
    }
    for (const href of await page.locator('a').evaluateAll((nodes) => nodes.map((n) => n.href)))
      links.add(href)
    const violations = await page.evaluate(async () =>
      (
        await axe.run({ preload: false, runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } })
      ).violations.map((v) => [v.id, v.nodes[0].target])
    )
    assert.deepEqual(violations, [], section + ' ' + JSON.stringify(violations))
    if (section === 'components' || section === 'recipes') {
      await page.fill('#search', 'does-not-exist-000')
      assert.match(await page.innerText('#total'), /^0 of/)
      await page.click('#reset')
      assert.equal(
        await page.locator('#results > *').count(),
        section === 'components'
          ? data.tags.length
          : data.jobs.find((j) => j.key === 'docs').rows.length
      )
      if (section === 'components') {
        await page.selectOption('#filter', 'active')
        assert.equal(
          await page.locator('#results details').count(),
          data.tags.filter((t) => t.active).length
        )
      }
    }
  }
  for (const href of links) assert.ok(existsSync(fileURLToPath(href)), href)
  await page.goto(url + '#components/pr-picker')
  await page.locator('#results details[open]').waitFor()
  assert.deepEqual(errors, [])
  // A real failing job with a stale looking title must never paint as a passing full run.
  await page.evaluate(() => {
    const item = window.playroomEvidence.jobs[0]
    item.status = 'failed'
    item.error = 'synthetic failure'
    location.hash = '#overview'
  })
  await page.getByText('Needs attention', { exact: true }).waitFor()
  assert.equal(await page.locator('pre').first().textContent(), 'synthetic failure')
  console.log(
    links.size,
    'local links, component and recipe search, layout, automated accessibility checks and a synthetic failure passed'
  )
} finally {
  await browser.close()
}
