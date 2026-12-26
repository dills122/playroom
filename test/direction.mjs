import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
const require = createRequire(import.meta.url)
const b = await chromium.launch()
try {
  const p = await b.newPage({ offline: true, viewport: { width: 1180, height: 820 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(4000)
  const open = async (name) => {
    await p.goto(pathToFileURL(name + '/index.html').href)
    await ready()
  }
  const ready = () =>
    p.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map((i) => i.decode()))
      for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r))
    })
  const resize = async (width) => {
    await p.setViewportSize({ width, height: 820 })
    await ready()
  }
  const click = (sel) => p.locator(sel).first().click()
  const audit = async (name) => {
    await p.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
    const result = await p.evaluate(async () =>
      (
        await axe.run(document, {
          preload: false,
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
        })
      ).violations.map((v) => [
        v.id,
        v.nodes.slice(0, 4).map((n) => [n.target, n.failureSummary.slice(-150)]),
      ])
    )
    if (result.length) errors.push([name, result])
  }
  const check = async (name) => {
    await audit(name)
    for (const w of [320, 375, 540, 768, 960, 1180]) {
      await resize(w)
      const problem = await p.evaluate(() => {
        if (document.documentElement.scrollWidth > innerWidth + 1) return 'overflow'
        for (const nav of document.querySelectorAll('.pr-composition')) {
          const items = [...nav.querySelectorAll(':scope > .pr-anchor')].filter((el) => !el.hidden)
          for (const [i, el] of items.entries()) {
            const a = el.getBoundingClientRect()
            if (a.width < 24 || a.height < 24 || a.left < 0 || a.right > innerWidth + 0.1)
              return 'bounds ' + el.textContent
            for (const b of items.slice(i + 1).map((n) => n.getBoundingClientRect()))
              if (a.left < b.right && a.right > b.left && a.bottom > b.top && a.top < b.bottom)
                return 'overlap ' + el.textContent
          }
        }
        return ''
      })
      if (problem) errors.push([name, w, problem])
    }
    console.log(
      name,
      await p
        .locator('.pr-composition')
        .evaluateAll((list) => list.map((n) => n.dataset.fallback || 'spatial'))
    )
  }
  for (const [id, answer] of [
    ['starhopper', [1, 0, 2, 1, 0]],
    ['treetop', [1, 0, 2, 1]],
  ]) {
    await open('adventures/' + id)
    await check(id)
    await p.waitForSelector('[data-arranged]')
    for (const [i, n] of answer.entries()) {
      await p.locator('.pr-anchor').nth(i).click()
      const options = p.locator('#room [data-body] button')
      await options.nth((n + 1) % 3).click()
      assert.ok(await p.innerText('#response'))
      await options.nth(n).click()
      await click('#leave')
    }
    await p.reload()
    await p.waitForSelector('#finish')
    await click('#again')
    assert.ok(await p.locator('#finish').isHidden())
  }
  await open('adventures/pixel')
  await check('pixel')
  const x = async () => (await p.locator('#paint').boundingBox()).x
  let left = await x()
  await p.locator('#paint .bar button').first().press('ArrowRight')
  assert.ok((await x()) > left)
  await click('#tidy')
  assert.equal(await x(), left)
  await click('#clear')
  await click('#pixels button')
  await p.fill('textarea', 'See you soon!')
  await p.reload()
  assert.equal(await p.inputValue('#message'), 'See you soon!')
  assert.match(await p.getAttribute('#saveArt', 'href'), /^data:image\/png/)
  await click('#paint .bar button:last-child')
  await click('[data-win=paint]')
  await open('adventures/saturday')
  for (const w of [744, 768, 800]) {
    await resize(w)
    for (const [i, count] of [
      [4, 4],
      [5, 3],
    ]) {
      await click('[data-go="' + i + '"]')
      for (let n = 0; n < count; n++) {
        if (n) await click('#next')
        await ready()
        assert.equal(
          await p.locator('#layout').getAttribute('data-fallback'),
          null,
          'TV ' + w + ' ' + i + ' ' + n
        )
      }
    }
  }
  await resize(1280)
  await open('docs/research/layout-lab')
  await audit('Layout Lab')
  await click('#explore summary')
  for (const k of [
    'spiral',
    'fan',
    'constellation',
    'scatter',
    'contour',
    'clusters',
    'perspective',
    'ribbon',
    'orbit',
  ]) {
    await click('[data-kind="' + k + '"]')
    assert.equal(await p.locator('#links button').count(), 6)
  }
  await click('[data-tab=layers]')
  await click('#multi input')
  await p.selectOption('#pathSelect', { index: 1 })
  await click('#assign')
  await click('#lock')
  await click('#oval')
  await click('#hideLayer')
  await click('#export')
  await p.waitForSelector('#test0')
  assert.equal(await p.locator('#twins a').count(), 12)
  const source = await p.inputValue('#source')
  assert.ok(source.includes('Playroom.direction'))
  await click('#shut')
  await click('#reset')
  await click('[data-tab=fit]')
  await click('#variant')
  await click('#export')
  const code = await p.inputValue('#source')
  const q = await b.newPage({ offline: true })
  q.on('pageerror', (e) => errors.push(e.message))
  await q.route('https://cdn.jsdelivr.net/**', (route) =>
    route.fulfill({ path: route.request().url().split('/').slice(-2).join('/') })
  )
  await q.setContent(code)
  await q.waitForSelector('#artboard[data-arranged]', { timeout: 3500 })
  await q.setViewportSize({ width: 375, height: 820 })
  await q.waitForSelector('#artboard[data-compact][data-arranged]', { timeout: 3500 })
  await click('#fitScreen')
  await p.waitForSelector('#twins [data-pr-fit]')
  const fitted = await p.inputValue('#source')
  assert.ok(fitted.includes('PlayroomScreen.fitScreen'))
  await q.goto('about:blank')
  await q.setViewportSize({ width: 1024, height: 560 })
  await q.setContent(fitted)
  await q.waitForSelector('body[data-pr-fit="on"] #artboard[data-arranged]')
  assert.ok(
    await q.evaluate(
      () =>
        document.documentElement.scrollHeight <= innerHeight + 1 &&
        document.querySelector('#artboard').getBoundingClientRect().bottom <=
          document.querySelector('footer').getBoundingClientRect().top
    )
  )
  await q.click('[data-fit-toggle]')
  assert.equal(await q.getAttribute('body', 'data-pr-fit'), null)
  await q.close()
  console.log('Lab exports, interactive stages and 21 TV caption states passed')
  for (const demo of require('../gallery/catalog.js').filter(
    (d) => d.collection === 'Time capsule'
  )) {
    await open('capsule/' + demo.id)
    await check(demo.id)
    if ((await p.locator('#board[data-arranged]').count()) !== 1) errors.push(demo.id + ' lost shape')
    const button = (i) => p.locator('.pr-anchor').nth(i).click()
    switch (demo.id) {
      case 'stars':
        for (let i = 0; i < 7; i++) await button(i)
        assert.match(await p.innerText('#msg'), /Polaris/)
        break
      case 'show':
        await button(0)
        await button(1)
        await button(2)
        await click('#go')
        assert.match(await p.innerText('#msg'), /Now showing/)
        await click('#clear')
        break
      case 'skate':
        for (const i of [3, 0, 1]) await button(i)
        assert.match(await p.innerText('#msg'), /Clean/)
        break
      case 'blink':
        await click('#go')
        await p.waitForFunction(() => document.getElementById('screen').textContent === 'GO')
        await button(0)
        assert.ok(await p.locator('#go').isEnabled())
        break
      case 'rail':
        for (let i = 0; i < 5; i++) await button(i)
        assert.match(await p.innerText('#msg'), /pier/)
        break
      case 'scoops':
        await button(2)
        assert.match(await p.innerText('#msg'), /Chocolate/)
        break
      case 'lagoon':
        await button(1)
        assert.match(await p.innerText('#msg'), /got it/)
        break
      case 'drakes':
        await button(2)
        assert.match(await p.innerText('#msg'), /won/)
        break
      case 'dig':
        for (let i = 0; i < 9; i++) await button(i)
        assert.match(await p.innerText('#msg'), /complete/)
        break
      case 'stick':
        await button(1)
        assert.equal(await p.locator('.decal').count(), 1)
        await click('#remove')
        assert.equal(await p.locator('.decal').count(), 0)
        break
      case 'wind':
        await button(4)
        await button(3)
        assert.match(await p.innerText('#msg'), /Perfect/)
        break
      case 'orbit':
        for (const i of [0, 4, 1, 6, 2, 5, 3, 7]) await button(i)
        assert.match(await p.innerText('#msg'), /Tank full/)
        break
    }
  }
  if (errors.length) console.error(JSON.stringify(errors).slice(0, 3500))
  assert.equal(errors.length, 0)
} finally {
  await b.close()
}
