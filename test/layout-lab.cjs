// Local research harness. Run node test/layout-lab.cjs --measure to repeat the 0.7 sweeps.
// The sample is deterministic, unweighted, and specific to this browser and these labels.
const assert = require('node:assert/strict')
const { chromium, firefox, webkit } = require('playwright')
const { pathToFileURL } = require('node:url')
const { readFileSync } = require('node:fs')
const dir = 'docs/research/layout-lab/'
const original = pathToFileURL('designer/index.html').href
const site = pathToFileURL(dir + 'index.html').href
async function measurePhones(page) {
  await page.setViewportSize({ width: 1180, height: 900 })
  await page.goto(site)
  return page.evaluate(async () => {
    await document.fonts.ready
    const $ = (id) => document.getElementById(id)
    const go = (id) => $(id).click()
    const tick = () => new Promise((resolve) => requestAnimationFrame(resolve))
    const widths = Array.from({ length: 20 }, (_, i) => 320 + i * 8)
    const records = []
    for (const scene of ['planet', 'machine', 'moon', 'harbor']) {
      $('scene').value = scene
      $('scene').dispatchEvent(new Event('change'))
      await Promise.all([...document.images].map((el) => el.decode()))
      await tick()
      await tick()
      function sample() {
        go('preview')
        const list = []
        for (const w of widths) {
          $('viewWidth').value = w
          $('viewWidth').dispatchEvent(new Event('input'))
          const board = $('board')
          if (board.classList.contains('flow')) list.push(w)
          const links = [...$('links').children]
          if (links.some((el) => el.scrollWidth > el.clientWidth + 2)) throw Error('Label overflows')
          const rects = links.map((el) => el.getBoundingClientRect())
          for (const [i, a] of rects.entries())
            for (const b of rects.slice(i + 1)) {
              if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
                throw Error('Link collision in visitor preview')
            }
        }
        go('edit')
        return list
      }
      const noVariant = sample()
      document.querySelector('[data-tab="fit"]').click()
      go('variant')
      const standard = sample()
      $('chooser').firstElementChild.click()
      const name = $('name').value
      $('name').value = 'Explore the entire collection'
      $('name').dispatchEvent(new Event('input'))
      const wrappedLong = sample()
      document.querySelector('[data-tab="fit"]').click()
      go('wrapEarly')
      const long = sample()
      // Check how much of this depends on the first label alone.
      $('name').value = 'Explore more'
      $('name').dispatchEvent(new Event('input'))
      const shorter = sample()
      go('wrapEarly')
      const wrappedShorter = sample()
      records.push({ scene, name, noVariant, standard, long, wrappedLong, shorter, wrappedShorter })
    }
    return {
      widths,
      notes:
        'Each array lists widths showing the fallback list under local adjustment. Below 480px with no phone variant a list is intentional. standard uses the default phone variant. long replaces only the first label with Explore the entire collection. shorter uses Explore more. long and shorter use original width and padding. wrapped versions enable early wrapping with narrower padding at unchanged type size.',
      records,
    }
  })
}
async function measure(page) {
  await page.goto(original)
  await page.addScriptTag({ path: dir + 'geometry.js' })
  const records = []
  for (const width of [960, 961, 1024, 1180, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    records.push(
      await page.evaluate(async () => {
        await document.fonts.ready
        const $ = (id) => document.getElementById(id)
        $('reset').click()
        const root = $('layout'),
          nodes = [...root.children],
          G = LayoutGeometry
        const change = (el, value) => {
          el.value = value
          el.dispatchEvent(new Event('input'))
        }
        const set = (name, value) => change($(name), value)
        const canvas = root.clientWidth
        function read() {
          const reason = root.dataset.fallback
          // Force the unmodified candidate back for measurement if v0.7 removed it.
          root.setAttribute('data-arranged', '')
          const frame = root.getBoundingClientRect()
          const boxes = nodes.map((el, i) => {
            const r = el.getBoundingClientRect()
            return G.box(
              i,
              (r.left + r.right) / 2 - frame.x,
              (r.top + r.bottom) / 2 - frame.y,
              r.width,
              r.height,
              0,
              !i
            )
          })
          if (reason) root.removeAttribute('data-arranged')
          return { reason, frame, boxes }
        }
        const probe = {}
        if (innerWidth === 961) {
          for (let i = 34; i <= 45; i++) {
            set('radius-x', i)
            const { boxes, reason, frame } = read()
            probe[i] = { reason: reason || 'fits', h: frame.height, boxes }
          }
          set('radius-x', 38)
        }
        const rows = []
        for (const field of ['radius-x', 'radius-y', 'origin-x', 'hub-size', 'start']) {
          const el = $(field),
            base = +el.value
          let last = [],
            fail = [0, 0, 0, 0, 0],
            flips = [0, 0, 0, 0, 0],
            maxMove = 0,
            disagreement = 0
          const track = () => {
            let prev = null
            const motion = { pairs: 0, over12: 0, peak: 0, peakAt: null }
            return {
              motion,
              record(r, x) {
                if (r.conflicts.length) {
                  prev = null
                  return
                }
                const current = r.boxes.slice(1)
                if (prev) {
                  const distance = Math.max(
                    ...current.map((b, i) => Math.hypot(b.x - prev[i].x, b.y - prev[i].y))
                  )
                  motion.pairs++
                  if (distance > 12) motion.over12++
                  if (distance > motion.peak) {
                    motion.peak = distance
                    motion.peakAt = x
                  }
                }
                prev = current
              },
            }
          }
          const rect = track(),
            oval = track()
          for (let x = +el.min; x <= +el.max; x++) {
            change(el, x)
            const { boxes, reason, frame } = read(),
              w = frame.width,
              h = frame.height
            const raw = G.inspect(boxes, w, h, 8)
            if (Boolean(reason) !== Boolean(raw.length)) disagreement++
            const clamped = boxes.map((b) =>
              b.locked
                ? b
                : {
                    ...b,
                    x: G.clamp(b.x, b.w + 8.25, w - b.w - 8.25),
                    y: G.clamp(b.y, b.h + 8.25, h - b.h - 8.25),
                  }
            )
            const results = [16, 32].map((b) => G.settle(boxes, w, h, 8, b))
            results.push(G.settle([{ ...boxes[0], oval: true }, ...boxes.slice(1)], w, h, 8, 32))
            const flags = [
              !!reason,
              !!G.inspect(clamped, w, h, 8).length,
              ...results.map((r) => !!r.conflicts.length),
            ]
            flags.forEach((v, i) => {
              fail[i] += Number(v)
              if (last.length && last[i] !== v) flips[i]++
            })
            last = flags
            if (!flags[3]) maxMove = Math.max(maxMove, ...results[1].moves)
            rect.record(results[1], x)
            oval.record(results[2], x)
            for (const [i, r] of results.entries()) {
              if (r.moves.some((d) => d > [16, 32, 32][i] + 0.001) || r.moves[0] !== 0)
                throw Error('Travel limit')
              if (!r.conflicts.length && G.inspect(r.boxes, w, h, 8).length) throw Error('Unsafe fit')
            }
          }
          rows.push({
            field,
            base,
            min: +el.min,
            max: +el.max,
            steps: +el.max - el.min + 1,
            fail,
            flips,
            maxMove,
            disagreement,
            motion: rect.motion,
            oval: oval.motion,
          })
          change(el, base)
        }
        return { width: innerWidth, canvas, rows, probe }
      })
    )
  }
  const fields = records.flatMap((r) => r.rows)
  const sum = (key, i) => fields.reduce((a, f) => a + (i == null ? f[key] : f[key][i]), 0)
  const policies = ['0.7', 'edges only', '16px limit', '32px limit', 'oval 32px']
  const total = {
    steps: sum('steps'),
    fail: policies.map((_, i) => sum('fail', i)),
    flips: policies.map((_, i) => sum('flips', i)),
    disagreement: sum('disagreement'),
  }
  for (const key of ['motion', 'oval'])
    total[key] = {
      pairs: fields.reduce((a, f) => a + f[key].pairs, 0),
      over12: fields.reduce((a, f) => a + f[key].over12, 0),
      peak: Math.max(...fields.map((f) => f[key].peak)),
    }
  const widths = [516, 519, 520, 519, 521, 518, 523, 519, 525, 550, 525, 519, 520, 545]
  const { fitMode } = require('../' + dir + 'geometry.js')
  let small = false
  const switches = (list) => list.slice(1).filter((v, i) => v !== list[i]).length
  const jitter = {
    threshold: 520,
    widths,
    plain: switches(widths.map((w) => w < 520)),
    buffered: switches(widths.map((w) => (small = fitMode(w, 520, small)))),
  }
  const phones = await measurePhones(page)
  return {
    phones,
    jitter,
    version: '0.7.0',
    browser: page.context().browser().version(),
    policies,
    notes:
      'Each complete inclusive integer sweep starts from the original default. Flips exclude transitions between sweeps. Policies after 0.7 use the same measured rectangles except oval, which allows overlap in the picture corners. Edge-only has no movement limit. Motion (rectangle) and oval count consecutive pairs of successful 32px fits. Peak is the largest distance in pixels travelled by any link in one step. over12 counts pairs above 12px. Jitter is a synthetic trace independent of label collisions.',
    total,
    records,
  }
}
async function run() {
  const measuring = process.argv.includes('--measure')
  const engine = process.argv.includes('--webkit')
    ? webkit
    : process.argv.includes('--firefox')
    ? firefox
    : chromium
  const browser = await engine.launch()
  try {
    const page = await browser.newPage({ offline: true, viewport: { width: 1180, height: 850 } })
    page.setDefaultTimeout(5000)
    if (measuring) {
      const data = await measure(page)
      console.log(JSON.stringify(data, null, 2))
      return
    }
    await exercise(page)
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
async function exercise(page) {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(site)
  const $ = (selector) => page.locator(selector)
  const ready = () =>
    page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map((el) => el.decode()))
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    })
  const flow = () => $('#board').evaluate((el) => el.classList.contains('flow'))
  // WebKit may serialize transformed positions a few ten-thousandths apart.
  const coords = () =>
    page
      .locator('#links button')
      .evaluateAll((list) =>
        list.map((el) => [el.style.left, el.style.top].map((v) => +parseFloat(v).toFixed(2)))
      )
  const set = async (id, n) =>
    $('#' + id).evaluate((el, n) => {
      el.value = n
      el.dispatchEvent(new Event('input'))
      el.dispatchEvent(new Event('change'))
    }, n)
  const scene = async (id) => {
    await page.selectOption('#scene', id)
    await ready()
  }
  const resize = async (width) => {
    await page.setViewportSize({ width, height: 880 })
    await ready()
  }
  const fitted = async () =>
    assert.equal(await $('#result').innerText(), 'Everything fits', await $('#details').textContent())
  const tab = (name) => page.click('[data-tab="' + name + '"]')
  const within = async () =>
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.body.scrollWidth <= innerWidth
      )
    )
  const G = require('../' + dir + 'geometry.js')
  assert.equal(G.fitMode(480, 480, false), false)
  assert.equal(G.fitMode(479, 480, false), true)
  assert.equal(G.fitMode(503, 480, true), true)
  assert.equal(G.fitMode(504, 480, true), false)
  const center = G.box('art', 100, 100, 120, 120, 0, true),
    corner = G.box(0, 45, 45, 10, 10)
  assert.equal(G.inspect([center, corner], 200, 200, 5).length, 1)
  assert.equal(G.inspect([{ ...center, oval: true }, corner], 200, 200, 5).length, 0)
  const pinned = G.box(0, 40, 40, 70, 70, 0, true)
  assert.equal(G.settle([pinned], 200, 200).conflicts.length, 1)
  const first = $('#links button').first()
  await ready()
  await fitted()
  const initial = await coords()
  for (const width of [320, 375, 414, 768, 960, 961, 970, 971, 1024, 1180]) {
    await resize(width)
    await within()
    assert.equal(await $('#board').evaluate((b) => b.offsetWidth), 800)
    assert.deepEqual(await coords(), initial)
    if (width === 320) {
      await page.click('#zoom')
      assert.ok(await $('#easel').evaluate((el) => el.scrollWidth > el.clientWidth))
      await within()
      await page.click('#zoom')
      await page.click('#preview')
      assert.ok(await flow())
      await page.click('#edit')
    }
  }
  // Probe the exact 0.7 reference. The lab uses its own theme sizes.
  await page.click('[data-probe="38"]')
  assert.match(await $('#old').innerText(), /fit/)
  await page.click('[data-probe="39"]')
  assert.match(await $('#old').innerText(), /switch/)
  assert.match(await $('#modern').innerText(), /links move/)
  await page.click('[data-probe="44"]')
  assert.match(await $('#modern').innerText(), /rows/)
  // No edit step may switch to flow or replace the focused button.
  await page.evaluate(() => {
    const el = document.getElementById('start'),
      sign = document.querySelector('#links button'),
      board = document.querySelector('#board')
    sign.focus()
    const height = board.offsetHeight
    for (let n = -180; n <= 180; n++) {
      el.value = n
      el.dispatchEvent(new Event('input'))
      if (
        board.classList.contains('flow') ||
        board.offsetHeight !== height ||
        document.activeElement !== sign
      )
        throw Error('Lost edit mode at ' + n)
    }
    el.dispatchEvent(new Event('change'))
  })
  await page.click('#undo')
  assert.deepEqual(await coords(), initial)
  await set('rx', 44)
  const raw = await coords()
  assert.ok(await $('#tidy').isEnabled(), await $('#details').textContent())
  await page.click('#peek')
  const fixed = await coords()
  assert.notDeepEqual(fixed, raw)
  assert.deepEqual(fixed[1], raw[1])
  await page.click('#peek')
  assert.deepEqual(await coords(), raw)
  await page.click('#tidy')
  await fitted()
  assert.deepEqual(await coords(), fixed)
  await page.click('#undo')
  assert.deepEqual(await coords(), raw)
  await page.click('#redo')
  assert.deepEqual(await coords(), fixed)
  await page.click('#reset')
  await set('rx', 53)
  assert.equal(await flow(), false)
  assert.ok(await $('#tidy').isDisabled())
  await page.click('#reset')
  await page.click('#preview')
  await page.click('[data-width="320"]')
  assert.ok(await flow())
  await first.click()
  assert.match(await $('#destination').textContent(), /Gallery/)
  await page.click('[data-width="800"]')
  assert.equal(await flow(), false)
  await page.selectOption('#policy', 'strict')
  await page.click('[data-width="549"]')
  await page.selectOption('#policy', 'edges')
  await page.selectOption('#policy', 'local')
  await page.click('#edit')
  assert.deepEqual(await coords(), initial)
  await tab('fit')
  await page.click('#variant')
  await fitted()
  assert.equal(await $('#board').evaluate((el) => el.offsetWidth), 375)
  const phone = await coords()
  await first.press('ArrowRight')
  await page.check('#pin')
  await page.fill('#name', 'Learn')
  const pinnedPhone = await coords()
  assert.notDeepEqual(phone, pinnedPhone)
  await page.click('#wide')
  assert.deepEqual(await coords(), initial)
  assert.equal(await $('#pin').isChecked(), false)
  assert.equal(await first.innerText(), 'Learn')
  await page.click('#phone')
  assert.deepEqual(await coords(), pinnedPhone)
  await page.click('#preview')
  assert.equal(await flow(), false)
  assert.match(await $('#viewName').innerText(), /Phone/)
  await set('viewWidth', 493)
  assert.match(await $('#viewName').innerText(), /Phone/)
  await set('viewWidth', 504)
  assert.match(await $('#viewName').innerText(), /Wide/)
  await set('viewWidth', 800)
  assert.deepEqual(await coords(), initial)
  await page.click('#edit')
  assert.deepEqual(await coords(), pinnedPhone)
  await tab('fit')
  await page.click('#variant')
  assert.deepEqual(await coords(), initial)
  await page.click('#reset')
  await first.focus()
  await page.keyboard.press('ArrowRight')
  assert.equal((await coords())[0][0], initial[0][0] + 1)
  await page.check('#pin')
  const pin = await coords()
  await tab('shape')
  await set('start', 32)
  assert.deepEqual((await coords())[0], pin[0])
  assert.notDeepEqual((await coords())[1], pin[1])
  await page.click('[data-kind="free"]')
  const free = await coords()
  assert.deepEqual(free[0], pin[0])
  const b = await first.boundingBox()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width / 2 - 70, b.y + b.height / 2 - 30, { steps: 5 })
  await page.mouse.up()
  assert.notDeepEqual((await coords())[0], free[0])
  await page.click('#undo')
  assert.deepEqual(await coords(), free)
  for (const id of ['machine', 'moon', 'harbor']) {
    await scene(id)
    await fitted()
  }
  const beforeBend = await coords()
  await page.selectOption('#handle', { index: 1 })
  await set('hy', 58)
  assert.notDeepEqual(await coords(), beforeBend)
  await page.click('#undo')
  assert.deepEqual(await coords(), beforeBend)
  await $('#nodes button').nth(1).press('Shift+ArrowUp')
  assert.notDeepEqual(await coords(), beforeBend)
  await tab('fit')
  await page.click('#variant')
  await page.click('#wide')
  await tab('link')
  await page.click('#add')
  await page.fill('#name', 'New port')
  await page.fill('#url', 'https://example.com/port')
  await page.click('#earlier')
  await tab('picture')
  await page.selectOption('#boundary', 'oval')
  await $('#upload').setInputFiles('examples/art/tug.webp')
  await page.waitForFunction(() => document.querySelector('#art img')?.src.startsWith('data:'))
  await ready()
  const saved = await coords()
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#save')])
  const buffer = readFileSync(await download.path())
  const draft = JSON.parse(buffer)
  assert.equal(draft.wide.boundary, 'oval')
  assert.equal(draft.phone.links.length, draft.links.length)
  assert.equal(draft.links[4].name, 'New port')
  await scene('planet')
  const open = (buffer) =>
    $('#file').setInputFiles({ name: 'design.json', mimeType: 'application/json', buffer })
  await open(buffer)
  await page.waitForFunction(() => document.querySelector('#message').textContent === 'Draft opened.')
  await ready()
  assert.deepEqual(await coords(), saved)
  draft.links[4].url = 'javascript:bad'
  await open(Buffer.from(JSON.stringify(draft)))
  await $('#message[data-error]').waitFor()
  assert.deepEqual(await coords(), saved)
  await tab('link')
  await page.fill('#name', 'Long mixed label without spaces '.padEnd(50, 'L'))
  await page.fill('#url', 'https://example.org/' + 'x'.repeat(260))
  await resize(320)
  await page.click('#preview')
  await first.click()
  await within()
  await page.click('#edit')
  // A long label can wrap successfully. Force an impossible fit with a pin.
  await page.click('#phone')
  await page.check('#pin')
  await set('x', 0)
  await page.click('#preview')
  await page.click('[data-width="320"]')
  assert.ok(await flow())
  await within()
  await page.click('#edit')
  assert.deepEqual(errors, [])
  console.log('Layout lab passed in ' + page.context().browser().browserType().name())
}
