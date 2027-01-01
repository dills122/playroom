// Exercise the exported pages using the local dist files, including before publication.
import { chromium, webkit, firefox } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const engine = process.argv.includes('--webkit')
  ? webkit
  : process.argv.includes('--firefox')
    ? firefox
    : chromium
const browser = await engine.launch()
const files = pathToFileURL('dist/').href
const errors = []
try {
  const p = await browser.newPage({ viewport: { width: 1260, height: 930 }, offline: true })
  p.on('pageerror', (e) => errors.push(e.message))
  // A 0.7 trial scale would shrink this 48px target below the smart-fit threshold.
  await p.setContent(`<!doctype html>
    <body style="height:210px">
      <main style="width:600px;height:300px">
        <button style="width:80px;height:48px">Play</button>
      </main>
    </body>`)
  await p.addStyleTag({ path: 'dist/direction.css' })
  await p.addScriptTag({ path: 'dist/direction.js' })
  const targets = await p.evaluate(() => {
    const fit = Playroom.fitScreen(document.body, { smart: true, flexible: false })
    const flow = fit.state
    document.body.style.height = '0px'
    fit.refresh()
    const collapsed = fit.state
    document.body.style.height = '210px'
    fit.set(true, true)
    const forced = fit.state
    document.querySelector('button').remove()
    fit.refresh()
    const empty = fit.state
    fit.destroy()
    return { flow, collapsed, forced, empty }
  })
  assert.equal(targets.flow.reason, 'target')
  assert.equal(targets.flow.scale, 1)
  assert.equal(targets.flow.minTarget, 48)
  assert.equal(targets.collapsed.reason, 'scale')
  assert.equal(targets.collapsed.minTarget, 48)
  assert.equal(targets.forced.scale, 0.7)
  assert.equal(targets.forced.minTarget, 33)
  assert.equal(targets.empty.minTarget, null)

  await p.goto(pathToFileURL('docs/research/layout-lab/index.html').href)
  const starters = await p.evaluate(async () => {
    await document.fonts.ready
    const el = (id) => document.getElementById(id)
    el('starters').click()
    return [...el('starter').options].map((opt, i) => {
      el('starter').selectedIndex = i
      el('plant').click()
      el('export').click()
      const html = el('source').value
      el('publish').close()
      return { name: opt.textContent, html }
    })
  })
  assert.ok(starters.length >= 10)
  const totals = {}
  const ready = async (page) =>
    page.evaluate(async () => {
      await document.fonts.ready
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
    })
  for (const { name, html } of starters) {
    const page = await browser.newPage({
      viewport: { width: 844, height: 390 },
      offline: true,
      reducedMotion: 'reduce',
    })
    page.on('pageerror', (e) => errors.push(name + ' ' + e.message))
    page.on('requestfailed', (r) => errors.push(r.url()))
    await page.goto(pathToFileURL('example.html').href)
    await page.setContent(
      html.replaceAll(/https:\/\/cdn\.jsdelivr\.net\/npm\/playroom-theme@[^/]+\/dist\//g, files)
    )
    await ready(page)
    const measure = () =>
      page.evaluate(() => {
        const board = document.getElementById('artboard')
        const rect = board.getBoundingClientRect()
        const footer = document.querySelector('footer').getBoundingClientRect()
        const links = [...board.querySelectorAll('.pr-anchor')]
        return {
          fit: document.body.dataset.prFit,
          width: board.offsetWidth,
          scroll:
            document.documentElement.scrollHeight > innerHeight + 1 ||
            document.documentElement.scrollWidth > innerWidth + 1,
          cropped:
            rect.top < -1 ||
            rect.left < -1 ||
            rect.right > innerWidth + 1 ||
            rect.bottom > footer.top + 1 ||
            footer.bottom > innerHeight + 1,
          fallback: board.dataset.fallback,
          tiny: links.filter(
            (el) =>
              Math.min(el.offsetWidth, el.offsetHeight) *
                Number(board.style.getPropertyValue('--pr-screen-scale')) <
              43.98
          ).length,
          unreachable: links.filter((el) => {
            const r = el.getBoundingClientRect()
            return !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          }).length,
        }
      })
    const initial = await measure()
    totals[name] = initial
    if (initial.fit === 'on') {
      assert.equal(
        initial.scroll || initial.cropped || !!initial.tiny || !!initial.unreachable,
        false,
        name + ' ' + JSON.stringify(initial)
      )
    }
    const toggle = page.locator('[data-fit-toggle]')
    await toggle.press('Space')
    if (initial.fit === 'on') {
      assert.equal(
        await page
          .locator('#artboard')
          .evaluate((el) => el.style.getPropertyValue('--pr-fit-width')),
        ''
      )
      await toggle.press('Space')
    }
    await page.setViewportSize({ width: 1180, height: 900 })
    await ready(page)
    await page.setViewportSize({ width: 844, height: 390 })
    await ready(page)
    const final = await measure()
    if (initial.fit === 'on') assert.deepEqual(final, initial, name + ' changed after rotation')
    await page.close()
  }
  const count = Object.values(totals).filter((s) => s.fit === 'on' && !s.fallback).length
  console.log(engine.name(), count, '/', starters.length, 'illustrated starters fit 844 × 390')
  if (count < starters.length) console.log(totals)
  assert.equal(count, starters.length, 'Landscape fitting regression')
  // The settled layout can be correct while a previous landscape frame is still
  // wider than the screen. Sample the first frames instead of waiting for ready().
  for (const path of ['adventures/treetop', 'adventures/sonar', 'capsule/lagoon', 'docs/v0.12']) {
    await p.setViewportSize({ width: 740, height: 375 })
    await p.goto(pathToFileURL(path + '/index.html').href)
    await ready(p)
    await p.setViewportSize({ width: 320, height: 568 })
    const excess = await p.evaluate(async () => {
      const frames = []
      for (let i = 0; i < 4; i++) {
        await new Promise(requestAnimationFrame)
        frames.push(document.documentElement.scrollWidth - innerWidth)
      }
      return frames
    })
    assert.ok(excess.every(px => px <= 1), path + ' overflow during rotation: ' + excess)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
