// Run against the installed theme when called by qualification, or the local build on its own.
// Only an explicit --update writes the reference images. Review the resulting PNGs before accepting.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir, readFile, writeFile, mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { exampleServer } from '../worlds/server.mjs'

const update = process.argv[2] === '--update'
assert.equal(
  process.argv.length,
  update ? 3 : 2,
  'Usage: node test/qualification/visual.mjs [--update]'
)
const references = fileURLToPath(new URL('visual/', import.meta.url))
const out = process.env.PLAYROOM_QA_OUT || (await mkdtemp(join(tmpdir(), 'playroom-visual-')))
await mkdir(out, { recursive: true })
assert.notEqual(
  await realpath(out),
  await realpath(references),
  'Output must be separate from reference images'
)
const report = join(out, 'visual.json')
await rm(report, { force: true })
const theme = process.env.PLAYROOM_QA_THEME
const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js')
const checks = []
const failures = []
const errors = []

// Average small regions to dampen per-glyph antialiasing differences. Also check
// the worst local change so a missing control cannot hide in a mostly blank frame.
async function difference([before, after]) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const images = await Promise.all(
    [before, after].map(async (data) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + data
      await img.decode()
      return img
    })
  )
  const [a, b] = images
  if (a.width !== b.width || a.height !== b.height) {
    return {
      error:
        'dimensions changed from ' + a.width + '×' + a.height + ' to ' + b.width + '×' + b.height,
    }
  }
  canvas.width = a.width
  canvas.height = a.height
  const [expected, actual] = images.map((img) => {
    ctx.drawImage(img, 0, 0)
    return ctx.getImageData(0, 0, a.width, a.height).data
  })
  let total = 0,
    tiles = 0,
    peak = 0
  ctx.fillStyle = '#f0f'
  for (let y = 0; y < a.height; y += 8) {
    for (let x = 0; x < a.width; x += 8) {
      const sums = [0, 0, 0]
      let pixels = 0
      for (let j = y; j < Math.min(y + 8, a.height); j++) {
        for (let i = x; i < Math.min(x + 8, a.width); i++) {
          const offset = (j * a.width + i) * 4
          for (let c = 0; c < 3; c++) sums[c] += expected[offset + c] - actual[offset + c]
          pixels++
        }
      }
      const delta = sums.reduce((n, channel) => n + Math.abs(channel), 0) / (pixels * 3)
      if (delta > 32) ctx.fillRect(x, y, 8, 8)
      total += delta
      peak = Math.max(peak, delta)
      tiles++
    }
  }
  if (total / tiles > 3 || peak > 95) {
    return {
      error: 'mean color delta ' + (total / tiles).toFixed(2) + ', peak ' + peak.toFixed(2),
      diff: canvas.toDataURL().split(',')[1],
    }
  }
}

async function capture(page, name, clip, title, components, detail) {
  const image = 'visual-' + name + '.png'
  await rm(join(out, 'diff-' + image), { force: true })
  const actual = await page.screenshot({ clip, animations: 'allow' })
  await writeFile(join(out, image), actual)
  if (!update) {
    const before = await readFile(join(references, image))
    const issue = await page.evaluate(difference, [
      before.toString('base64'),
      actual.toString('base64'),
    ])
    if (issue) {
      if (issue.diff) await writeFile(join(out, 'diff-' + image), Buffer.from(issue.diff, 'base64'))
      failures.push(image + ' ' + issue.error)
    }
  }
  checks.push({ title, components, detail, engines: ['chromium'], image })
}

async function audit(page, state) {
  const violations = await page.evaluate(async () => {
    const runOnly = { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }
    const result = await window.axe.run(document, { preload: false, runOnly })
    return result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])
  })
  assert.deepEqual(violations, [], state + ' axe violations: ' + JSON.stringify(violations))
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    state + ' overflows'
  )
}

// Open the exact guide iframe as a page at the same depth, so relative imports
// still load from the consumer, and keyboard traversal starts outside the demo.
async function preview(page, base, id) {
  const url = base + 'docs/components/' + id + '-test.html'
  await page.goto(base + 'docs/components/index.html#' + id + '?palette=midnight')
  const body = await page.locator('#example[srcdoc]').getAttribute('srcdoc')
  await page.route(url, (route) => route.fulfill({ contentType: 'text/html', body }))
  await page.goto(url)
  await page.addScriptTag({ path: axe })
  await page.evaluate(() => document.fonts.ready)
}

