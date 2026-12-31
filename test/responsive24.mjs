// Use PLAYROOM_THEME=/path/to/unpacked/package to compare the same pages across releases.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'
import { checkDirection } from './direction24.mjs'

const sites = [
  'adventures/canopy/',
  'adventures/clockwork/',
  'adventures/deepsea/',
  'adventures/moonbeam/',
  'adventures/papermoon/',
  'adventures/saturday/',
  'adventures/sonar/',
  'adventures/starhopper/',
  'adventures/switchboard/',
  'adventures/treetop/',
  'adventures/workshop/',
  'capsule/blink/',
  'capsule/dig/',
  'capsule/drakes/',
  'capsule/lagoon/',
  'capsule/orbit/',
  'capsule/rail/',
  'capsule/scoops/',
  'capsule/show/',
  'capsule/skate/',
  'capsule/stars/',
  'capsule/stick/',
  'capsule/wind/',
  'docs/v0.12/',
]
const viewports = [
  [844, 390],
  [390, 844],
  [740, 320],
  [320, 740],
  [844, 390],
  [390, 844],
]
const pkg = process.env.PLAYROOM_THEME
const { base, server } = await exampleServer(pkg && pathToFileURL(resolve(pkg) + '/'))
const errors = []

async function rotations(browser, site) {
  const [width, height] = viewports[0]
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
  const fail = (error) => errors.push(browser.browserType().name() + ' ' + site + ' ' + error)
  page.on('pageerror', (error) => fail(error.message))
  page.on('response', (r) => {
    if (!r.ok()) fail(r.status() + ' ' + r.url())
  })
  try {
    assert.doesNotMatch(
      readFileSync(new URL('../' + site + 'index.html', import.meta.url), 'utf8'),
      /addEventListener\(['"]resize['"],\s*\w+\.refresh/
    )
    await page.goto(base + site)
    await page.evaluate(async () => {
      await document.fonts.ready
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
      // Capture from inside the resize event. Waiting for setViewportSize to
      // resolve before starting a trace can miss the very first painted frame.
      window.trace = []
      window.addEventListener('resize', () => {
        const width = innerWidth
        const frames = []
        function sample() {
          const boards = [...document.querySelectorAll('[data-directed]')]
          frames.push({
            excess: Math.max(0, document.documentElement.scrollWidth - innerWidth),
            layout: boards.map(
              (el) =>
                el.dataset.fallback ||
                [...el.querySelectorAll(':scope > .pr-anchor')].map((control) =>
                  ['x', 'y'].map((axis) =>
                    Math.round(
                      parseFloat(control.style.getPropertyValue('--pr-place-' + axis)) || 0
                    )
                  )
                )
            ),
          })
          if (frames.length < 4) requestAnimationFrame(sample)
          else window.trace.push({ width, frames })
        }
        requestAnimationFrame(sample)
      })
    })
    for (const [width, height] of viewports.slice(1)) {
      await page.setViewportSize({ width, height })
      await page.waitForFunction((w) => window.trace.at(-1)?.width === w, width, { timeout: 5000 })
      const frames = await page.evaluate(() => window.trace.pop().frames)
      const excess = Math.max(...frames.map((f) => f.excess))
      if (excess > 1) fail(width + 'px overflow by ' + excess + 'px')
      if (frames.some((f) => f.layout.length !== (site === 'adventures/sonar/' ? 2 : 1)))
        fail('missing board')
      const final = JSON.stringify(frames.at(-1).layout)
      if (frames.some((f) => JSON.stringify(f.layout) !== final))
        fail(
          width +
            'px changed after first frame ' +
            JSON.stringify(frames[0].layout) +
            ' to ' +
            final
        )
    }
  } catch (error) {
    fail(error.message)
  } finally {
    await page.close()
  }
}

try {
  const engines = [chromium, webkit, firefox]
  const selected = engines.filter((e) => process.argv.includes('--' + e.name()))
  for (const engine of selected.length ? selected : engines) {
    const browser = await engine.launch()
    try {
      if (!process.argv.includes('--sites')) {
        await checkDirection(browser, base)
        console.log(engine.name(), 'direction diagnostics, nested boards and smart fit passed')
      }
      if (process.argv.includes('--fixtures')) continue
      const pending = [...sites]
      await Promise.all(
        Array.from({ length: 3 }, async () => {
          while (pending.length) await rotations(browser, pending.shift())
        })
      )
      console.log(
        engine.name(),
        sites.length,
        'sites,',
        sites.length * (viewports.length - 1),
        'rotations'
      )
    } finally {
      await browser.close()
    }
  }
} finally {
  server.close()
}
if (errors.length) {
  console.error(errors.join('\n'))
  console.error(new Set(errors.map((s) => s.split(' ')[1])).size, 'affected sites')
  process.exitCode = 1
}
