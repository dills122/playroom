// Run exactly what the guide copies, using local files in place of the CDN.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
const theme = process.env.PLAYROOM_QA_THEME || '.'
const { elements } = JSON.parse(readFileSync(resolve(theme, 'catalog.json')))
const tags = Object.keys(elements)
const active = tags.filter((tag) => elements[tag].binding)
assert.ok(tags.length && active.length)
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    const p = await browser.newPage({ offline: true, viewport: { width: 390, height: 780 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(pathToFileURL('docs/elements/index.html').href)
    assert.equal(await p.locator('#tag-rows tr').count(), tags.length)
    const base = process.env.PLAYROOM_QA_THEME
      ? pathToFileURL(process.env.PLAYROOM_QA_THEME + '/dist/').href
      : '../../dist/'
    const examples = await p.evaluate(
      (base) =>
        Object.entries(kit.catalog.elements)
          .filter(([, spec]) => spec.binding)
          .map(([tag]) => [tag, elementExamples.render(tag, 'midnight', base)]),
      base
    )
    assert.deepEqual(examples.map(([tag]) => tag).sort(), [...active].sort())
    const frame = await p.locator('#sample-live').elementHandle()
    await frame.scrollIntoViewIfNeeded()
    for (const [tag, source] of examples) {
      assert.ok(source && !source.includes(' manual'), tag)
      await frame.evaluate((frame, source) => {
        frame.loading = 'eager'
        frame.srcdoc =
          '<!doctype html><script>document.addEventListener("pr-error", e => { throw e.detail.error })</script>' +
          source
      }, source)
      // A previous navigation can send a late load event. Wait for this exact example.
      await p.waitForFunction(
        (tag) =>
          !!document.querySelector('#sample-live').contentDocument?.querySelector(tag)?.controller,
        tag,
        { timeout: 10000 }
      )
      const ready = await frame.evaluate(async (frame, tag) => {
        const document = frame.contentDocument
        const part = document.querySelector(tag)
        document.querySelector('#launch')?.click()
        if (part.querySelector('dialog') && !part.querySelector('dialog').open) return false
        part.remove()
        return !part.controller
      }, tag)
      if (!ready) errors.push(tag + ' did not start or release')
    }
    assert.deepEqual(errors, [])
    console.log(engine.name(), examples.length, 'live examples')
  } finally {
    await browser.close()
  }
}