async function radio(page, base) {
  await preview(page, base, 'link-controls')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  const station = page.getByRole('button', { name: 'Acorn FM', pressed: true })
  assert.equal(await page.textContent('#tunes'), '1')
  const tree = await page.locator('main').ariaSnapshot()
  assert.match(
    tree,
    /group "Station".*button "Acorn FM" \[pressed\].*combobox "Channel".*option "Channel 2" \[selected\].*status: Acorn FM · Story hour/s
  )
  const palettes = ['midnight', 'shelf', 'arcade', 'garden', 'bubblegum', 'electric', 'cosmic']
  for (const palette of palettes) {
    await page.evaluate((name) => {
      document.body.dataset.playroom = name
    }, palette)
    await audit(page, palette)
    assert.ok(
      await station.evaluate((button) => {
        const style = getComputedStyle(button)
        const box = button.getBoundingClientRect()
        return (
          button.matches(':focus-visible') &&
          style.outlineStyle !== 'none' &&
          parseFloat(style.outlineWidth) >= 2 &&
          box.width >= 44 &&
          box.height >= 44
        )
      }),
      palette + ' keyboard focus and target'
    )
    if (palette === 'midnight' || palette === 'shelf') {
      await capture(
        page,
        palette,
        { x: 0, y: 0, width: 340, height: 312 },
        'Radio · ' + palette,
        ['pr-picker', 'pr-nav', 'pr-input'],
        'Keyboard selection, accessible name, channel, change count and status at 340px.'
      )
    }
  }
  await page.emulateMedia({ forcedColors: 'active' })
  await page.keyboard.press('Tab')
  const menu = page.getByRole('combobox', { name: 'Channel' })
  assert.ok(
    await menu.evaluate(
      (el) => el.matches(':focus-visible') && matchMedia('(forced-colors: active)').matches
    )
  )
  await menu.selectOption('pond')
  assert.match(
    await page.locator('main').ariaSnapshot(),
    /button "Pond Radio" \[pressed\].*status: Pond Radio · Birdwatch/s
  )
  await page.emulateMedia({ forcedColors: 'none' })
  checks.push({
    title: 'Keyboard and color modes',
    components: ['pr-picker', 'pr-input'],
    engines: ['chromium'],
    detail:
      'Focus outline, target size and axe checks across seven palettes. Verified reverse selection with emulated forced colors.',
  })
}

async function fieldNotes(page, base) {
  await preview(page, base, 'browse-results')
  await page.keyboard.press('Tab')
  await page.keyboard.type('lake')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Frog · Lake' })
  await dialog.waitFor()
  assert.match(
    await dialog.ariaSnapshot(),
    /heading "Frog · Lake".*Watch the water for ripples.*button "Close"/s
  )
  assert.ok(
    await dialog
      .getByRole('button', { name: 'Close' })
      .evaluate((el) => el === document.activeElement)
  )
  await audit(page, 'Open drawer')
  await capture(
    page,
    'drawer',
    { x: 0, y: 0, width: 340, height: 600 },
    'Field notes · open fact',
    ['pr-catalog', 'pr-sequence', 'pr-drawer'],
    'Keyboard-only search, second match, modal name and focus, Escape and return to the opener.'
  )
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.ok(
    await page
      .getByRole('button', { name: 'Open fact' })
      .evaluate((el) => el === document.activeElement)
  )
  await page.getByRole('searchbox').fill('moon')
  const empty = await page.locator('main').ariaSnapshot()
  assert.match(empty, /status: No matches.*button "Open fact" \[disabled\]/s)
  assert.doesNotMatch(empty, /Frog · Lake/)
  await audit(page, 'No matches')
  await capture(
    page,
    'empty',
    { x: 0, y: 0, width: 340, height: 386 },
    'Field notes · empty result',
    ['pr-catalog', 'pr-sequence', 'pr-drawer'],
    'No stale fact in the accessibility tree. The detail action is disabled.'
  )
}

