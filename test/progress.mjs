import assert from 'node:assert/strict'

export async function progress(browser) {
  const page = await browser.newPage({ viewport: { width: 375, height: 800 }, offline: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(4000)
  const visit = (path) => page.goto(new URL('../' + path, import.meta.url).href)
  const seed = async (key, data) => {
    await page.evaluate(
      ([key, data]) => localStorage.setItem('playroom.web.' + key, JSON.stringify(data)),
      [key, data]
    )
    await page.reload()
  }
  await visit('adventures/maplewood/index.html')
  await page.evaluate(() => localStorage.setItem('untouched', 'yes'))
  await seed('maplewood', { stars: [0, 1] })
  assert.match(await page.textContent('#resume'), /library/)
  await page.click('#resume')
  await page.getByRole('button', { name: 'hair', exact: true }).click()
  await page.click('#answers button')
  await page.click('#resume')
  await page.getByRole('button', { name: 'Clap', exact: true }).click()
  await page.click('#answers button')
  assert.equal(await page.locator('#stars [data-earned]').count(), 4)
  await page.click('#again')
  assert.equal(await page.evaluate(() => localStorage.getItem('untouched')), 'yes')
  await page.click('[data-room="1"]')
  await page.getByRole('button', { name: 'Red and yellow' }).click()
  await page.reload()
  assert.equal(await page.locator('#stars [data-earned]').count(), 1)
  await seed('maplewood', { stars: [0, 0, 9] })
  assert.ok(await page.isVisible('#saving'))
  assert.equal(await page.locator('#stars [data-earned]').count(), 0)

  await visit('adventures/lab/index.html')
  await page.click('#marks button:nth-child(4)')
  await page.getByRole('button', { name: 'Stay put' }).click()
  await page.click('#choices button')
  assert.match(await page.textContent('#prompt'), /Steel nut/)
  await page.reload()
  assert.match(await page.textContent('#total'), /0 \/ 6/)

  await visit('examples/tidepool/index.html')
  await page.click('#animals button:nth-child(2)')
  await page.click('#spot')
  await page.click('#animals button:first-child')
  await page.fill('#notes', 'only this visit')
  await page.click('#spot')
  await page.click('#next')
  assert.match(await page.textContent('#animal'), /anemone/i)
  await page.reload()
  assert.equal(await page.inputValue('#notes'), '')
  assert.equal(await page.locator('#animals [data-earned]').count(), 0)

  await visit('web/rush/index.html#favorites')
  await seed('rush', { favorites: [1, 2, 2], best: { 2: 120 } })
  await page.click('#collection [data-game="2"]')
  await page.waitForSelector('#play h2:focus')
  assert.match(await page.textContent('#score'), /120/)
  await page.goBack()
  await page.waitForSelector('#category:focus')
  assert.equal(await page.getAttribute('.pr-nav [aria-current]', 'href'), '#favorites')
  await page.goForward()
  await page.waitForSelector('#play h2:focus')
  const read = key => page.evaluate(k => JSON.parse(localStorage.getItem('playroom.web.' + k)), key)
  assert.deepEqual((await read('rush')).favorites, [1, 2, 2], 'Opening an old scorecard must not rewrite it')
  await page.click('#favorite')
  assert.deepEqual(await read('rush'), { favorites: [1], best: { 2: 120 } })
  await page.evaluate(() => (location.hash = 'missing'))
  await page.waitForSelector('#home:visible')

  await visit('web/fizz/index.html#codes')
  for (const unlocked of [[0, 2, 2, 11], [0, 99]]) {
    await seed('frenzy', { unlocked })
    assert.deepEqual(await read('frenzy'), { unlocked })
    await page.fill('#input', 'GLOOP7')
    await page.press('#input', 'Enter')
    assert.deepEqual((await read('frenzy')).unlocked, unlocked.includes(99) ? unlocked : [0, 2, 1])
    assert.equal(await page.isVisible('#saving'), unlocked.includes(99))
  }

  await visit('web/buddy/index.html#away')
  await seed('buddy', { icon: 1, color: 1, mood: 'LOL', glitter: false })
  assert.match(await page.textContent('#welcome'), /welcome back/)
  await page.waitForFunction(() =>
    document.getElementById('signature').textContent.includes('Marmalade')
  )
  await page.fill('#text', 'private text')
  await page.click('a[href="#maker"]')
  await page.click('#random')
  assert.ok(
    !(await page.evaluate(() => localStorage.getItem('playroom.web.buddy').includes('private text')))
  )
  await visit('web/vault/index.html#arena')
  await page.click('#duel')
  const afterBattle = await page.textContent('#packsLeft')
  await page.click('a[href="#binder"]')
  await page.goBack()
  await page.waitForSelector('#duel:visible')
  assert.equal(await page.textContent('#packsLeft'), afterBattle)
  await page.reload()
  assert.equal(await page.textContent('#packsLeft'), afterBattle)
  await seed('vault', { owned: [999], packs: -10 })
  assert.ok(await page.isVisible('#saving'))
  assert.match(await page.textContent('#collection'), /3\/9/)

  await visit('docs/v0.5/index.html')
  for (const width of [320, 375, 414, 768, 1180]) {
    await page.setViewportSize({ width, height: 805 })
    assert.ok(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
      'Report overflow at ' + width
    )
  }
  for (const key of ['maplewood', 'lab', 'tidepool', 'rush', 'buddy', 'vault']) {
    await page.click('[data-key="' + key + '"]')
    for (const width of [375, 1180]) {
      await page.click('[data-size="' + width + '"]')
      await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
      assert.equal(await page.locator('#after').evaluate((i) => i.naturalWidth), width)
    }
  }

  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked')
      },
    })
  )
  await visit('adventures/maplewood/index.html')
  await page.click('#resume')
  await page.getByRole('button', { name: '12 pencils' }).click()
  await page.click('#answers button')
  assert.match(await page.textContent('#saving'), /this visit/)
  assert.match(await page.textContent('#total'), /1 \/ 4/)
  assert.deepEqual(errors, [])
  await page.close()
  const plain = await browser.newPage({ javaScriptEnabled: false })
  await plain.goto(new URL('../web/buddy/index.html#away', import.meta.url).href)
  assert.ok(await plain.isVisible('#away'))
  await plain.close()
  console.log(
    'Paths, legacy saves, private notes, blocked storage, history, focus and six comparisons passed'
  )
}
