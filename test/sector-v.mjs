import assert from 'node:assert/strict'

// A successful mount alone cannot tell us who actually lays out a page.
// Test observable behavior against either the repository or the npm example.
export async function sectorV(browser, site) {
  const root = new URL('after-school/sector-v/', site).href
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  page.setDefaultTimeout(5000)
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => {
    window.mountErrors = []
    document.addEventListener('pr-error', e => window.mountErrors.push(e.target.localName))
  })
  const go = async path => {
    await page.goto(root + path + '.html')
    await page.waitForSelector('html.online')
    await page.evaluate(() => document.fonts.ready)
    assert.deepEqual(await page.evaluate(() => window.mountErrors), [], path)
  }
  const controls = async () => page.evaluate(() => {
    const board = document.querySelector('#pins')
    return {
      count: board.controller.report.controls.length,
      active: board.controller.report.selected || '',
      room: document.querySelector('.rooms [aria-pressed="true"]')?.dataset.room || '',
      open: document.querySelectorAll('.door.open').length,
      top: board.getBoundingClientRect().top + scrollY,
    }
  })
  const rooms = ['lookout', 'command', 'bunks', 'hangar', 'workshop', 'base']
  const focused = selector => page.locator(selector).evaluate(el => el === document.activeElement)
  const sizes = [[320,568], [390,844], [672,760], [768,1024], [1024,700], [1280,800]]
  try {
    for (const path of ['index', ...rooms, 'briefing']) {
      await go(path)
      if (path !== 'index') {
        assert.equal(await page.locator('.kit[href]').count(), path === 'base' ? 0 : 1, path)
        if (rooms.includes(path)) {
          const current = page.locator('nav [aria-current="page"]')
          assert.equal(await current.getAttribute('data-room'), path)
          assert.equal(await current.evaluate(el => el.matches('[href], [data-trip]')), false)
          assert.equal(await page.locator('nav [data-room][href]').count(), rooms.length - 1)
          if (path !== 'base') assert.equal(await page.getByRole('link', {name:/^6\s+Field file$/}).count(), 1)
        }
      }
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height })
        const result = await page.evaluate(async () => {
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
          const world = document.querySelector('pr-world')
          const css = getComputedStyle(world)
          const stage = world.querySelector('[data-region=stage]').getBoundingClientRect()
          const rail = world.querySelector('[data-region=rail]').getBoundingClientRect()
          const clipped = [...document.querySelectorAll('button, a, .pr-window, .pr-readout')]
            .filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 2)
            .map(el => el.textContent.trim().slice(0,40))
          return {
            grid: css.display,
            split: stage.left > rail.left && stage.left >= rail.right - 1,
            spill: document.documentElement.scrollWidth - innerWidth,
            clipped,
          }
        })
        assert.deepEqual(result, {
          grid:'grid', split:path === 'index' && width >= 672, spill:0, clipped:[],
        }, path + ' at ' + width + ' ' + JSON.stringify(result))
        if (path === 'index') {
          const initial = await controls()
          assert.equal(initial.count, 6)
          await page.locator('[data-room=command]').click()
          const current = await controls()
          assert.equal(current.active, 'command')
          assert.equal(current.room, 'command')
          assert.equal(current.open, 1)
          assert.ok(Math.abs(initial.top-current.top) < 2, 'Map moved on selection at ' + width)
          await page.keyboard.press('Escape')
          assert.equal((await controls()).active, '')
          for (const key of rooms) {
            await page.locator('[data-room=' + key + ']').click()
            const hit = page.locator('#pins [data-key=' + key + ']')
            await hit.scrollIntoViewIfNeeded()
            const overlaps = await hit.evaluate(button => {
              const rect = button.getBoundingClientRect()
              const link = document.querySelector('.enter-pin').getBoundingClientRect()
              const center = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
              const others = [...document.querySelectorAll('#pins [data-key]')].filter(el => {
                const r = el.getBoundingClientRect()
                return button !== el && r.left < link.right && r.right > link.left &&
                  r.top < link.bottom && r.bottom > link.top
              }).map(el => el.dataset.key)
              return [button.contains(center), link.height >= 44, others]
            })
            assert.deepEqual(overlaps, [true, true, []], key + ' at ' + width + 'px')
            await hit.click()
            assert.equal((await controls()).active, '', 'second click closes ' + key)
          }
        }
      }
    }
    await go('index')
    // A keyboard user can enter the room immediately or dismiss the preview.
    // The drawing and the directory share a room key, but have different openers.
    for (const [opener, entry, other] of [
      ['#pins [data-key=command]', '.enter-pin', '.enter-room'],
      ['.rooms [data-room=command]', '.enter-room', '.enter-pin'],
    ]) {
      await page.locator(opener).press('Enter')
      assert.ok(await focused(entry), opener + ' should focus its own entry link')
      await page.locator(other).focus()
      await page.keyboard.press('Escape')
      assert.ok(await focused(opener), 'Escape should return to ' + opener + ' from either link')
      assert.equal((await controls()).open, 0)
    }
    await page.locator('.rooms [data-room=hangar]').click()
    assert.equal(await focused('.enter-room'), false, 'Pointer activation should keep the current context')
    await page.locator('#motion').focus()
    await page.keyboard.press('Escape')
    assert.ok(await focused('#motion'), 'Closing a preview should leave unrelated focus alone')
    await page.locator('#pins [data-key=hangar]').evaluate(button => button.click())
    assert.ok(await focused('#motion'), 'Programmatic selection should not claim the keyboard')
    await page.keyboard.press('Escape')
    await page.locator('[data-view=inside]').press('Enter')
    assert.equal((await controls()).open, 6)
    for (const key of rooms) {
      await page.locator('#pins [data-key='+key+']').press('Enter')
      assert.ok(await focused('.enter-pin'), key + ' cutaway should focus its picture link')
      const state = await controls()
      assert.equal(state.room, key)
      assert.equal(state.active, key)
      assert.equal(await page.getAttribute('.enter-pin','href'), key+'.html')
      const aligned = await page.evaluate(key => {
        const pin = document.querySelector('#pins [data-key='+key+']').getBoundingClientRect()
        const link = document.querySelector('.enter-pin').getBoundingClientRect()
        const x = link.left+link.width/2, y = link.top+link.height/2
        return Math.abs(x-pin.left-pin.width/2)<2 && y>=pin.top && y<=pin.bottom
      },key)
      assert.ok(aligned, key + ' entry link must follow its hit area')
    }
    await page.locator('[data-view=outside]').click()
    assert.equal((await controls()).open, 0)
    await page.locator('[data-room=base]').click()
    assert.equal((await controls()).open, 1)
    await page.locator('[data-room=base]').click()
    assert.equal((await controls()).room, '')
    await go('workshop')
    assert.deepEqual(await page.locator('.dial-label').allTextContents(), ['Tool · Plunger', 'Leaf blower'])
    await page.locator('[data-step="1"]').first().click()
    await page.locator('[data-step="-1"]').last().click()
    assert.deepEqual(await page.locator('pr-sequence').evaluateAll(ds => ds.map(d => d.controller.index)), [1,2])
    assert.deepEqual(await page.locator('.dial-label').allTextContents(), ['Tool · Taffy', 'Pickle battery'])
    await page.click('#save')
    await go('bunks')
    await page.fill('#alias','Agent Toast')
    await page.click('#save')
    assert.equal(await page.textContent('.kit span'), '2/5')
    await page.click('.kit')
    await page.waitForURL('**/base.html')
    await page.waitForSelector('html.online')
    assert.equal(await page.locator('.kit').count(), 0)
    assert.equal(await page.evaluate(() => Array.from(document.links).some(a => a.pathname === location.pathname)), false)
    assert.equal(await page.locator('progress').evaluate(p => p.value), 2)
    await page.click('nav [data-room=workshop]')
    await page.waitForURL('**/workshop.html')
    assert.equal(await page.textContent('.kit span'), '2/5')
    await go('index')
    assert.equal(await page.locator('.file-status progress').evaluate(p => p.value), 2)
    await page.locator('[data-room=workshop]').click()
    assert.match(await page.innerText('.memo'), /On file: Pickle Taffy/)
    await page.keyboard.press('Escape')
    await page.locator('.file-status a').click()
    await page.waitForURL('**/base.html')
    assert.equal(await page.locator('progress').evaluate(p => p.value), 2)
    await page.click('#fill')
    assert.equal(await page.locator('progress').evaluate(p => p.value), 5)
    assert.ok(await page.isVisible('#download'))
    assert.match(await page.innerText('.edits'), /AGENT TOAST/)
    await go('index')
    assert.equal(await page.locator('.file-status progress').evaluate(p => p.value), 5)
    assert.equal(await page.textContent('.memo h2'), 'File complete')

    // The file from 0.18 omits unfilled entries. Zero is a saved choice.
    await page.evaluate(() => localStorage.setItem('sv.fieldfile.1', '{"workshop":[0,0],"command":0}'))
    await go('index')
    assert.equal(await page.locator('.file-status progress').evaluate(p => p.value), 2)
    await page.locator('[data-room=command]').click()
    assert.match(await page.innerText('.memo'), /Deep Freeze/)
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
      get() { throw new Error('No storage') }
    }))
    await go('bunks')
    await page.fill('#alias', 'Sneaky Fox')
    await page.click('#save')
    assert.ok(page.url().includes('#kit='))
    assert.doesNotMatch(decodeURIComponent(page.url()), /sneaky/i)
    await page.click('#return')
    await page.waitForSelector('html.online #pins')
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('.file-status progress').evaluate(p => p.value), 1)
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
}

