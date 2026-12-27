// Run from the Playroom checkout with node docs/research/where-links-live/verify.mjs.
// No network, test files or changes to the engine are needed.
import { chromium, firefox, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'

const local = (file) => new URL(file, import.meta.url)
const atlas = readFileSync(local('../kids-web-atlas/index.html'), 'utf8')
const first = JSON.parse(atlas.split('id="records">')[1].split('</script>')[0])

for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    const p = await browser.newPage({
      offline: true,
      viewport: { width: 1100, height: 820 },
      reducedMotion: 'reduce',
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(local('index.html').href)
    const rows = await p.evaluate(() => studies)
    assert.equal(rows.length, 25)
    assert.equal(new Set(rows.map((s) => s.url)).size, rows.length)
    assert(!first.some((s) => rows.some((r) => r.url === s.source || r.img === s.image)))
    assert.equal(await p.locator('#cards article svg').count(), 25)
    await p.locator('[data-base=board]').click()
    assert.match(await p.innerText('#drift'), /^60 px/)
    await p.locator('[data-base=art]').click()
    assert.match(await p.innerText('#drift'), /^0 px/)
    await p.locator('[data-pick=kart]').press('Enter')
    await p.fill('#search', 'Ty Girlz')
    await p.locator('[data-pick=city]').press('Enter')
    assert.equal(await p.locator('dialog[open] article').count(), 2)
    await p.keyboard.press('Escape')

    // Start a new document so the guide's CSS cannot affect the engine test.
    await p.goto('about:blank')
    for (const name of ['playroom', 'composition', 'direction']) {
      await p.addStyleTag({ path: fileURLToPath(local('../../../dist/' + name + '.css')) })
    }
    await p.addScriptTag({ path: fileURLToPath(local('../../../dist/direction.js')) })
    const data = await p.evaluate(() => {
      const centers = [100, 200, 300]
      document.body.innerHTML = `<div data-playroom="shelf" style="position:relative;height:250px">
      <svg viewBox="0 0 400 250" style="position:absolute;inset:0;width:100%;height:100%">
        ${centers.map((x) => `<circle cx="${x}" cy="170" r="28"/>`).join('')}
      </svg>
      <div class="pr-composition" style="position:absolute;inset:0;margin:auto">
        ${centers.map((x) => `<button class="pr-anchor" data-key="k${x}" style="width:44px;height:44px">${x}</button>`).join('')}
      </div>
    </div>`
      const frame = document.body.firstElementChild,
        board = frame.querySelector('.pr-composition')
      const art = [...frame.querySelectorAll('circle')],
        buttons = [...frame.querySelectorAll('button')]
      const layout = { kind: 'free', links: centers.map((x) => ({ pin: [x / 4, 68] })) }
      const controller = Playroom.direction(board, { wide: layout, phone: layout })
      function center(el) {
        const r = el.getBoundingClientRect()
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
      }
      const data = []
      for (const mode of ['board', 'nested', 'mapped']) {
        let maximum = 0,
          overTwo = 0,
          at640,
          at320
        for (let w = 320; w <= 720; w++) {
          const scale = Math.min(1, w / 400)
          frame.style.width = w + 'px'
          board.style.width = (mode === 'nested' ? 400 * scale : w) + 'px'
          board.style.height = (mode === 'nested' ? 250 * scale : 250) + 'px'
          layout.links = centers.map((x) => ({
            pin:
              mode === 'mapped'
                ? [50 + (100 * (x - 200) * scale) / w, 50 + (100 * (170 - 125) * scale) / 250]
                : [x / 4, 68],
          }))
          const report = controller.refresh()
          if (report.reason || report.docked.length) throw Error(mode + ' ' + w + ' failed placement')
          const error = Math.max(
            ...buttons.map((button, i) => {
              const a = center(art[i]),
                b = center(button)
              if (
                button.offsetWidth < 44 ||
                button.offsetHeight < 44 ||
                !button.contains(document.elementFromPoint(b.x, b.y))
              )
                throw Error('Missed button at ' + mode + ' ' + w)
              return Math.hypot(a.x - b.x, a.y - b.y)
            })
          )
          if (w === 320) at320 = error
          if (w === 640) at640 = error
          if (error > 2) overTwo++
          maximum = Math.max(maximum, error)
        }
        data.push({ mode, maximum, overTwo, at320, at640 })
      }
      controller.destroy()
      return data
    })
    console.log(engine.name(), JSON.stringify(data))
    assert.equal(data[0].at640, 60)
    for (const row of data.slice(1)) assert.equal(row.overTwo, 0)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
