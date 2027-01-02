// Compare real paints from the two documents on either side of an Enter trip.
// PLAYROOM_CONSUMER supplies an installed theme. For an old site and dist snapshot
// without fonts, set PLAYROOM_TREEHOUSE_ROOT to its directory and omit the consumer.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const directory = (...parts) => pathToFileURL(resolve(...parts) + '/')
const site = process.env.PLAYROOM_TREEHOUSE_ROOT && directory(process.env.PLAYROOM_TREEHOUSE_ROOT)
const theme = process.env.PLAYROOM_CONSUMER
  ? directory(process.env.PLAYROOM_CONSUMER, 'node_modules/playroom-theme') : site
const engines = { chromium, firefox, webkit }
const requested = process.argv.slice(2)
const { server, base } = await exampleServer(theme, site)

// Decode the browser's PNG pixels on an unattached canvas. Compare each engine
// against its own preceding frame, so platform font rasterization can differ.
async function compare({ png, regions, shift }) {
  const pixels = await Promise.all(png.map(async data => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + data
    await image.decode()
    const ctx = document.createElement('canvas').getContext('2d')
    ctx.canvas.width = image.width
    ctx.canvas.height = image.height
    ctx.drawImage(image, 0, 0)
    return ctx.getImageData(0, 0, image.width, image.height).data
  }))
  const [out, held, start, reveal, shadow] = pixels
  // Exclude the accessible Cancel control at the foot of the screen. No
  // miniature, lit door, room artwork or uncovered edges should remain.
  let lit = 0
  for (let i = 0; i < (innerHeight - 110) * innerWidth * 4; i += 4)
    if (shadow[i] > 28 || shadow[i+1] > 28 || shadow[i+2] > 28) lit++
  // The center twelve rows are exposed by the first movement. Look for
  // artwork there too: intact shutters can otherwise hide a white room.
  const center = innerWidth * innerHeight / 2
  let whiteGap = 0
  for (let row = -6; row < 6; row++) {
    for (let col = 0; col < innerWidth; col++) {
      const i = 4 * (center + row * innerWidth + col)
      if (reveal[i] > 225 && reveal[i + 1] > 225 && reveal[i + 2] > 225) whiteGap++
    }
  }
  const results = {}
  for (const [name, [x, y, width, height, panel]] of Object.entries(regions)) {
    const dy = shift[panel] ?? 0
    let closed = 0, first = 0, opening = 0, gold = 0, white = 0
    for (let row = y; row < y + height; row++) {
      for (let col = x; col < x + width; col++) {
        const i = 4 * (row * innerWidth + col)
        const moved = i + 4 * dy * innerWidth
        for (let k = 0; k < 3; k++) {
          closed += Math.abs(out[i + k] - held[i + k])
          first += Math.abs(held[i + k] - start[i + k])
          opening += Math.abs(held[i + k] - reveal[moved + k])
        }
        if (held[i] > 200 && held[i + 1] > 135 && held[i + 2] < 90) gold++
        if (held[i] > 225 && held[i + 1] > 225 && held[i + 2] > 225) white++
      }
    }
    const mean = sum => +(sum / (width * height * 3)).toFixed(2)
    results[name] = { closed: mean(closed), first: mean(first), opening: mean(opening), gold, white }
  }
  return { regions: results, whiteFraction: whiteGap / (12 * innerWidth), lit }
}

// The JS clock and the native animation clock run independently. Pause in
// the same microtask checkpoint as the reveal class change, before a frame
// can reach the compositor. Waiting for the next rAF can expose a moving
// stripe in what is meant to be a comparison of two stationary images.
function pauseReveal() {
  const observer = new MutationObserver(() => {
    const pair = [...document.querySelectorAll('.transit > div')].map(el => el.getAnimations()[0])
    if (pair.length !== 2 || !pair.every(Boolean)) return
    observer.disconnect()
    for (const animation of pair) animation.pause()
    window.heldShutters = pair
  })
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
}

