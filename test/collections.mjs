import demos from '../gallery/catalog.js'
import assert from 'node:assert/strict'

export async function collections(browser) {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 }, offline: true })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const open = (path) => page.goto(new URL('../' + path, import.meta.url).href)
  await open('gallery/index.html')
  await page.evaluate(() => {
    for (const [key, value] of Object.entries({
      'gallery.favorites': ['rush', 'rush', 'obsolete', 'vault'],
      'web.frenzy': { unlocked: [0, 2, 2, 11] },
      'web.sprouts': { pet: 1, coins: 8, treasures: [0, 1], visited: [0, 1, 2, 3] },
      'web.vault': { owned: [0, 3, 6], packs: 1, rounds: 0, wins: 0 },
    }))
      localStorage.setItem('playroom.' + key, JSON.stringify(value))
  })
  await page.reload()
  await page.click('#saved')
  assert.equal(await page.locator('#cards .entry').count(), 2)
  await page.selectOption('#component', 'binder')
  await page.reload()
  assert.equal(await page.innerText('#cards h3'), 'Volt Vault')
  await page.click('.star')
  assert.ok(await page.isVisible('#empty'))
  assert.ok(await page.isVisible('#empty button:focus'))
  await page.click('#empty button')
  assert.equal(await page.locator('#cards .entry').count(), demos.length)
  await open('web/fizz/index.html#swag')
  assert.equal(await page.locator('#prizes button:enabled').count(), 2)
  await page.click('[href="#codes"]')
  await page.fill('#input', 'FUZZ04')
  await page.click('#redeem button')
  assert.match(await page.innerText('#result'), /already/)
  await page.fill('#input', 'gloop7')
  await page.click('#redeem button')
  await open('web/fizz/index.html#swag')
  assert.equal(await page.locator('#prizes button:enabled').count(), 4)
  assert.deepEqual(
    await page.evaluate(() => JSON.parse(localStorage.getItem('playroom.web.frenzy')).unlocked),
    [0, 2, 1],
    'Redeeming another cap writes the valid legacy prizes and the new one exactly once'
  )
  await open('web/isles/index.html')
  await page.click('[data-place="0"]')
  assert.ok(await page.isVisible('#passport'))
  assert.equal(await page.locator('#shelf .pr-slot').count(), 1)
  await page.keyboard.press('Escape')
  await page.click('[data-place="3"]')
  assert.equal(await page.locator('#market button:disabled').count(), 2)
  await page.keyboard.press('Escape')
  await open('web/vault/index.html#binder')
  assert.equal(await page.locator('#cards .pr-slot').count(), 6)
  await page.selectOption('#file', { index: 8 })
  await page.click('#next')
  assert.equal(await page.locator('#file').evaluate((el) => el.selectedIndex), 0)
  assert.match(await page.innerText('#featured'), /Sunclaw/)
  await page.reload()
  assert.equal(await page.locator('#cards .pr-slot').count(), 6)
  await open('examples/space/index.html')
  await page.locator('.planet').first().focus()
  await page.keyboard.press('Enter')
  assert.equal(await page.innerText('#name'), 'Mercury')
  assert.ok(await page.isDisabled('#in'))
  assert.ok(await page.locator('#globe .Mercury').isVisible())
  const fallback = await page.evaluate(() => {
    const options = document.createElement('select')
    for (const name of ['First', 'Unavailable', 'Last']) options.add(new Option(name, name))
    options.options[1].disabled = true
    const next = document.createElement('button')
    const preview = document.createElement('img')
    const inspect = Playroom.inspector(options, { next, preview, wrap: true })
    next.click()
    const after = inspect.current
    inspect.destroy()
    next.click()
    return [after, inspect.current, preview.hidden]
  })
  assert.deepEqual(fallback, [2, 2, true])
  await open('docs/v0.6/index.html')
  for (const width of [320, 375, 414, 768, 1180]) {
    await page.setViewportSize({ width, height: 805 })
    assert.ok(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
      'Comparison width ' + width
    )
  }
  for (const key of ['vault', 'rush', 'isles', 'fizz', 'tidepool', 'space', 'gallery']) {
    await page.click('[data-key="' + key + '"]')
    for (const width of [1180, 375]) {
      await page.click('[data-size="' + width + '"]')
      await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
      for (const id of ['before', 'after'])
        assert.equal(await page.locator('#' + id).evaluate((el) => el.naturalWidth), width)
    }
  }
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('blocked')
      },
    })
  )
  await open('gallery/index.html')
  await page.click('.star')
  await page.click('#saved')
  assert.equal(await page.locator('.entry').count(), 1)
  assert.ok(await page.isVisible('#storage'))
  assert.deepEqual(errors, [])
  await page.close()
  console.log(
    'Collections, legacy favorites, prizes, keyboard selection, blocked storage and 28 comparisons passed'
  )
}
