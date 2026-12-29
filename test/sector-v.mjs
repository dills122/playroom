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
  const sizes = [[320,568], [390,844], [672,760], [768,1024], [1024,700], [1280,800]]
  try {
    for (const path of ['index', ...rooms, 'briefing']) {
      await go(path)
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
    await page.locator('[data-view=inside]').press('Enter')
    assert.equal((await controls()).open, 6)
    for (const key of rooms) {
      await page.locator('#pins [data-key='+key+']').press('Enter')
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
    await go('base')
    assert.equal(await page.locator('progress').evaluate(p => p.value), 2)
    await page.click('#fill')
    assert.equal(await page.locator('progress').evaluate(p => p.value), 5)
    assert.ok(await page.isVisible('#download'))
    assert.match(await page.innerText('.edits'), /AGENT TOAST/)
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
    for (const asset of [null, 'world.css', 'playroom.css', 'stage.css', 'elements.js']) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
      try {
        if (asset) await page.route('**/dist/' + asset, route => route.abort())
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
        if (asset !== 'elements.js') {
          assert.equal(state.layout === (tree ? 'grid' : 'flex'), asset !== 'playroom.css', why)
        }
        assert.equal(state.pins, tree && asset !== 'elements.js' ? 6 : 0, why)
        assert.equal(state.active, asset === 'elements.js' ? 0 : 2, why)
        assert.equal(state.fallback, asset === 'elements.js', why)
      } finally {
        await page.close()
      }
    }
  }
}
