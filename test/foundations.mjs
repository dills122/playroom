import assert from 'node:assert/strict'

export async function foundations(page) {
  const style = (selector, prop) =>
    page.locator(selector).evaluate((el, name) => getComputedStyle(el)[name], prop)
  const set = (axis, value) => page.selectOption('#axis-' + axis, value)
  const color = async (key, val) =>
    page.locator('#color-' + key).evaluate((el, v) => {
      el.value = v
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, val)
  const palette = await page.evaluate(() => {
    return PlayroomTheme.presets.map((name) => {
      document.querySelector('[data-preset="' + name + '"]').click()
      return PlayroomTheme.read(document.body)
    })
  })
  assert.equal(new Set(palette.map((p) => p.primary)).size, 6)
  for (const p of palette) {
    assert.equal(p.primary, p.gold)
    assert.equal(p.secondary, p.blue)
    assert.equal(p.text, p.ink)
    assert.ok(Object.values(p).every(Boolean))
  }
  await color('gold', '#aabbcc')
  assert.equal(await page.inputValue('#color-primary'), '#aabbcc')
  await color('primary', '#ffcc55')
  await color('gold', '#112233')
  assert.equal(await page.inputValue('#color-primary'), '#ffcc55')

  for (const [mode, height] of [
    ['comfortable', '44px'],
    ['spacious', '52px'],
    ['compact', '34px'],
  ]) {
    await set('density', mode)
    assert.equal(await style('#more', 'minHeight'), height)
  }
  for (const [shape, radius] of [
    ['pill', 999],
    ['soft', 6],
    ['rounded', 14],
    ['square', 0],
  ]) {
    await set('shape', shape)
    assert.equal(await style('#more', 'borderTopLeftRadius'), radius + 'px')
  }
  await set('depth', 'flat')
  assert.equal(await page.inputValue('#lift'), '0')
  await set('depth', 'chunky')
  assert.equal(await page.inputValue('#lift'), '7')
  await set('typography', 'classic-web')
  assert.match(await style('#more', 'fontFamily'), /Verdana/)
  const size = page.viewportSize()
  await set('density', 'spacious')
  await page.setViewportSize({ width: 320, height: 805 })
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  await page.setViewportSize(size)
  await set('density', 'compact')
  await set('typography', 'pixel')
  const loaded = await page.evaluate(
    async () => (await document.fonts.load('700 24px "Playroom Pixelify"')).length
  )
  assert.equal(loaded, 1)
  assert.match(await style('#more', 'fontFamily'), /Pixelify/)
  const surfaces = new Set()
  for (const surface of ['plastic', 'paper', 'glossy', 'beveled', 'metallic']) {
    await set('surface', surface)
    for (const selector of ['#more', '#restart', '.workshop'])
      assert.match(await style(selector, 'backgroundImage'), /gradient/)
    surfaces.add(await style('#more', 'backgroundImage'))
  }
  assert.equal(surfaces.size, 5)

  const markup = await page.textContent('#themeCode')
  for (const attr of ['cosmic', 'compact', 'square', 'metallic', 'pixel', 'chunky'])
    assert.ok(markup.includes('="' + attr + '"'))
  assert.match(await page.evaluate(() => PlayroomTheme.css(document.body)), /--pr-primary: #ffcc55/)
  const nested = await page.evaluate(() => {
    const scope = document.createElement('div')
    scope.dataset.playroom = 'shelf'
    scope.innerHTML = '<button class="pr-button">Start</button><span class="bg-pr-primary">Hello</span>'
    document.body.append(scope)
    const button = getComputedStyle(scope.firstElementChild)
    const result = [
      button.minHeight,
      button.borderRadius,
      button.fontFamily,
      getComputedStyle(scope.lastElementChild).backgroundColor,
    ]
    scope.remove()
    return result
  })
  assert.deepEqual(nested.slice(0, 2), ['44px', '999px'])
  assert.match(nested[2], /Fredoka/)
  assert.equal(nested[3], 'rgb(255, 225, 120)')

  await page.click('#reset')
  assert.equal(await page.inputValue('#color-primary'), palette.at(-1).gold)
  assert.equal(await page.inputValue('#lift'), '4')
  assert.doesNotMatch(
    await page.textContent('#themeCode'),
    /data-density|data-depth|data-shape|data-typography|data-surface/
  )
  assert.match(await page.textContent('#count'), /3 of 5/)
  for (const name of ['Game portal', 'Art studio', 'Field guide']) {
    await page.selectOption('#recipe', { label: name })
    // Constrain only the parent. The viewport remains desktop-sized.
    const measure = (width) =>
      page.locator('#layoutPreview').evaluate((el, w) => {
        el.style.width = w + 'px'
        const [first, second] = [...el.firstElementChild.children].map((child) =>
          child.getBoundingClientRect()
        )
        return {
          sideBySide: first.top === second.top,
          leading: second.left < first.left,
          overflow: el.scrollWidth > w,
        }
      }, width)
    assert.deepEqual(
      await measure(960),
      { sideBySide: true, leading: name === 'Game portal', overflow: false },
      name
    )
    assert.deepEqual(await measure(272), { sideBySide: false, leading: false, overflow: false }, name)
  }
  console.log('Scoped palettes, five theme settings, export, reset and constrained layouts passed')
}
