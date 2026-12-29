// Optional integration test. Point this at a trusted local Studio checkout.
// Only the installed public engine, Studio's own scene adapter and local fixtures run here.
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'
const root = process.argv[2]
assert.ok(root, 'Usage: node test/studio-gallery.mjs /path/to/playroom-studio')
const gallery = join(root, 'gallery')
const files = (await readdir(gallery)).filter((name) => name.endsWith('.playroom'))
const starters = new Set()
let pages = 0
let activations = 0
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ offline: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setContent('<main></main>')
  await page.addStyleTag({ path: 'dist/connected.css' })
  for (const path of [
    'dist/connected.js',
    'wireframes/starters.js',
    join(root, 'src/parts.js'),
    join(root, 'src/sketch.js'),
    join(root, 'src/site.js'),
  ])
    await page.addScriptTag({ path })
  for (const file of files) {
    const p = JSON.parse(await readFile(join(gallery, file), 'utf8'))
    starters.add(p.starter)
    pages += p.pages.length
    const result = await page.evaluate((p) => {
      const { connected, inspectRange, moveLayer, findFreeSpace } = Playroom

      const root = document.querySelector('main')
      let clicks = 0
      const frames = []
      const pictures = (pg, f) =>
        pg.art
          .filter((a) => a.page)
          .map((a, i) => {
            const size = (Math.min(58, a.size) * f.width) / 100
            return {
              type: 'art',
              key: 'artwork' + i,
              label:
                a.alt?.trim() ||
                pageName(
                  p,
                  p.pages.find((q) => q.id === a.page)
                ),
              interactive: true,
              image: a.src,
              width: size,
              height: size,
              x: (a.x * f.width) / 100,
              y: Math.max(size / 2, Math.min(f.height - size / 2, (a.y * f.height) / 100)),
              radius: 0,
              destination: a.page,
              badge: '↗',
              description: p.pages.find((q) => q.id === a.page).title,
            }
          })
      function exercise(f, project = PlayroomStarters[p.starter]) {
        root.style.width = f.width + 'px'
        let last
        const api = connected(
          root,
          { ...project, wide: f, tall: undefined },
          { mode: 'presentation', activate: (key, l) => (last = [key, l.destination]) }
        )
        for (const l of api.report.controls) {
          if (!l.destination) continue
          const btn = root.querySelector('[data-key="' + l.key + '"]')
          last = null
          btn.click()
          if (
            last?.[0] !== l.key ||
            last[1] !== l.destination ||
            btn.getAttribute('aria-label') !== l.label ||
            !p.pages.some((q) => q.id === l.destination)
          )
            throw Error('Bad route ' + l.key)
          clicks++
        }
        api.destroy()
      }
      // Studio 0.2 can put a different live drawing on any page.
      for (const pg of p.pages) {
        if (!pageDrawing(p, pg)) {
          const f = { width: 1000, height: 580 }
          exercise({ ...f, layers: pictures(pg, f) })
          continue
        }
        const view = drawingContext(p, pg)
        const project = scene(view, drawingFor(view, PlayroomStarters))
        for (const variant of ['wide', 'tall']) {
          const f = project[variant]
          for (const l of f.layers.filter((l) => l.type === 'control')) {
            l.destination = view.buttons[l.key].page || ''
            if (l.destination) l.badge = '↗'
          }
          const art = pictures(pg, f)
          // Test the same pictures first as independent overlays, then as native targets.
          const external = inspectRange(f, { obstacles: art })
          const blocked = external.issues.filter((i) => i.code === 'obstructed')
          f.layers.push(...art)
          const range = () => inspectRange(f, { selected: project.selected })
          let sweep = range()
          const conflicts = (r) => r.issues.filter((i) => ['overlap', 'outside'].includes(i.code))
          const before = conflicts(sweep)
          const moves = []
          for (const l of art) {
            if (!conflicts(sweep).some((i) => i.keys.includes(l.key))) continue
            const delta = findFreeSpace(sweep.samples, l.key, { rings: 60 })
            if (!delta) throw Error('No placement for ' + l.key)
            const source = sweep.samples[0].controls.find((c) => c.key === l.key)
            Object.assign(l, moveLayer(l, source, delta.dx, delta.dy))
            moves.push(delta)
            sweep = range()
          }
          exercise(f, project)
          frames.push({
            variant,
            blocked: blocked.map((i) => [i.keys, i.values.length]),
            before: before.map((i) => i.keys),
            moves,
            // Freehand trips can cross each other by design. Moving just the
            // added art must leave no new conflicts in the original drawing.
            remaining: conflicts(sweep)
              .filter(
                (i) => view.starter !== 'sketch' || i.keys.some((k) => art.some((a) => a.key === k))
              )
              .map((i) => i.keys),
          })
        }
      }
      return { clicks, frames }
    }, p)
    activations += result.clicks
    console.log(file, p.pages.length, 'pages', result.clicks, 'activations')
    for (const frame of result.frames) {
      assert.deepEqual(frame.remaining, [])
      for (const [keys] of frame.blocked)
        assert.ok(frame.before.some((pair) => keys.every((k) => pair.includes(k))))
    }
    assert.ok(result.clicks >= p.pages.flatMap((q) => q.art).filter((a) => a.page).length)
  }
  for (const name of ['orbit', 'lift', 'tree', 'gears', 'garden', 'hive', 'sketch'])
    assert.ok(starters.has(name), 'Missing Studio gallery coverage for ' + name)
  assert.deepEqual(errors, [])
  console.log(files.length, 'projects,', pages, 'pages,', activations, 'activations')
} finally {
  await browser.close()
}
