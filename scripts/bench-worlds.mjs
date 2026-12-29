// node scripts/bench-worlds.mjs · local dist files and Playwright Chromium only.
// Samples cover synchronous API work and layout, not compositing or display latency.
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright'

const read = path => readFileSync(new URL('../' + path, import.meta.url))
const bundles = ['worlds.js', 'connected.js', 'connected.css'].map(file => ({
  file, bytes: read('dist/' + file),
}))
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 900 } })
  // A local response supplies a real origin for history and storage, plus a finer timer.
  const origin = 'https://bench.invalid/'
  await page.route(origin, route => route.fulfill({
    contentType: 'text/html',
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
    body: '<!doctype html><title>Playroom benchmark</title><main></main>',
  }))
  await page.goto(origin)
  for (const { file, bytes } of bundles) {
    const tag = { content: bytes.toString() }
    if (file.endsWith('.css')) await page.addStyleTag(tag)
    else await page.addScriptTag(tag)
  }
  await page.addScriptTag({ content: read('wireframes/starters.js').toString() })
  const { names, groups } = await page.evaluate(() => {
    const starters = Object.entries(window.PlayroomStarters)
    if (starters.length !== 6) throw Error('Expected the six Layout Lab starters')
    const root = document.querySelector('main')
    const groups = {}
    for (const variant of ['wide', 'tall']) {
      const samples = { move: [], inspect: [], go: [] }
      const rooms = starters.map(([key, project]) => {
        const section = root.appendChild(document.createElement('section'))
        section.id = key
        section.dataset.prRoom = ''
        section.setAttribute('aria-label', project.title)
        const scene = section.appendChild(document.createElement('div'))
        const frame = project[variant]
        scene.style.width = frame.width + 'px'
        const drawing = Playroom.connected(scene, project, { variant })
        return { key, section, scene, frame, drawing }
      })
      root.appendChild(document.createElement('nav')).dataset.prDirectory = ''
      const world = Playroom.worlds(root, { id: 'bench-' + variant })

      // Warm each scene, then record five complete circuits. Start after the
      // current room so every go() changes rooms, including across circuits.
      for (let pass = 0; pass <= 5; pass++) {
        for (const { key, section, scene, frame, drawing } of [...rooms.slice(1), rooms[0]]) {
          const start = performance.now()
          world.go(key)
          const height = section.offsetHeight
          if (pass) samples.go.push(performance.now() - start)
          if (!height || world.current !== key) throw Error('Navigation failed for ' + key)

          for (let step = 0; step < 10; step++) {
            const value = step * 10 + pass
            const start = performance.now()
            drawing.set(value)
            const width = scene.offsetWidth
            if (pass) samples.move.push(performance.now() - start)
            if (width !== frame.width || drawing.report.fallback) throw Error('Unexpected layout for ' + key)
          }
          const sweep = performance.now()
          const result = Playroom.inspectRange(frame)
          if (pass) samples.inspect.push(performance.now() - sweep)
          if (result.samples.length !== 101) throw Error('Incomplete sweep for ' + key)
        }
      }
      groups[variant] = samples
      world.destroy()
      for (const { drawing } of rooms) drawing.destroy()
      root.replaceChildren()
      history.replaceState(null, '', '/')
    }
    return { names: starters.map(([, project]) => project.title), groups }
  })

  console.log('Offline Chromium', browser.version(), '·', names.join(', '))
  console.log('Synchronous ms including layout, excluding paint. One warm-up and five measured passes.')
  console.log('move = set(value), inspect = 101 positions, go = room change with history + storage')
  for (const variant of ['wide', 'tall', 'all']) {
    for (const name of ['move', 'inspect', 'go']) {
      const times = variant === 'all' ? groups.wide[name].concat(groups.tall[name]) : groups[variant][name]
      times.sort((a, b) => a - b)
      const n = times.length
      const median = (times[Math.floor((n - 1) / 2)] + times[Math.floor(n / 2)]) / 2
      const p95 = times[Math.ceil(n * .95) - 1]
      console.log(variant, name, 'n=' + n, 'median', median.toFixed(3), 'p95', p95.toFixed(3))
    }
  }
  for (const { file, bytes } of bundles) {
    console.log(file, bytes.length, 'bytes raw,', gzipSync(bytes).length, 'gzip')
  }
} finally {
  await browser.close()
}
