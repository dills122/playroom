import assert from 'node:assert/strict'

export async function components(page) {
  const keys = ['window', 'section-title', 'nav', 'tile', 'list-item', 'swatch', 'notice', 'dialog']
  const choose = (key) => page.click('[data-component="' + key + '"]')
  const style = (selector, key) =>
    page
      .locator(selector)
      .first()
      .evaluate((el, prop) => getComputedStyle(el)[prop], key)
  const size = page.viewportSize()
  assert.equal(await page.locator('#componentMenu button').count(), keys.length)
  await page.click('[data-preset="shelf"]')
  for (const width of [320, 768, 1180]) {
    await page.setViewportSize({ width, height: 805 })
    for (const key of keys) {
      await choose(key)
      const variants = await page
        .locator('#componentVariant option')
        .evaluateAll((items) => items.map((i) => i.value))
      for (const variant of variants.length ? variants : ['']) {
        if (variant) await page.selectOption('#componentVariant', variant)
        const selector = '#componentPreview .pr-' + key
        assert.equal(await page.textContent('#moduleName'), 'playroom-theme/' + key + '.css')
        assert.ok((await page.textContent('#componentCode')).includes('pr-' + key))
        assert.ok(await page.locator(selector).count())
        assert.ok(
          await page.evaluate(() => document.body.scrollWidth <= innerWidth),
          key + ' ' + variant + ' at ' + width
        )
        if (key === 'tile')
          assert.equal(
            await style(selector, 'flexDirection'),
            variant === 'horizontal' ? 'row' : 'column'
          )
        if (key === 'window' && variant === 'frameless')
          assert.equal(await style(selector, 'borderTopWidth'), '0px')
      }
    }
  }
  await page.setViewportSize(size)
  await choose('swatch')
  const mint = '#paints button[aria-label="Mint"]'
  const before = await style(mint, 'backgroundColor')
  await page.focus(mint)
  await page.keyboard.press('Space')
  assert.equal(await page.textContent('#paintName'), 'Mint')
  assert.equal(await style(mint, 'backgroundColor'), before)
  assert.equal(await page.locator('#paints [aria-pressed="true"]').count(), 1)
  assert.equal(await page.locator(mint).evaluate((el) => getComputedStyle(el, '::after').content), '"✓"')
  await choose('dialog')
  assert.equal(await style('#campPass', 'display'), 'none')
  await page.click('#getPass')
  assert.ok(await page.isVisible('#campPass[open]'))
  await page.keyboard.press('Escape')
  assert.ok(await page.isHidden('#campPass'))
  assert.ok(await page.locator('#getPass').evaluate((el) => el === document.activeElement))
  await page.click('#getPass')
  await page.click('#campPass button')
  assert.ok(await page.isHidden('#campPass'))
  await choose('window')
  if (process.env.CAPTURE) await page.locator('#components').screenshot({ path: 'docs/components.png' })
  console.log('Eight components, variants, swatch selection and native dialogs passed')
}
