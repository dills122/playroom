import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

// Add feedback to existing choices only in this browser context. The sites keep
// all their own input, rendering and history logic. No synthetic picker or router.
function enhance({ url, script, root, sources, parts, property, target }) {
  if (location.href !== url) return
  const stops = []
  const pending = []
  let motion
  function restore() {
    motion.update(group => group.matches('[aria-pressed=true]'), { instant: true })
    window.motionProbe = { stops, pending }
  }
  function start() {
    const picker = document.querySelector(root)
    const style = document.createElement('style')
    const part = parts ? ' ' + parts : ''
    const selector = root + ' button[data-key]'
    style.textContent = '@media (prefers-reduced-motion: no-preference) {' +
      selector + part + ' { transition: ' + property + ' 220ms linear }' +
      selector + '.chosen' + part + ' { ' + property + ': ' + target + ' }}'
    document.head.append(style)
    motion = Playroom.coordinateMotion(picker, {
      groups: 'button[data-key]', parts, property, activeClass: 'chosen',
      onStop: ({ group, active }) => { if (active) stops.push(group.dataset.key) },
    })
    // Partners reflect selection silently. Listen where the choice was made,
    // after the existing linkControls subscribers have painted the selected key.
    document.addEventListener('pr-change', event => {
      if (event.target.matches(sources))
        pending.push(motion.update(group => group.matches('[aria-pressed=true]')))
    })
    restore()
  }
  window.addEventListener('pageshow', () => {
    if (motion) return restore()
    const helper = document.createElement('script')
    helper.src = script
    helper.onload = start
    document.head.append(helper)
  })
  window.addEventListener('pagehide', () => {
    motion?.cancel()
    stops.length = pending.length = 0
  })
}

const sites = [
  {
    path: 'kids-wb/index.html', root: '#portraits', sources: '#channels, #portraits, #listings, #lineup',
    parts: 'img', property: 'scale', target: '1.08', first: '#next', second: '#faces [data-key=boo-crew]',
    selected: 'boo-crew', initial: 'jet-cat', leave: '.screen-links a[href="boo-crew/index.html"]',
    dest: '**/boo-crew/index.html', verify: '#tuned',
  },
  {
    path: 'playhouse/postcards.html', root: '#designs pr-picker', sources: '#designs pr-picker',
    property: 'rotate', target: '-3deg', first: '#designs [data-key=circus]', second: '#designs [data-key=rocket]',
    selected: 'rocket', initial: 'house', leave: '.to-valley', dest: '**/playhouse/index.html', verify: '.postcard h2',
  },
]

async function exercise(browser, base, site) {
  const page = await browser.newPage({ reducedMotion: 'no-preference' })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(8000)
  const url = new URL('after-school/' + site.path, base).href
  const script = new URL('dist/motion.js', base).href
  const selected = key => page.waitForSelector(site.root + ' button.chosen[aria-pressed=true][data-key="' + key + '"]')
  try {
    await page.addInitScript(enhance, { ...site, script, url })
    await page.goto(url)
    await selected(site.initial)
    // Use real click handlers in one burst. Motion and history must agree on
    // the final selection even when the portrait or stamp has barely moved.
    const results = await page.evaluate(async ({ first, second }) => {
      document.querySelector(first).click()
      document.querySelector(second).click()
      return Promise.all(window.motionProbe.pending)
    }, site)
    assert.deepEqual(results, ['cancelled', 'finished'], site.path)
    await selected(site.selected)
    assert.deepEqual(await page.evaluate(() => window.motionProbe.stops), [site.selected])
    assert.equal(await page.locator(site.root + ' .chosen').count(), 1)
    if (site.selected === 'rocket') {
      await page.locator('[data-change]').press('Enter')
      await page.locator('[data-design="2"]').waitFor()
    }
    const snapshot = await page.innerText(site.verify)
    assert.match(snapshot, site.selected === 'rocket' ? /best friend/i : /03/)
    await page.locator(site.leave).click()
    await page.waitForURL(site.dest)
    await page.goBack()
    await selected(site.selected)
    assert.equal(await page.innerText(site.verify), snapshot)
    assert.deepEqual(await page.evaluate(() => window.motionProbe.stops), [])
    // A fresh document gets the site's saved state. It should not play a cue.
    await page.reload()
    await selected(site.selected)
    assert.equal(await page.innerText(site.verify), snapshot)
    assert.deepEqual(await page.evaluate(() => window.motionProbe.stops), [])
    if (site.selected === 'rocket') await page.locator('[data-design="2"]').waitFor()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator(site.first).press('Enter')
    assert.deepEqual(await page.evaluate(() => Promise.all(window.motionProbe.pending)), ['skipped'])
    assert.deepEqual(await page.evaluate(() => window.motionProbe.stops), [])
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
}

const engines = [chromium, firefox, webkit]
const requested = process.argv[2]?.replace(/^--/, '')
if (requested && !engines.some(e => e.name() === requested)) throw Error('Unknown engine: ' + requested)
const theme = process.env.PLAYROOM_CONSUMER
  ? new URL('node_modules/playroom-theme/', pathToFileURL(resolve(process.env.PLAYROOM_CONSUMER) + '/'))
  : undefined
const { server, base } = await exampleServer(theme)
try {
  for (const engine of engines) {
    if (requested && requested !== engine.name()) continue
    const browser = await engine.launch()
    try {
      for (const site of sites) await exercise(browser, base, site)
      console.log(engine.name() + ' · Saturday TV and Playhouse rapid choices, Back, reload and reduced motion passed')
    } finally {
      await browser.close()
    }
  }
} finally {
  server.close()
}