// Block one package asset at a time on a fresh document. These assertions
// would fail if local CSS or JS quietly took over for the library again.
export async function sectorDependencies(browser, site) {
  const base = new URL('after-school/sector-v/', site)
  for (const path of ['index.html', 'workshop.html']) {
    const tree = path === 'index.html'
    const assets = [null, 'world.css', 'playroom.css', 'stage.css', 'sector-v.js']
    if (tree) assets.push('placement.js')
    for (const asset of assets) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
      try {
        if (asset) {
          const path = asset === 'sector-v.js' ? 'after-school/registrations/' : 'dist/'
          await page.route('**/' + path + asset, route => route.abort())
        }
        await page.goto(new URL(path, base).href)
        const state = await page.evaluate(() => {
          const style = selector => getComputedStyle(document.querySelector(selector))
          return {
            world: style('pr-world').display,
            stage: style('pr-stage').borderTopWidth,
            layout: style('.rooms, .station').display,
            face: style('.rooms button, #save').backgroundImage,
            pins: document.querySelectorAll('#pins button').length,
            active: [...document.querySelectorAll('pr-connected, pr-picker, pr-sequence')].filter(c => c.controller).length,
            fallback: document.querySelector('.field-guide').getBoundingClientRect().height > 0,
          }
        })
        const why = path + ' without ' + (asset || 'any blocking')
        assert.equal(state.world === 'grid', asset !== 'world.css', why)
        assert.equal(state.stage !== '0px', asset !== 'stage.css', why)
        assert.equal(state.face !== 'none', asset !== 'playroom.css', why)
        if (asset !== 'sector-v.js') {
          assert.equal(state.layout === (tree ? 'grid' : 'flex'), asset !== 'playroom.css', why)
        }
        assert.equal(state.pins, tree && asset !== 'sector-v.js' ? 6 : 0, why)
        assert.equal(state.active, asset === 'sector-v.js' ? 0 : 2, why)
        assert.equal(state.fallback, asset === 'sector-v.js', why)
        if (tree && (!asset || asset === 'placement.js')) {
          await page.setViewportSize({ width:390, height:844 })
          const button = page.locator('#pins [data-key=base]')
          await button.press('Enter')
          const entry = asset ? '.enter-room' : '.enter-pin'
          assert.ok(await page.locator(entry).evaluate(el => el === document.activeElement), why)
          await page.keyboard.press('Escape')
          assert.ok(await button.evaluate(el => el === document.activeElement), why)
          await page.click('.rooms [data-room=base]')
          assert.equal(await page.isVisible('.enter-pin'), !asset, why)
          await page.click('.enter-room')
          await page.waitForURL('**/base.html')
          assert.equal(await page.locator('.kit').count(), 0)
        }
      } finally {
        await page.close()
      }
    }
  }
}
