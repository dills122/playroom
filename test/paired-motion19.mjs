import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

// Observe the transitions created by the real site. No injected helpers or CSS.
const sites = [
  {
    path: 'kids-wb/index.html', root: '#portraits',
    property: 'scale', first: '#next', second: '#faces [data-key=boo-crew]',
    selected: 'boo-crew', initial: 'jet-cat', leave: '.screen-links a[href="boo-crew/index.html"]',
    dest: '**/boo-crew/index.html', verify: '#tuned',
  },
  {
    path: 'playhouse/postcards.html', root: '#designs pr-picker',
    property: 'rotate', first: '#designs [data-key=circus]', second: '#designs [data-key=rocket]',
    selected: 'rocket', initial: 'house', leave: '.to-valley', dest: '**/playhouse/index.html', verify: '.postcard h2',
  },
]

async function exercise(browser, base, site) {
  const page = await browser.newPage({ reducedMotion: 'no-preference' })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(8000)
  const url = new URL('after-school/' + site.path, base).href
  const moving = () => page.locator(site.root).evaluate((root, property) =>
    root.getAnimations({ subtree: true }).some(a => a.transitionProperty === property), site.property)
  const selected = key => page.waitForSelector(site.root + ' button.chosen[aria-pressed=true][data-key="' + key + '"]')
  try {
    await page.goto(url)
    await selected(site.initial)
    assert.equal(await moving(), false)
    // Use real click handlers in one burst. Motion and history must agree on
    // the final selection even when the portrait or stamp has barely moved.
    const finished = await page.evaluate(async ({ first, second, root, property }) => {
      document.querySelector(first).click()
      document.querySelector(second).click()
      const effects = document.querySelector(root).getAnimations({ subtree: true })
        .filter(a => a.transitionProperty === property)
      await Promise.all(effects.map(a => a.finished))
      return effects.map(a => a.effect.target.closest('[data-key]'))
        .filter(button => button.matches('.chosen')).map(button => button.dataset.key)
    }, site)
    assert.deepEqual(finished, [site.selected], site.path)
    await selected(site.selected)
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
    assert.equal(await moving(), false)
    // A fresh document gets the site's saved state. It should not play a cue.
    await page.reload()
    await selected(site.selected)
    assert.equal(await page.innerText(site.verify), snapshot)
    assert.equal(await moving(), false)
    if (site.selected === 'rocket') await page.locator('[data-design="2"]').waitFor()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator(site.first).press('Enter')
    assert.equal(await page.locator(site.root + ' .chosen[aria-pressed=true]').count(), 1)
    assert.equal(await moving(), false)
    // Motion can fail to download without disabling the tuner or the postcard.
    await page.route('**/dist/motion.js', route => route.abort())
    await page.reload()
    await page.locator(site.first).press('Enter')
    await page.locator(site.second).press('Enter')
    await page.waitForSelector(site.root + ' [aria-pressed=true][data-key="' + site.selected + '"]')
    assert.equal(await page.innerText(site.verify), snapshot)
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
