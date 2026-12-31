import assert from 'node:assert/strict'

export async function checkDirection(browser, base) {
  const page = await browser.newPage({ viewport: { width: 900, height: 600 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'warning') errors.push(msg.text())
  })
  try {
    await page.setContent(`<!doctype html>
      <link rel="stylesheet" href="${base}dist/composition.css">
      <link rel="stylesheet" href="${base}dist/direction.css">
      <style>body { margin: 0 } button { width: 80px; height: 44px }</style>
      <main id="stage">
        <div class="pr-composition" id="board">
          <button class="pr-anchor" data-key="moon">Moon</button>
          <button class="pr-anchor" data-key="sun">Sun</button>
        </div>
      </main>
      <script defer src="${base}dist/direction.js"></script>`)
    const warnings = await page.evaluate(() => {
      const board = document.getElementById('board')
      board.style.width = '400px'
      const links = { moon: { pin: [100, 50] }, sun: [20, 50] }
      const phone = { kind: 'free', links }
      const warnings = []
      const controller = Playroom.direction(board, {
        phone,
        debug: (message, detail) => warnings.push({ message, detail }),
      })
      for (let i = 401; i < 415; i++) {
        board.style.width = i + 'px'
        controller.refresh()
      }
      links.moon.pin = [0, 50]
      board.dispatchEvent(new CustomEvent('pr:measure', { detail: { probe: true } }))
      links.moon.pin = [100, 50]
      controller.refresh()
      links.moon.pin = [75, 50]
      controller.refresh()
      links.moon.pin = [100, 50]
      controller.refresh()
      links.moon.pin = [20, 50]
      controller.refresh()
      links.moon = { relative: { to: 'earth', side: 'left' } }
      controller.refresh()
      links.moon = [70, 50]
      links.comet = [70, 90]
      controller.refresh()
      controller.destroy()
      // Unresolved collisions are silent by default. A successful automatic
      // correction must also stay silent with debug enabled.
      links.moon = [100, 50]
      delete links.comet
      Playroom.direction(board, { phone }).destroy()
      const corrected = Playroom.direction(board, { phone, budget: 60, debug: true })
      const moves = corrected.report.moves
      corrected.destroy()
      return { warnings, moves }
    })
    assert.ok(warnings.moves[0] > 0)
    assert.deepEqual(
      warnings.warnings.map((w) => w.detail.code),
      ['edge', 'edge', 'overlap', 'missing-target', 'unknown-key']
    )
    const [edge, again, overlap, missing, unknown] = warnings.warnings
    assert.deepEqual(edge.detail, {
      code: 'edge',
      variant: 'phone',
      width: 400,
      key: 'moon',
      keys: ['moon'],
      edge: 'right',
      inset: 48,
    })
    assert.match(edge.message, /moon.*48px.*right.*400px/)
    assert.equal(again.detail.width, 414)
    assert.equal(overlap.detail.key, 'sun')
    assert.equal(overlap.detail.to, 'moon')
    assert.equal(missing.detail.to, 'earth')
    assert.equal(unknown.detail.key, 'comet')

    // Mount the inner board first, then change the parent and the viewport
    // together. Focus must stay on the same DOM node throughout.
    await page.evaluate(async () => {
      const parent = document.getElementById('board')
      parent.style.width = ''
      parent.innerHTML =
        '<button class="pr-anchor">Map</button><div class="pr-center"><div id="scope" style="width:100%" class="pr-composition"><button class="pr-anchor">Dial</button></div></div>'
      const child = document.getElementById('scope')
      window.changes = []
      const mount = (el, artSize) => {
        const layout = { kind: 'free', links: [[50, 50]], protect: 0, artSize }
        return Playroom.direction(el, {
          wide: layout,
          phone: { ...layout, artSize: 80 },
          change: () => window.changes.push(el.id),
        })
      }
      window.child = mount(child, 40)
      window.parentBoard = mount(parent, 60)
      window.focused = child.querySelector('button')
      window.focused.focus()
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
      window.changes.length = 0
      window.addEventListener(
        'resize',
        () => {
          window.first = { events: [...window.changes], x: window.child.report.locations[0].x }
        },
        { once: true }
      )
    })
    await page.setViewportSize({ width: 400, height: 740 })
    await page.waitForFunction(() => window.first)
    const result = await page.evaluate(async () => {
      const settle = async () => {
        for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame)
      }
      await settle()
      const events = [...window.changes]
      document.getElementById('stage').style.width = '300px'
      await settle()
      const resized = window.child.report.locations[0].x
      const focused = document.activeElement === window.focused
      window.child.destroy()
      window.parentBoard.destroy()
      return { first: window.first, events, resized, focused }
    })
    assert.deepEqual(result, {
      first: { events: ['board', 'scope'], x: 160 },
      events: ['board', 'scope'],
      resized: 120,
      focused: true,
    })
    await page.evaluate(() => {
      const stage = document.getElementById('stage')
      stage.style.width = ''
      stage.innerHTML = '<div style="height:600px"></div>'
      window.fitter = Playroom.fitScreen(document.body, {
        smart: true,
        flexible: false,
        minScale: 0,
      })
      window.addEventListener('resize', () => {
        window.scale = window.fitter.state.scale
      })
    })
    await page.setViewportSize({ width: 740, height: 300 })
    await page.waitForFunction(() => window.scale !== undefined)
    assert.equal(await page.evaluate(() => window.scale), 0.5)
    await page.evaluate(() => window.fitter.destroy())
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
}
