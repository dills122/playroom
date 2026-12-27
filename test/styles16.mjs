import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { buildSync } from 'esbuild'
import { chromium, firefox, webkit } from 'playwright'

const engine = process.argv.includes('--webkit')
  ? webkit
  : process.argv.includes('--firefox') ? firefox : chromium
const browser = await engine.launch()
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 390, height: 844 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(4000)
  const at = (selector) => page.locator(selector)
  const style = (selector, name) =>
    at(selector).evaluate((el, name) => getComputedStyle(el)[name], name)
  const rect = (selector) => at(selector).boundingBox()
  const width = async (selector) => (await rect(selector)).width
  const scrolls = (selector) => at(selector).evaluate((el) => el.scrollWidth > el.clientWidth)

  // Link stylesheets from dist. Inline injection resolves ../fonts against the HTML
  // document instead, measuring different system fonts on each runner.
  const linkStyle = (name) => page.addStyleTag({ url: pathToFileURL('dist/' + name + '.css').href })
  page.on('requestfailed', (r) => {
    if (r.resourceType() === 'font') errors.push(r.url())
  })
  await page.goto(pathToFileURL('example.html').href)
  await page.setContent(`<!doctype html><html lang="en"><body data-playroom="midnight">
    <main class="pr-stack">
      <form class="pr-filter-bar" data-playroom="shelf" data-density="compact" data-shape="square">
        <label>Search<input class="pr-input"></label>
        <label>Match<select class="pr-input"><option>Garden paths, tools and supplies</option></select></label>
      </form>
      <div class="pr-field">
        <label for="name">Name</label>
        <input id="name" class="pr-input" aria-invalid="true" aria-describedby="error">
        <small id="error" class="pr-error">Please enter a name.</small>
      </div>
      <div class="pr-list-item" style="width:14rem">
        <span>Kitchen</span><strong>cassette</strong><button class="pr-button">Search</button>
      </div>
      <div class="pr-character" style="width:12rem">
        <img alt="" width="64" height="64"><div class="pr-speech">Somebody</div>
      </div>
      <nav class="pr-nav" data-layout="scroll">
        <a href="#" style="--pr-nav-tab:#123456;--pr-nav-tab-ink:#fedcba">Paint</a>
        <a href="#">Puzzles</a><a href="#">Platformers</a><a href="#">Adventures</a>
        <a href="#">Classics</a><a href="#">Sports</a><a href="#">Learning</a>
      </nav>
      <div class="pr-sidebar" data-mobile="first" data-side="start"><aside>Contents</aside><article>Story</article></div>
      <article class="pr-prose">
        <h2>Guides</h2><p>Try <a href="#">these</a>.</p><ul><li>Kitchen</li></ul>
        <p>${'long-url'.repeat(20)}</p>
      </article>
      <div class="pr-data-scroll" role="region" aria-label="Archive" tabindex="0">
        <table class="pr-data">
          <thead><tr>
            <th data-sort><span>Radiator</span></th>
            <th data-sort="number"><button type="button">Temperature</button></th>
            <th>Kitchen</th><th>Measurements</th><th>Search</th>
          </tr></thead>
          <tbody>
            <tr><td>Item 10</td><td data-sort-value="-2.5">Cold</td><td>East</td><td>30</td><td>Garden</td></tr>
            <tr><td>Item 2</td><td>2.75</td><td>West</td><td>20</td><td>Indoor</td></tr>
            <tr><td>Item 3</td><td>2.1</td><td>West</td><td>21</td><td>Indoor</td></tr>
            <tr><td>Item 4</td><td>2.1</td><td>North</td><td>10</td><td>Indoor</td></tr>
            <tr><td>Item 9</td><td></td><td>West</td><td>22</td><td>Indoor</td></tr>
          </tbody>
          <tbody><tr><td>Item 1</td><td>500</td></tr></tbody>
          <tfoot><tr><td colspan="5">Totals</td></tr></tfoot>
        </table>
      </div>
      <section id="palette">
        <span class="pr-chip">Label</span><span class="pr-chip" data-tone="mint">Mint</span>
        <span class="pr-chip" data-tone="warning">Warning</span>
        <span class="pr-chip" data-tone="danger">Danger</span>
        <span class="pr-chip" data-tone="success">OK</span>
        <button class="pr-favorite" aria-pressed="true">★</button><span class="pr-counter">42</span>
        <span class="pr-counter" data-look="led">17</span><span class="pr-ticket">Entry</span>
        <button class="pr-button" data-tone="danger">Delete</button>
        <span class="pr-readout">Ready</span>
      </section>
      <section class="pr-composition" style="--pr-reserve-ratio:4/3">
        <svg class="pr-connection" style="--pr-connection-layer:3"><g data-motion="swing"></g></svg>
        <button class="pr-object pr-overlay">Map</button>
      </section>
      <section class="pr-scene" data-ready style="height:200px">
        <button class="pr-button pr-hotspot pr-signpost" style="--pr-x:91%">Garden</button>
      </section>
      <div><button class="pr-button pr-stamp">Post</button><span class="pr-stamp">A</span></div>
      <section class="overrides">
        <button class="pr-button pr-orb w-full">1</button><button class="pr-button pr-light-pad w-full">2</button>
        <button class="pr-button pr-stamp w-full">3</button>
      </section>
      <progress class="pr-meter pr-progress" max="4" value="4"></progress>
      <dialog class="pr-command"><input class="pr-input"><button data-command>Home</button></dialog>
      <dialog class="pr-dialog" style="--pr-backdrop:rgb(2, 3, 4)">Hello</dialog>
      <div class="pr-toast"><span>Removed.</span><button data-toast-action>Undo</button></div>
    </main></body></html>`)
  for (const name of ['playroom', 'studio', 'scene', 'collection', 'direction', 'world',
    'composition', 'activities', 'connected', 'motion', 'stage']) {
    await linkStyle(name)
  }
  await page.addScriptTag({ path: 'theme.js' })
  const table = buildSync({
    entryPoints: ['src/showtime/table.mjs'], format: 'iife', globalName: 'Table', write: false,
  })
  await page.addScriptTag({ content: table.outputFiles[0].text })
  await page.evaluate(() => document.fonts.ready)
  for (const family of ['Playroom Fredoka', 'Playroom Nunito']) {
    const count = await page.evaluate(async name =>
      (await document.fonts.load('700 18px "' + name + '"')).length, family)
    assert.ok(count > 0, family + ' failed to load')
  }

  const sizes = await at('.pr-filter-bar .pr-input').evaluateAll((fields) =>
    fields.map((el) => [el.offsetHeight, getComputedStyle(el).borderTopLeftRadius])
  )
  assert.deepEqual(sizes, [[34, '0px'], [34, '0px']])
  if (await page.evaluate(() => CSS.supports('appearance', 'base-select'))) {
    assert.equal(await style('select', 'alignItems'), 'center')
    if (await page.evaluate(() => CSS.supports('overflow-clip-margin: content-box')))
      assert.match(await style('select', 'overflowClipMargin'), /content-box/)
  }
  assert.equal(await style('#name', 'borderTopColor'), await style('#error', 'color'))
  await at('#name').focus()
  assert.equal(await style('#name', 'outlineOffset'), '0px')
  assert.ok(parseFloat(await style('#name', 'outlineWidth')) <= 4)
  assert.equal(await style('.pr-toast', 'pointerEvents'), 'auto')
  await at('[data-toast-action]').click()
  await at('.pr-toast').evaluate((el) => el.replaceChildren())

  assert.ok(await scrolls('.pr-data-scroll'))
  assert.ok(await scrolls('.pr-nav'))
  assert.ok(!(await scrolls('html')))
  assert.equal(await style('.pr-nav a:first-child', 'backgroundColor'), 'rgb(18, 52, 86)')
  assert.equal(await style('.pr-nav a:first-child', 'color'), 'rgb(254, 220, 186)')
  await at('.pr-nav a:last-child').focus()
  assert.ok(await at('.pr-nav').evaluate((el) => el.scrollLeft > 0))
  assert.ok((await rect('aside')).y < (await rect('.pr-sidebar article')).y)
  assert.equal(await style('.pr-prose ul', 'listStyleType'), 'disc')
  assert.match(await style('.pr-prose a', 'textDecorationLine'), /underline/)
  assert.ok(parseFloat(await style('.pr-prose h2', 'fontSize')) > 16)
  assert.ok(!(await scrolls('.pr-prose')))

  const lines = await at('.pr-list-item > *, .pr-speech, thead th:not(:has(button))').evaluateAll((items) =>
    items.map((el) => {
      const range = document.createRange()
      range.selectNodeContents(el.firstChild)
      return [el.textContent, range.getClientRects().length]
    })
  )
  for (const [word, count] of lines) assert.equal(count, 1, word)
  assert.equal(await style('.pr-list-item button', 'flexShrink'), '0')
  assert.equal(await style('.pr-overlay', 'position'), 'absolute')
  assert.equal(await style('.pr-connection', 'zIndex'), '3')
  assert.equal(await style('[data-motion=swing]', 'transformBox'), 'fill-box')
  const reserve = await rect('.pr-composition')
  assert.ok(Math.abs(reserve.width * .75 - reserve.height) < 1)
  assert.equal(await style('div > button.pr-stamp', 'aspectRatio'), 'auto')
  assert.ok((await width('div > button.pr-stamp')) > (await width('span.pr-stamp')))
  assert.equal(await style('.pr-ticket', 'borderTopStyle'), 'dashed')
  for (const item of await at('.overrides button').all())
    assert.equal((await item.boundingBox()).width, await width('.overrides'))
  const mask = await style('.pr-meter', 'maskImage')
  assert.match(mask, /repeating-linear-gradient/)
  assert.match(mask, /1\.5px/)

  await page.evaluate(() => {
    window.sorter = Table.sortable(document.querySelector('table'))
  })
  const rows = () => at('tbody:first-of-type td:first-child').allTextContents()
  await at('th:first-child button').press('Enter')
  assert.deepEqual(await rows(), ['Item 2', 'Item 3', 'Item 4', 'Item 9', 'Item 10'])
  await at('th:nth-child(2) button').press('Space')
  assert.deepEqual(await rows(), ['Item 10', 'Item 3', 'Item 4', 'Item 2', 'Item 9'])
  assert.equal(await at('th[aria-sort]').getAttribute('aria-sort'), 'ascending')
  await at('th:nth-child(2) button').press('Enter')
  assert.deepEqual(await rows(), ['Item 2', 'Item 3', 'Item 4', 'Item 10', 'Item 9'])
  assert.equal(await at('th[aria-sort]').getAttribute('aria-sort'), 'descending')
  assert.equal(await at('tbody:last-of-type td:first-child').textContent(), 'Item 1')
  assert.equal(await at('tfoot').textContent(), 'Totals')
  assert.equal(await page.evaluate(() => sorter.sort(3)), false)
  assert.equal(await page.evaluate(() => sorter.sort(0, 'ascending')), true)
  await page.evaluate(() => {
    window.sorter = Table.sortable(document.querySelector('table'))
    sorter.destroy()
    sorter.destroy()
  })
  assert.equal(await at('th:first-child > span').textContent(), 'Radiator')
  await at('th:nth-child(2) button').press('Enter')
  assert.deepEqual(await rows(), ['Item 2', 'Item 3', 'Item 4', 'Item 9', 'Item 10'])

  for (const width of [448, 480, 520, 528, 680]) {
    await page.setViewportSize({ width, height: 620 })
    const garden = await rect('.pr-hotspot')
    assert.ok(garden.height < 52 && garden.x + garden.width <= width, JSON.stringify({ width, garden }))
  }
  await at('.pr-command').evaluate((el) => el.showModal())
  const top = (await rect('.pr-command input')).y
  await at('[data-command]').evaluate((el) => { el.hidden = true })
  assert.equal((await rect('.pr-command input')).y, top)
  await at('.pr-command').evaluate((el) => el.close())
  const shade = await at('.pr-dialog').evaluate((el) => {
    el.showModal()
    const color = getComputedStyle(el, '::backdrop').backgroundColor
    el.close()
    return color
  })
  assert.equal(shade, 'rgb(2, 3, 4)')

  const contrasts = await page.evaluate(() => {
    const lum = (color) => {
      const [r, g, b] = color.match(/\d+/g).map((channel) => {
        const c = channel / 255
        return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4
      })
      return .2126 * r + .7152 * g + .0722 * b
    }
    return PlayroomTheme.presets.map((name) => {
      PlayroomTheme.apply(document.body, name)
      const ratios = [...document.querySelectorAll('#palette > *')].map((el) => {
        const style = getComputedStyle(el)
        const a = lum(style.color), b = lum(style.backgroundColor)
        return (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
      })
      return [name, Math.min(...ratios)]
    })
  })
  for (const [name, min] of contrasts) assert.ok(min >= 4.5, name + ' contrast ' + min)
  assert.equal(await style('body', 'colorScheme'), 'dark')
  assert.equal(await style('form', 'colorScheme'), 'light')
  assert.equal(await style('form', 'color'), 'rgb(38, 53, 76)')
  // The native stylesheet deliberately skips Preflight and utility classes.
  await page.setContent(`<!doctype html><body data-playroom="midnight">
    <input class="pr-input"><button class="pr-button">Boost</button>
    <table class="pr-data"><thead><tr><th data-sort>Name</th></tr></thead></table>
    <div class="pr-toast"><span>Removed</span><button data-toast-action>Undo</button></div>
    <section data-playroom="shelf"><input class="pr-input"></section>
    </body>`)
  for (const name of ['native', 'studio']) await linkStyle(name)
  await page.addScriptTag({ content: table.outputFiles[0].text })
  await page.evaluate(() => Table.sortable(document.querySelector('table')))
  for (const field of await at('input, button').all())
    assert.ok((await field.boundingBox()).height >= 44)
  for (const selector of ['th', '.pr-toast']) {
    assert.equal(await style(selector + ' button', 'color'), await style(selector, 'color'))
    assert.equal(await style(selector + ' button', 'backgroundColor'), 'rgba(0, 0, 0, 0)')
  }
  assert.equal(await style('section input', 'colorScheme'), 'light')
  assert.deepEqual(errors, [])
  console.log(engine.name(), 'compact fields, scrolling, sorting, layers and palette minima',
    Object.fromEntries(contrasts.map(([name, min]) => [name, min.toFixed(2)])))
} finally {
  await browser.close()
}
