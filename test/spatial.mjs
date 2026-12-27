import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'

const engine = process.argv.includes('--firefox')
  ? firefox
  : process.argv.includes('--webkit')
  ? webkit
  : chromium
const browser = await engine.launch()
try {
  const page = await browser.newPage({ offline: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setContent(`<!doctype html><body data-playroom="shelf"><nav class="pr-composition" aria-label="Map">
    <button class="pr-anchor" data-key="map" style="width:140px">Map of the sky</button>
    <button class="pr-anchor" data-key="star" style="width:60px">Star</button>
    <button class="pr-anchor" data-key="sun" style="width:40px">Sun</button>
  </nav></body>`)
  for (const file of ['playroom', 'composition', 'direction'])
    await page.addStyleTag({ path: 'dist/' + file + '.css' })
  await page.addScriptTag({ path: 'dist/direction.js' })
  const result = await page.evaluate(async () => {
    await document.fonts.ready
    const board = document.querySelector('nav')
    const [a, b, c] = board.children
    const resize = (w, probe = false) => {
      board.style.width = w + 'px'
      board.dispatchEvent(new CustomEvent('pr:measure', { detail: { probe } }))
      return d.report
    }
    const shape = {
      kind: 'drawn',
      nodes: [
        [15, 50],
        [85, 50],
      ],
      spacing: 'labels',
      ratio: 200,
    }
    const phone = {
      kind: 'free',
      links: { map: { free: [25, 25] }, star: { free: [50, 50] }, sun: { free: [80, 75] } },
      ratio: 100,
    }
    const opts = { wide: shape, phone, fluid: { from: 400, to: 800 }, variants: [] }
    board.style.width = '800px'
    let published = 0
    board.addEventListener('pr:layout', () => published++)
    const d = Playroom.direction(board, opts)
    b.focus()
    const rect = () => [a, b, c].map((el) => el.getBoundingClientRect())
    const [map, star, sun] = rect()
    const gaps = [star.left - map.right, sun.left - star.right]
    const check = resize(399, true)
    const calls = published
    const afterProbe = resize(525)
    const statuses = []
    let maxStep = 0,
      prev
    for (let width = 400; width <= 800; width += 2) {
      const r = resize(width)
      if (r.reason) throw Error(width + ' ' + r.reason)
      const [x, y, z] = rect()
      if (x.right > y.left || y.right > z.left) throw Error('Crossing anchors at ' + width)
      if (prev)
        maxStep = Math.max(
          maxStep,
          ...r.locations.map((p, i) => Math.hypot(p.x - prev[i].x, p.y - prev[i].y))
        )
      prev = r.locations
      statuses.push(r.fluid)
    }
    const midpoint = resize(600)
    const focus = document.activeElement === b
    opts.variants.push({ name: 'poster', maxWidth: 400, layout: phone })
    opts.viewport = { width: 320, height: 540 }
    const named = resize(640)
    opts.variants = []
    shape.links = {
      map: { pin: [40, 50] },
      star: { relative: { to: 'map', side: 'right', gap: 16 } },
      sun: { relative: { to: 'star', side: 'above', gap: 22 } },
    }
    const linked = resize(800)
    const [u, v, w] = rect()
    const margins = [v.left - u.right, v.top - w.bottom]
    a.style.width = '160px'
    resize(800)
    margins.push(rect()[1].left - rect()[0].right)
    shape.links.star.relative.to = 'sun'
    const cycle = resize(800)
    const list = !board.hasAttribute('data-arranged') && document.activeElement === b
    delete shape.links
    shape.zones = [
      {
        points: [
          [0, 0],
          [25, 0],
          [25, 70],
          [0, 70],
        ],
      },
    ]
    const blocked = resize(800)
    shape.zones = [
      {
        points: [
          [0, 0],
          [80, 0],
        ],
      },
    ]
    const invalid = resize(800)
    shape.zones = []
    opts.fluid = { from: 700, to: 500 }
    const range = resize(800)
    d.destroy()
    resize(650)
    const clean = !board.hasAttribute('data-directed') && !a.style.getPropertyValue('--pr-place-x')
    return {
      gaps,
      check,
      calls,
      afterProbe,
      maxStep,
      statuses,
      midpoint,
      focus,
      named,
      linked,
      margins,
      cycle,
      list,
      blocked,
      invalid,
      range,
      clean,
    }
  })
  assert.deepEqual(errors, [])
  assert.ok(Math.abs(result.gaps[0] - result.gaps[1]) < 1)
  assert.equal(result.calls, 1)
  assert.equal(result.check.compact, true)
  assert.equal(result.afterProbe.compact, false)
  assert.ok(result.maxStep < 4)
  assert.deepEqual(
    result.statuses,
    Array.from({ length: 201 }, (_, i) => i / 200)
  )
  assert.equal(result.midpoint.variant, 'fluid')
  assert.ok(Math.abs(result.midpoint.locations[0].x - 120) < 1)
  assert.equal(result.focus, true)
  assert.equal(result.named.variant, 'poster')
  assert.equal(result.named.fluid, null)
  assert.equal(result.linked.reason, '')
  assert.deepEqual(result.margins.map(Math.round), [16, 22, 16])
  assert.equal(result.cycle.reason, 'relative')
  assert.equal(result.cycle.diagnostics[0].code, 'cycle')
  assert.equal(result.list, true)
  assert.equal(result.blocked.reason, 'overlap')
  assert.deepEqual(result.blocked.diagnostics[0], { code: 'overlap', key: 'map', to: 'zone0' })
  assert.equal(result.invalid.reason, 'zone')
  assert.equal(result.range.diagnostics[0].code, 'invalid-range')
  assert.equal(result.clean, true)
  const integration = await page.evaluate(() => {
    const board = document.querySelector('nav')
    const main = document.createElement('main')
    main.append(board)
    document.body.append(main)
    board.style.width = '600px'
    const chart = Playroom.direction(board, {
      fit: true,
      fluid: true,
      phone: {
        kind: 'free',
        links: [
          [25, 25],
          [50, 50],
          [80, 75],
        ],
      },
      wide: { kind: 'free', links: { map: [25, 50, -8], star: [50, 50], sun: [75, 50, 8] } },
    })
    const stats = {
      active: chart.screen.state.enabled,
      fraction: chart.report.fluid,
      reason: chart.report.reason,
      tilt: board.children[0].style.getPropertyValue('--pr-place-tilt'),
    }
    chart.destroy()
    return { ...stats, released: !document.body.hasAttribute('data-pr-fit') }
  })
  assert.deepEqual(integration, {
    active: true,
    fraction: 0.5,
    reason: '',
    tilt: '-4deg',
    released: true,
  })
  console.log(
    engine.name(),
    'verified 201 fluid widths, label spacing, silent probes, links, polygons, variants and fallback focus'
  )
} finally {
  await browser.close()
}