// Seek the two real sliding leaves. The fixed room outline must remain
// visible throughout the transition, including the closed resting state.
async function shutters(page, base) {
  await page.setViewportSize({ width: 950, height: 710 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(base + 'after-school/sector-v/index.html')
  await page.waitForSelector('html.online')
  await page.evaluate(() => document.fonts.ready)
  const pin = page
    .getByRole('button', { name: '2 · Command center', exact: true })
    .and(page.locator('#pins button'))
  const door = page.locator('[data-door=command]')
  // Freeze as soon as the site's own handler changes the door class. Waiting for
  // another browser round trip can miss a short transition on a busy runner.
  await door.evaluate((node) => {
    new MutationObserver(() => {
      for (const animation of node.getAnimations({ subtree: true })) animation.pause()
    }).observe(node, { attributes: true, attributeFilter: ['class'] })
  })
  await pin.press('Enter')
  assert.ok(await page.locator('.enter-pin').evaluate(el =>
    el === document.activeElement && el.matches(':focus-visible')
  ), 'Opening with the keyboard must visibly focus the Enter link')
  const box = await pin.boundingBox()
  const clip = { x: Math.floor(box.x - 24), y: Math.floor(box.y - 40), width: 244, height: 184 }
  async function sample(fraction, name) {
    const [left, right] = await door.evaluate((d, fraction) => {
      const parts = d
        .getAnimations({ subtree: true })
        .filter((a) => a.transitionProperty === 'transform')
      if (parts.length !== 2) throw Error('Expected two moving Command center shutters')
      const time = parts[0].effect.getTiming().duration * fraction
      for (const animation of document.getAnimations()) {
        animation.pause()
        animation.currentTime = animation.transitionProperty ? time : 0
      }
      if (getComputedStyle(d).visibility !== 'visible') throw Error('Shutters disappeared early')
      return Array.from(
        d.querySelectorAll('.flap'),
        (el) => new DOMMatrix(getComputedStyle(el).transform).m41
      )
    }, fraction)
    assert.ok(left < 0 && right > 0, name + ' leaves must move in opposite directions')
    assert.ok(
      await pin.evaluate((button) => {
        const r = button.getBoundingClientRect()
        return button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
      }),
      name + ' pin blocked'
    )
    await capture(
      page,
      name,
      clip,
      'Treehouse · ' + name,
      ['pr-connected', 'pr-world'],
      'Command center at ' +
        Math.round(100 * fraction) +
        '% of its ' +
        (name === 'closing' ? 'closing' : 'opening') +
        ' transition. Verified moving shutters and hit target.'
    )
    return right - left
  }
  const finish = () =>
    door.evaluate((d) =>
      d.getAnimations({ subtree: true }).forEach((a) => {
        if (a.transitionProperty) a.finish()
      })
    )
  const start = await sample(0.18, 'opening')
  const middle = await sample(0.5, 'midpoint')
  await finish()
  await page.keyboard.press('Escape')
  assert.ok(await pin.evaluate(el => el === document.activeElement), 'Escape must focus the room opener')
  const end = await sample(0.73, 'closing')
  assert.ok(middle > start && middle > end)
  await finish()
  assert.ok(await door.evaluate(d => !d.classList.contains('open') &&
    [...d.querySelectorAll('.flap')].every(el => new DOMMatrix(getComputedStyle(el).transform).isIdentity)
  ), 'Both leaves return to their original positions')
  assert.ok(await door.isVisible(), 'Closing must not swap the exterior for a separate drawing')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForSelector('html.still')
  await pin.press('Enter')
  assert.ok(
    await door.evaluate(
      (d) => d.classList.contains('open') && !d.getAnimations({ subtree: true }).length
    )
  )
  checks.push({
    title: 'Reduced motion',
    components: ['pr-connected'],
    engines: ['chromium'],
    detail: 'Opening Command center with reduced motion skips the shutter animations.',
  })
}

const browser = await chromium.launch()
try {
  const { server, base } = await exampleServer(theme && pathToFileURL(resolve(theme) + '/'))
  try {
    const page = await browser.newPage({
      viewport: { width: 340, height: 600 },
      reducedMotion: 'reduce',
      locale: 'en-US',
      deviceScaleFactor: 1,
    })
    page.setDefaultTimeout(6000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
    })
    await page.addInitScript(() =>
      document.addEventListener('pr-error', (e) => {
        throw e.detail.error
      })
    )
    await radio(page, base)
    await fieldNotes(page, base)
    await shutters(page, base)
    assert.deepEqual(errors, [])
    if (failures.length)
      throw Error(
        'Review rendered captures and magenta differences in ' + out + '\n' + failures.join('\n')
      )
    const shots = checks.filter((c) => c.image)
    if (update) {
      for (const { image } of shots)
        await writeFile(join(references, image), await readFile(join(out, image)))
    } else {
      await writeFile(report, JSON.stringify(checks, null, 2) + '\n')
    }
    console.log(
      (update ? 'Recorded ' : 'Verified ') +
        shots.length +
        ' frames, seven palettes, keyboard, axe, role trees, reduced motion and treehouse transitions. ' +
        out
    )
  } finally {
    server.close()
  }
} finally {
  await browser.close()
}