async function journey(browser, engine, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'no-preference' })
  page.setDefaultTimeout(7000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const release = Promise.withResolvers()
  const output = process.env.PLAYROOM_QA_OUT
  const folder = output && resolve(output, 'treehouse-frames', engine + '-' + width)
  const capture = async name => {
    const path = folder ? resolve(folder, name + '.png') : undefined
    return (await page.screenshot({ path, animations: 'allow' })).toString('base64')
  }
  const layout = () => page.evaluate(() => {
    const [a, b] = [...document.querySelectorAll('.transit > div')].map(n => n.getBoundingClientRect())
    const controls = document.querySelector('[data-pr-travel-controls]').getBoundingClientRect()
    return {
      top: a.top, bottom: b.bottom, seam: b.top - a.bottom,
      x: controls.x, y: controls.y, width: controls.width, height: controls.height,
      cancel: document.activeElement.matches('dialog[data-pr-travel][open] button')
    }
  })
  try {
    if (folder) await mkdir(folder, { recursive: true })
    if (site && !process.env.PLAYROOM_CONSUMER) {
      await page.route('**/fonts/*.woff2', route =>
        route.fulfill({ path: resolve('fonts', basename(route.request().url())) }))
    }
    await page.route('**/station.js', async route => {
      await release.promise
      await route.continue()
    })
    await page.clock.install({ time: new Date('2030-01-01T00:00:00Z') })
    await page.goto(base + 'after-school/sector-v/')
    await page.waitForSelector('html.online')
    await page.click('.rooms [data-room=command]')
    const pin = page.locator('.enter-pin')
    await pin.scrollIntoViewIfNeeded()

    // Seek the real effects to the middle of the dark beat. Geometry cannot
    // tell whether a closed pair of doors is transparent or actually painted.
    await pin.evaluate(async link => {
      link.click()
      const [camera, shade, gate] = ['.camera','.passage','.transit'].map(selector =>
        document.querySelector(selector).getAnimations()[0])
      const effects = [camera, shade, gate]
      for (const a of effects) a.pause()
      await Promise.all(effects.map(a => a.ready))
      const end = shade.effect.getComputedTiming().endTime
      const start = gate.effect.getTiming().delay
      for (const a of effects) a.currentTime = (start + end) / 2
    })
    const shadow = await capture('inside-hatch')
    await page.keyboard.press('Escape')
    await page.waitForSelector('dialog[open]', { state:'hidden' })

    // Pause JS callbacks, not the browser's native Web Animations. This holds
    // the last closed paint during the impact beat, before location.assign.
    await page.clock.pauseAt(new Date('2030-01-01T00:01:00Z'))
    const enter = async () => {
      const box = await pin.boundingBox()
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
      await page.waitForFunction(() => document.documentElement.matches('.diving.sealed'), null, { polling: 30 })
    }
    // Compare a fresh pointer handoff and a retry after keyboard cancellation.
    if (width > 600) {
      await enter()
      await page.keyboard.press('Escape')
      await page.clock.runFor(32)
      assert.ok(await pin.evaluate(el => document.activeElement === el), 'Cancel restores the map link')
      assert.equal(await page.locator('dialog[open], html.sealed, html.diving').count(), 0)
    }
    await enter()
    const before = await layout()
    const outgoing = await capture('departure')

    // A failed font request must not resize the cover over the destination.
    if (width < 600) await page.route('**/fonts/*.woff2', route => route.abort())
    const pending = page.waitForRequest('**/station.js')
    await page.clock.runFor(48)
    assert.equal(await page.locator('html.sealed').count(), 1, 'Second metal catch plays before navigation')
    await page.clock.runFor(48)
    await pending
    await page.waitForURL('**/command.html', { waitUntil: 'commit' })
    await page.waitForFunction(() => document.querySelector('dialog[data-pr-travel=arriving][open]'), null, { polling: 30 })
    const loading = await layout()
    release.resolve()
    await page.waitForLoadState('domcontentloaded')
    await page.evaluate(() => document.fonts.ready)
    const after = await layout()
    const incoming = await capture('arrival')
    for (const frame of [before, loading, after]) {
      assert.ok(frame.cancel && frame.top <= 0 && frame.bottom >= height && frame.seam <= 0,
        'Closed gate and focused Cancel through the navigation ' + JSON.stringify(frame))
    }

    await page.evaluate(pauseReveal)
    await page.clock.runFor(112)
    await page.waitForFunction(() => window.heldShutters, null, { polling: 30 })
    await page.evaluate(async () => {
      const pair = window.heldShutters
      await Promise.all(pair.map(animation => animation.ready))
      for (const animation of pair) animation.currentTime = 0
    })
    const start = await layout()
    for (const key of ['top', 'bottom', 'seam'])
      assert.ok(Math.abs(start[key] - after[key]) < .01, key + ' moved at reveal time zero')
    const first = await capture('reveal-start')
    await page.evaluate(() => {
      for (const animation of window.heldShutters)
        animation.currentTime = animation.effect.getTiming().duration * .2
    })
    const opening = await layout()
    assert.ok(opening.cancel && opening.seam > 20 && opening.seam < height * .15, 'A small opening first')
    const near = await capture('reveal-20')
    const { regions: result, whiteFraction, lit } = await page.evaluate(compare, {
      png: [outgoing, incoming, first, near, shadow],
      shift: [Math.round(opening.top), Math.round(opening.bottom - height)],
      regions: {
        screen: [0, 0, width, height],
        upper: [0, height / 2 - 48, width, 43, 0],
        lower: [0, height / 2, width, 44, 1],
        logo: [Math.floor(width / 4), height / 2 - 150, width / 2, 102, 0],
        controls: [width / 2 - 170, height - 100, 340, 100],
      }
    })
    console.log(engine, width, 'mean RGB differences', JSON.stringify(result))
    assert.equal(lit, 0, 'The tree must vanish before the doors appear')
    assert.ok(whiteFraction < .3, 'The opening reveals the room without a white flash')
    for (const frame of [loading, after, start, opening]) {
      for (const k of ['x', 'y', 'width', 'height'])
        assert.ok(Math.abs(frame[k] - before[k]) <= 1, 'Travel control ' + k + ' jumped at handoff')
    }
    // RGB channels run from 0 to 255. Stationary regions tolerate small
    // antialiasing differences. In motion allow subpixel stripe positioning.
    for (const [name, metrics] of Object.entries(result)) {
      assert.ok(metrics.closed < 4, name + ' changed while the shutters were closed')
      assert.ok(metrics.first < 4, name + ' flashed at the start of the reveal')
      if (name !== 'screen') assert.ok(metrics.opening < 16, name + ' jumped as the shutters reopened')
    }
    assert.ok(result.upper.gold > width * 4 && result.lower.gold > width * 4, 'Both hazard stripes are painted')
    assert.ok(result.logo.white > 300 && result.controls.gold > 500, 'Sector V logo and Cancel button are painted')
    assert.ok(result.screen.white < width * height * .08, 'No white frame')
    await page.keyboard.press('Escape')
    await page.clock.resume()
    await page.waitForSelector('#name')
    assert.equal(await page.locator('dialog[open], html.arriving, html.revealing').count(), 0)
    assert.deepEqual(errors, [])
  } finally {
    release.resolve()
    await page.close()
  }
}

try {
  for (const name of requested.length ? requested : Object.keys(engines)) {
    assert.ok(Object.hasOwn(engines, name), 'Unknown engine ' + name)
    const browser = await engines[name].launch()
    try {
      await journey(browser, name, 390, 844)
      await journey(browser, name, 1024, 680)
    } finally { await browser.close() }
  }
} finally { server.close() }
