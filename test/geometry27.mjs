// Exercise connected target changes independently of both fixture models and
// controller reports. The served distribution can come from a packed install.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

async function check(browser, base) {
  const page = await browser.newPage({ viewport: { width: 1110, height: 930 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const ready = async fixture => {
    await page.goto(base + 'test/bombadil/' + fixture + '.html')
    await page.waitForFunction(() => document.body.dataset.settled === 'yes')
  }

  await ready('deep-layout')
  // Rebuilding an inner owner, either mount order and explicit teardown while
  // the leaf has focus must produce the right hit area at the very first sample.
  const positions = await page.evaluate(async () => {
    const leaf = document.querySelector('#stage [data-pr-scope] [data-pr-scope] button')
    const misses = []
    let saves = 0
    document.addEventListener('pr-link-change', () => saves++)
    for (const id of ['mount', 'mount', 'inner', 'mount', 'mount']) {
      document.getElementById(id).click()
      for (let frame = 0; frame < 3; frame++) {
        await new Promise(requestAnimationFrame)
        const r = leaf.parentElement.getBoundingClientRect()
        const x = r.left + r.width * 0.25, y = r.top + r.height * 0.35
        if (document.elementFromPoint(x, y) !== leaf || document.activeElement !== leaf)
          misses.push([id, frame, x, y])
      }
    }
    return { saves, misses }
  })
  assert.deepEqual(positions, { saves: 0, misses: [] })

  await ready('fit-refresh')
  const result = await page.evaluate(async () => {
    // Use a second fixed-size scene so no handler in the fixture can refresh it.
    const host = document.createElement('div')
    host.style.cssText = 'width: 480px; --pr-screen-height: 192px'
    const canvas = document.createElement('pr-connected')
    canvas.style.cssText = 'width:480px;display:block'
    host.append(canvas)
    document.body.prepend(host)
    const frames = async (n = 4) => {
      while (n--) await new Promise(requestAnimationFrame)
    }
    const make = size => ({
      format: 'playroom-connected', version: 1, title: 'Seats', parameter: 'Time', value: 30,
      selected: 'west',
      wide: { width: 600, height: 300, layers: [
        { key: 'west', label: 'West', type: 'control', width: 90, height: size,
          x: 150, y: 150, bind: { dx: [0, 20] } },
        { key: 'east', label: 'East', type: 'control', width: 90, height: 90, x: 450, y: 150 },
      ] },
    })
    canvas.options = { project: make(75) }
    await frames()
    const changes = []
    const fit = Playroom.fitScreen(host, {
      canvas, smart: true, maxScale: 1,
      change: state => changes.push([state.fits, state.minTarget]),
    })
    await frames()
    const button = canvas.querySelector('[data-key=west]')
    button.focus()
    let saves = 0, layouts = 0
    canvas.addEventListener('pr-change', () => saves++)
    canvas.addEventListener('pr:layout', () => layouts++)
    const initial = fit.state.minTarget
    canvas.controller.update(make(65))
    canvas.controller.update(make(60))
    await frames()
    const physical = () => Math.round(button.getBoundingClientRect().height)
    const fallback = [fit.state.fits, fit.state.reason, fit.state.minTarget, physical()]
    fit.set(true, true)
    const forced = [fit.state.fits, fit.state.minTarget, physical()]
    canvas.controller.update(make(75))
    await frames()
    const restored = [fit.state.fits, fit.state.minTarget, physical()]
    const focused = document.activeElement === button
    // A 55px design target at .8 internal scale is exactly 44px.
    host.style.setProperty('--pr-screen-height', '240px')
    canvas.controller.update(make(55))
    await frames()
    const floor = [fit.state.fits, fit.state.minTarget, physical()]
    const count = changes.length
    layouts = 0
    const before = button.getBoundingClientRect().left
    canvas.controller.select('east')
    canvas.controller.set(80)
    await frames()
    const quiet = [layouts, changes.length - count, saves, button.getBoundingClientRect().left > before]
    canvas.controller.update(make(80))
    fit.destroy()
    await frames()
    const disposed = [host.hasAttribute('data-pr-fit'), changes.length - count]
    return { initial, fallback, forced, restored, floor, focused, changes, quiet, disposed }
  })
  assert.deepEqual(result, {
    initial: 48, fallback: [false, 'target', 48, 48], forced: [true, 38, 38],
    restored: [true, 48, 48], floor: [true, 44, 44], focused: true,
    changes: [[true, 48], [false, 48], [true, 38], [true, 48], [true, 44]],
    quiet: [0, 0, 0, true], disposed: [false, 0],
  })
  // Switching frame can replace the buttons, even if the aspect ratio is
  // unchanged. The first committed measurement must use the new controls.
  const replaced = await page.evaluate(async () => {
    const host = document.createElement('div')
    host.style.cssText = 'width:480px; --pr-screen-height:240px'
    const scene = document.createElement('pr-connected')
    scene.style.cssText = 'display:block;width:100%'
    const frame = (key, width, size) => ({
      width, height: width / 2, layers: [
        { key, label: key, type: 'control', width: size, height: size, x: width / 2, y: width / 4 },
      ],
    })
    scene.options = { breakpoint: 510, project: {
      format: 'playroom-connected', version: 1, title: 'Map', parameter: 'Time', value: 0,
      wide: frame('new', 600, 48), tall: frame('old', 480, 60),
    } }
    host.append(scene)
    document.body.prepend(host)
    await new Promise(requestAnimationFrame)
    const fit = Playroom.fitScreen(host, { canvas: scene, smart: true, maxScale: 1 })
    host.style.width = '600px'
    fit.refresh()
    const target = scene.querySelector('button')
    const out = [target.dataset.key, fit.state.fits, fit.state.minTarget,
      Math.round(target.getBoundingClientRect().width)]
    fit.destroy()
    return out
  })
  assert.deepEqual(replaced, ['new', false, 48, 48])
  assert.deepEqual(errors, [])
}

const theme = process.env.PLAYROOM_THEME
const { base, server } = await exampleServer(theme && pathToFileURL(resolve(theme) + '/'))
try {
  const engines = process.argv.includes('--chromium') ? [chromium]
    : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]
  for (const engine of engines) {
    const browser = await engine.launch()
    try {
      await check(browser, base)
      console.log(engine.name(), 'nested mount, frame replacement, transformed targets, refit and disposal passed')
    } finally { await browser.close() }
  }
} finally { server.close() }
