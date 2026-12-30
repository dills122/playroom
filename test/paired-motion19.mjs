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
  const url = new URL('after-school/' + site.path + '?from=gallery', base).href
  const moving = () => page.locator(site.root).evaluate((root, property) =>
    root.getAnimations({ subtree: true }).some(a => a.transitionProperty === property), site.property)
  const selected = key => page.waitForSelector(site.root + ' button.chosen[aria-pressed=true][data-key="' + key + '"]')
  try {
    await page.goto(url)
    await selected(site.initial)
    assert.equal(await moving(), false)
    await page.evaluate(() => history.replaceState({ ...history.state, other: 42 }, ''))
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
      await page.locator('[data-pr-panel="stamp"][data-key="rocket"]').waitFor()
      assert.deepEqual(await page.evaluate(() => [history.state.stamp, history.state.greeting]), ['rocket', 'friend'])
    } else {
      const address = page.url()
      assert.equal(new URL(address).searchParams.get('show'), 'boo-crew')
      assert.equal(new URL(address).searchParams.get('from'), 'gallery')
      assert.equal(await page.evaluate(() => history.state.tv.channel), 'boo-crew')
      // Tuning the current station again must not create a duplicate entry.
      await page.locator(site.second).press('Enter')
      await page.goBack()
      await selected('bit-patrol')
      assert.equal(await moving(), false)
      await page.goForward()
      await selected('boo-crew')
      assert.equal(await moving(), false)
      // Copy the URL alone, without history.state.
      const fresh = await browser.newPage()
      await fresh.goto(address)
      await fresh.locator('#faces [data-key="boo-crew"].chosen[aria-pressed=true]').waitFor({ timeout: 5000 })
      assert.match(await fresh.innerText(site.verify), /03/)
      await fresh.close()
    }
    assert.equal(await page.evaluate(() => history.state.other), 42)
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
    if (site.selected === 'rocket') await page.locator('[data-pr-panel="stamp"][data-key="rocket"]').waitFor()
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
    // Previously published pages saved positions. Old history entries should
    // still open to the right pairing when a client reloads the new page.
    await page.evaluate(postcard => {
      const state = postcard ? { stamp: 3, greeting: 2 } : { tv: { channel: 3, mode: 'comic', panel: 1 } }
      history.replaceState({ ...state, other: 42 }, '', location.pathname)
    }, site.selected === 'rocket')
    await page.reload()
    if (site.selected === 'rocket') {
      await page.waitForSelector('[data-pr-panel="stamp"][data-key="pond"]')
      assert.match(await page.innerText(site.verify), /birthday/i)
      await page.goto(url + '#rocket')
      await page.waitForSelector('[data-pr-panel="stamp"][data-key="rocket"]')
    } else {
      await page.waitForSelector('#faces [aria-pressed=true][data-key="reef-riff"]')
      assert.match(await page.innerText('#speech'), /drums floated away/)
      assert.equal(await page.evaluate(() => history.state.other), 42)
    }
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
