import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'

for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 800 } })
    const parts = ['pr-light-pad', 'pr-orb', 'pr-stamp']
      .map(
        (name) => '<button class="pr-button ' + name + '" style="--pr-light-size:20%">1</button>'
      )
      .join('')
    const menu = Array.from(
      { length: 8 },
      (_, i) =>
        '<a href="#page' + i + '" ' + (i === 7 ? 'aria-current="page"' : '') + '>Page ' + i + '</a>'
    ).join('')
    const links = ['a', 'b', 'c', 'd']
      .map(
        (k) => '<a class="pr-anchor pr-button" data-key="' + k + '" href="#' + k + '">' + k + '</a>'
      )
      .join('')
    await p.setContent(`<!doctype html><html style="color-scheme:dark"><body data-playroom="mine" style="margin:0">
      <input type="radio">
      <main class="pr-stack"><article class="pr-card pr-stack items-start"><h2>${'x'.repeat(80)}</h2></article></main>
      <pr-card class="pr-card">Field note</pr-card>
      <pr-nav><nav class="pr-nav" data-layout="scroll">${menu}</nav></pr-nav>
      <article class="pr-prose"><section><p>One</p><p>Two</p></section><blockquote><p>Three</p><p>Four</p></blockquote></article>
      <pr-heading><h2>Title</h2></pr-heading>
      <div class="pr-tabs"><button role="tab">Tab</button></div>
      <div data-playroom="midnight"><button class="pr-tile" aria-pressed="true">On</button><span class="pr-badge" data-rarity="gold">2</span></div>
      <div style="padding:24px"><nav id="board" class="pr-composition" style="--pr-reserve-ratio:1.66"><div class="pr-center"><svg viewBox="0 0 300 180" width="100%"></svg></div>${links}</nav><p id="below">Next</p></div>
      <form class="pr-filter-bar"><select class="pr-input"><option>Room</option></select></form>
    </body></html>`)
    for (const name of [
      'native',
      'elements',
      'studio',
      'collection',
      'activities',
      'composition',
      'direction',
    ])
      await p.addStyleTag({ path: 'dist/' + name + '.css' })
    const metrics = await p.evaluate(() => {
      const style = (s) => getComputedStyle(document.querySelector(s))
      const gaps = [...document.querySelectorAll('p+p')].map((el) =>
        parseFloat(getComputedStyle(el).marginBlockStart)
      )
      return {
        scheme: style('input').colorScheme,
        card: style('pr-card').display,
        width: document.documentElement.scrollWidth,
        gaps,
        border: style('[role=tab]').borderTopWidth,
        select: style('select').display,
        tile: style('.pr-tile').borderTopColor,
        badge: style('.pr-badge').color,
      }
    })
    assert.equal(metrics.card, 'block')
    assert.equal(metrics.scheme, 'dark')
    assert.ok(metrics.width <= 390)
    assert.ok(metrics.gaps.every((n) => n >= 8))
    assert.equal(metrics.border, '0px')
    if (engine === chromium) assert.equal(metrics.select, 'flex')
    assert.equal(metrics.tile, 'rgb(156, 226, 255)')
    assert.equal(metrics.badge, 'rgb(22, 21, 55)')
    await p.addScriptTag({ path: 'dist/elements.js' })
    await p.addScriptTag({ path: 'dist/direction.js' })
    const result = await p.evaluate(async () => {
      const layout = {
        kind: 'free',
        ratio: 166,
        artSize: 100,
        protect: 0,
        links: {
          a: { x: 20, y: 20 },
          b: { x: 80, y: 20 },
          c: { x: 20, y: 80 },
          d: { x: 80, y: 80 },
        },
      }
      const d = Playroom.direction(document.querySelector('#board'), {
        wide: layout,
        phone: layout,
      })
      const settle = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      await settle()
      const last = document.querySelector('nav [aria-current]')
      const right = last.getBoundingClientRect().right
      last.removeAttribute('aria-current')
      const first = document.querySelector('nav a')
      first.setAttribute('aria-current', 'page')
      await settle()
      const board = document.querySelector('#board'), box = board.getBoundingClientRect()
      // These links overlap at 390 px, so the board uses rows. It has to grow to show them.
      const rows =
        board.dataset.fallback === 'overlap' &&
        [...board.querySelectorAll('a')].every((a) => a.getBoundingClientRect().bottom <= box.bottom + 1) &&
        document.querySelector('#below').getBoundingClientRect().top >= box.bottom
      const heading = document.querySelector('pr-heading')
      const same =
        getComputedStyle(heading).fontSize === getComputedStyle(heading.firstElementChild).fontSize
      d.destroy()
      return { right, rows, left: first.getBoundingClientRect().left, same }
    })
    assert.ok(result.right <= 391 && result.left >= -1 && result.same, JSON.stringify(result))
    assert.ok(result.rows, 'a board in rows shows every link')
    await p.evaluate((parts) => {
      document.body.innerHTML =
        '<div style="width:800px">' +
        parts +
        '</div><div class="pr-composition" data-arranged style="width:800px">' +
        parts.replaceAll('pr-button', 'pr-anchor pr-button') +
        '</div>'
    }, parts)
    const widths = await p
      .locator('button')
      .evaluateAll((nodes) => nodes.map((el) => Math.round(el.getBoundingClientRect().width)))
    assert.deepEqual(widths.slice(3), widths.slice(0, 3))
    console.log(
      engine.name(),
      'fallback, navigation, typography, layout reservation and contrast passed'
    )
  } finally {
    await browser.close()
  }
}
