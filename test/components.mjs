import assert from 'node:assert/strict'

export async function components(page) {
  const keys = [
    'scene',
    'world',
    'orb',
    'object',
    'composition',
    'stage',
    'console',
    'storybook',
    'start',
    'guide',
    'path',
    'collectible',
    'binder',
    'catalog',
    'inspector',
    'award',
    'profile',
    'character',
    'reactions',
    'meter',
    'reward',
    'board',
    'signpost',
    'spotlight',
    'window',
    'section-title',
    'nav',
    'tile',
    'list-item',
    'swatch',
    'notice',
    'dialog',
  ]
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
        const selector =
          key === 'reactions' ? '#componentPreview [data-reaction]' : '#componentPreview .pr-' + key
        const module = ['collectible', 'binder', 'catalog', 'inspector', 'award', 'profile'].includes(
          key
        )
          ? 'collection'
          : ['character', 'meter', 'reward', 'board', 'spotlight', 'signpost'].includes(key)
          ? 'scene'
          : ['console', 'storybook', 'guide', 'start'].includes(key)
          ? 'stage'
          : ['orb', 'object'].includes(key)
          ? 'world'
          : key
        assert.equal(await page.textContent('#moduleName'), 'playroom-theme/' + module + '.css')
        assert.ok(
          (await page.textContent('#componentCode')).includes(
            key === 'reactions' ? 'data-reaction' : 'pr-' + key
          )
        )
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
  await choose('binder')
  assert.ok(await page.isDisabled('#prize button'))
  for (const b of await page.locator('#keepsakes button').all()) await b.click()
  await page.click('#prize button')
  assert.ok(await page.isVisible('#ribbon'))
  await choose('catalog')
  await page.selectOption('#habitat', 'Lake')
  assert.equal(await page.locator('#critters li').count(), 2)
  await page.check('#mammals')
  assert.equal(await page.innerText('#critters b'), 'Otter')
  assert.equal(await page.locator('#critters li').count(), 1)
  await page.uncheck('#mammals')
  assert.equal(await page.locator('#critters li').count(), 2)
  await page.fill('#findCritter', 'fox')
  assert.ok(await page.isVisible('#none'))
  await choose('inspector')
  await page.click('#nextOne')
  assert.equal(await page.innerText('#objectName'), 'Moon')
  assert.ok(await page.isDisabled('#nextOne'))
  await choose('path')
  await page.selectOption('#componentVariant', 'ordered')
  const stops = page.locator('#trail button')
  await page.click('#trailReset')
  assert.ok(await stops.nth(1).isDisabled())
  await page.keyboard.press('Space')
  assert.ok(await stops.nth(1).isEnabled())
  await stops.first().click()
  assert.equal(await page.textContent('#trailTotal'), '1 / 3')
  await choose('scene')
  await choose('path')
  await page.selectOption('#componentVariant', 'ordered')
  assert.equal(await page.textContent('#trailTotal'), '1 / 3')
  await page.click('#trailReset')
  assert.equal(await page.textContent('#trailTotal'), '0 / 3')
  await choose('swatch')
  const mint = '#paints button[aria-label="Mint"]'
  const before = await style(mint, 'backgroundColor')
  await page.focus(mint)
  await page.keyboard.press('Space')
  assert.equal(await page.textContent('#paintName'), 'Mint')
  assert.equal(await style(mint, 'backgroundColor'), before)
  assert.equal(await page.locator('#paints [aria-pressed="true"]').count(), 1)
  assert.equal(
    await page.locator(mint).evaluate((el) => getComputedStyle(el, '::after').content),
    '"✓"'
  )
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
  await choose('board')
  await page.focus('#patches button')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Space')
  assert.equal(await page.textContent('#patches [aria-pressed=true]'), '6')
  await choose('meter')
  for (let i = 0; i < 3; i++) await page.click('#walk')
  assert.equal(await page.locator('#trailMarks [data-earned]').count(), 4)
  assert.equal(await page.getAttribute('#trailMeter', 'value'), '4')
  await choose('reactions')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  for (const name of ['bounce', 'wiggle', 'pop', 'shake', 'float', 'sparkle', 'stamp']) {
    await page.selectOption('#componentVariant', name)
    await page.click('#replay')
    assert.equal(await style('#badge', 'animationName'), 'pr-' + name)
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.click('#replay')
  assert.equal(await style('#badge', 'animationName'), 'none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await choose('scene')
  await page.waitForSelector('#campScene[data-ready]')
  if (process.env.CAPTURE)
    await page.locator('#components').screenshot({ path: 'docs/components.png' })
  console.log('32 workshop examples, keyboard controls, reaction preferences and dialogs passed')
}
