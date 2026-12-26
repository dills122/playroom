import assert from 'node:assert/strict'
export async function adventures(page, open, audit) {
  const press = (name) => page.getByRole('button', { name, exact: true }).click()
  const text = async (selector, pattern) => assert.match(await page.innerText(selector), pattern)
  async function visit(slug) {
    await open('adventures/' + slug + '/index.html')
    await audit(slug)
    if (slug === 'lab') return
    const scene = page.locator('.pr-scene')
    await scene.locator('img').evaluate((img) => img.decode())
    for (const width of [320, 375, 477, 500, 520, 600, 768, 820, 1180]) {
      await page.setViewportSize({ width, height: 805 })
      const valid = await scene.evaluate((map) => {
        const frame = map.querySelector('img').getBoundingClientRect()
        const items = [...map.querySelectorAll('button')].map((b) => b.getBoundingClientRect())
        return items.every(
          (a, i) =>
            a.height >= 44 &&
            (frame.width < 448
              ? a.top >= frame.bottom
              : a.left >= frame.left &&
                a.right <= frame.right &&
                a.top >= frame.top &&
                a.bottom <= frame.bottom) &&
            items
              .slice(i + 1)
              .every(
                (b) => a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom
              )
        )
      })
      assert.ok(valid, slug + ' hotspots at ' + width)
    }
  }
  await visit('maplewood')
  await page.focus('[data-room="0"]')
  await page.keyboard.press('Enter')
  await press('7 pencils')
  await text('#response', /counting by fours/)
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('[data-room="0"]:focus').count())
  for (const [i, answer] of ['12 pencils', 'Red and yellow', 'hair', 'Clap'].entries()) {
    await page.click('[data-room="' + i + '"]')
    await press(answer)
    await text('#response', /Star earned/)
    await page.click('#answers button')
  }
  await page.reload()
  await text('#note', /All-Star/)
  assert.equal(await page.locator('#stars [data-earned]').count(), 4)
  await page.click('#again')
  await text('#total', /0 \/ 4/)
  // Remove the image URL to exercise the error path without requesting a missing file.
  await page.evaluate(() => {
    const img = document.querySelector('#school img')
    img.removeAttribute('src')
    img.dispatchEvent(new Event('error'))
  })
  await page.waitForSelector('#school:not([data-ready])')
  assert.equal(
    await page.locator('[data-room="2"]').evaluate((el) => getComputedStyle(el).position),
    'static'
  )
  await page.click('[data-room="2"]')
  await text('#location', /Library/)
  await visit('lab')
  for (const [i, choice] of ['Sink', 'Sink', 'Sink', 'Stay put', 'Stick', 'Stay put'].entries()) {
    await press(choice)
    if (!i) await text('#speech', /Surprise/)
    assert.equal(
      await page.getAttribute('#apparatus', 'data-result'),
      ['float', 'sink', 'sink', 'stay put', 'stick', 'stay put'][i]
    )
    await page.click('#choices button')
  }
  assert.equal(await page.locator('#notes li:visible').count(), 6)
  await page.click('#clear')
  await text('#total', /0 \/ 6/)
  await visit('planet')
  await page.setViewportSize({ width: 320, height: 700 })
  for (const [i, steps] of ['☾★✦★', '258', '♣♣♥♥♦♦', '→↑↓↑'].entries()) {
    await page.click('[data-zone="' + i + '"]')
    if (!i) {
      await press('★')
      await text('#result', /Almost/)
    }
    for (const key of steps) await press(key)
    await page.click('#done')
    await page.reload()
    await text('#count', new RegExp(i + 1 + ' / 4'))
  }
  await page.click('#wake')
  await text('#bloom', /You woke/)
  await page.reload()
  await text('#log', /bloom/)
  await page.click('#wake')
  await page.click('#new')
  await text('#count', /0 \/ 4/)
  await page.setViewportSize({ width: 1180, height: 805 })
  console.log('Four rooms, six experiments, four charms, layout fallback and progress passed')
}
