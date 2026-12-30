// node test/lab62.mjs [chromium firefox webkit]
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const theme = process.env.PLAYROOM_THEME
const { server, base } = await exampleServer(theme && pathToFileURL(resolve(theme) + '/'))
const names = process.argv.slice(2)
try {
  for (const name of names.length ? names : ['chromium']) {
    const browser = await { chromium, firefox, webkit }[name].launch()
    try {
      await check(browser)
      console.log(name, 'Layout Lab 6.2 · scene links, variants, reachability, transitions, return, imports and offline journeys')
    } finally { await browser.close() }
  }
} finally { server.close() }

async function check(browser) {
  const page = await browser.newPage({viewport:{width:1260,height:920}, reducedMotion:'no-preference'})
  const errors = []
  page.setDefaultTimeout(6000)
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
  const $ = s => page.locator(s)
  const select = id => $('#film [data-scene="' + id + '"]').click()
  const set = async (id, value) => {
    await $(id).fill(value)
    await $(id).press('Tab')
  }
  const load = raw => $('#upload').setInputFiles({
    name:'map.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(raw)),
  })
  const download = async format => {
    const received = page.waitForEvent('download')
    await $('#' + format).click()
    return readFile(await (await received).path(), 'utf8')
  }
  const at = async (title, p = page) => {
    await p.waitForFunction(t => document.querySelector('.scene-title').textContent === t, title)
    await p.locator('.scene-cover').waitFor({state:'hidden'})
    assert.ok(await p.locator('.cove img').evaluate(i => i.complete && i.naturalWidth > 0))
  }

  await page.goto(base + 'docs/research/layout-lab/author.html')
  await page.evaluate(() => document.fonts.ready)
  await at('Lantern Cove')
  assert.equal(await $('#reach').textContent(), '3 of 3 reachable')
  assert.equal(await $('#to').inputValue(), 's2')
  await $('#try').click()
  await $('.read').press('Enter')
  await at('The lantern room')
  assert.ok(await $('#mapTitle:focus').count())
  await $('.read').press('Enter')
  await at('Moonlight Cove')
  await $('.back').press('Enter')
  await at('The lantern room')
  assert.ok(await $('.read:focus').count())
  assert.equal(await $('.read').textContent(), 'Visit Porthole')
  await $('.back').press('Enter')
  await at('Lantern Cove')
  assert.ok(await $('.back').isHidden())
  assert.equal(await $('.read').textContent(), 'Visit Lighthouse')
  await $('#try').click()

  // Observe actual animations in the editor, including a change of preference.
  await page.evaluate(() => {
    window.played = []
    const animate = Element.prototype.animate
    Element.prototype.animate = function (...args) {
      const cover = this.closest('.scene-cover')
      if (cover) window.played.push([cover.dataset.effect, args[1].direction])
      return animate.apply(this, args)
    }
  })
  await $('#duration').press('Home')
  for (const effect of ['fade','wipe','split','curtain']) {
    await $('#effect').selectOption(effect)
    await $('#rehearse').click()
    await $('.scene-cover').waitFor({ state:'hidden' })
    const played = await page.evaluate(() => window.played.splice(0))
    assert.deepEqual(played[0], [effect,'normal'])
    assert.deepEqual(played.at(-1), [effect,'reverse'])
  }
  await $('#duration').press('End')
  await $('#try').click()
  await $('.read').press('Enter')
  await $('.scene-cover').waitFor()
  await $('#try').press('Enter')
  await at('Lantern Cove')
  assert.ok(await $('#handles').isVisible())
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForFunction(() => document.getElementById('rehearse').disabled)
  await page.evaluate(() => { window.played = [] })
  await $('#follow').click()
  await at('The lantern room')
  await $('.back').click()
  await at('Lantern Cove')
  await $('#play').click()
  await $('.read').press('Enter')
  await at('The lantern room')
  assert.deepEqual(await page.evaluate(() => window.played), [])
  await $('#try').click()
  await $('#effect').selectOption('none')

  // No silent retargeting when a linked scene is deleted or replaced.
  await $('#deleteScene').click()
  assert.match(await $('#issues').textContent(), /Lighthouse needs a new destination/)
  assert.match(await $('#to option:checked').textContent(), /Missing scene/)
  await $('#export').click()
  assert.ok(await $('#html').isDisabled() && await $('#astro').isDisabled())
  const broken = JSON.parse(await download('json'))
  await page.keyboard.press('Escape')
  await $('#addScene').click()
  assert.equal(await $('#film [data-scene=s2]').count(), 0)
  assert.match(await $('#issues').textContent(), /No path/)
  await $('#undo').click()
  await $('#undo').click()
  assert.ok(await $('#issues').isHidden())
  await at('The lantern room')
  await load(broken)
  await $('#issues').waitFor()
  await $('#routes summary').click()
  await $('#routeList button.missing').first().click()
  assert.ok(await $('#to:focus').count())
  assert.equal(await $('#name').inputValue(), 'Lighthouse')
  await $('#to').selectOption('')
  assert.ok(await $('#story').isVisible())
  await select('s3')
  await $('#to').selectOption('s1')
  assert.ok(await $('#issues').isHidden())

  // Existing 6.1 projects get a single editable scene. Variants share geometry
  // and ordering, not text actions, destination links or pictures.
  await load({ format:'playroom-picture-map', version:1, title:'Old cove', art:'sample',
    regions:[{ kind:'target', label:'Bell', note:'Ring twice.', x:12, y:22, w:20, h:22 }] })
  await at('Old cove')
  assert.equal(await $('#film button').count(), 1)
  await $('#duration').press('End')
  await $('#effect').selectOption('none')
  const picture = await $('#art').screenshot()
  await $('#variant').click()
  await set('#title', 'After dark')
  await set('#note','Lights out.')
  await set('#x','28')
  await $('#replacement').setInputFiles({name:'night.png',mimeType:'image/png',buffer:picture})
  await page.waitForFunction(() => document.getElementById('art').src.startsWith('data:image/png'))
  await $('#name').fill('Ship bell')
  await select('s1')
  await at('Old cove')
  assert.equal(await $('#name').inputValue(),'Ship bell')
  assert.equal(await $('#x').inputValue(),'28')
  assert.equal(await $('#note').inputValue(),'Ring twice.')
  assert.match(await $('#art').getAttribute('src'), /^data:image\/svg/)
  assert.match(await $('#issues').textContent(), /No path to After dark/)
  await $('#to').selectOption('s2')
  assert.ok(await $('#issues').isHidden())
  await $('#addScene').click()
  await set('#title', 'Hatch </script> & "sails"')
  assert.equal(await $('#name').inputValue(), 'First stop')
  await $('#to').selectOption('s1')
  await $('#start').selectOption('s3')
  assert.equal(await $('#reach').textContent(),'3 of 3 reachable')
  await select('s2')
  await $('#export').click()
  const raw = JSON.parse(await download('json'))
  assert.equal(raw.pictures.length, 2)
  assert.equal(raw.active, 's2')
  assert.equal(raw.start, 's3')
  assert.equal(raw.version, 2)
  assert.equal(raw.scenes[0].layout, raw.scenes[1].layout)
  assert.notEqual(raw.scenes[0].layout, raw.scenes[2].layout)
  const astro = await download('astro')
  assert.match(astro, /import \{ coverEffect \} from 'playroom-theme\/effects'/)
  assert.doesNotMatch(astro, /Hatch <\/script>/)
  const html = await download('html')
  await page.keyboard.press('Escape')
  await $('#reset').click()
  await load(raw)
  await at('After dark')
  assert.equal(await $('#note').inputValue(),'Lights out.')
  assert.equal(await $('#start').inputValue(),'s3')
  assert.equal(await $('#duration').inputValue(),'700')
  assert.equal(await $('#effect').inputValue(),'none')
  await $('#export').click()
  assert.deepEqual(JSON.parse(await download('json')), raw)
  await page.keyboard.press('Escape')
  for (const mutate of [
    p => { p.scenes[1].regions[0].x = 42 },
    p => { p.scenes[0].regions[0].link = 'javascript:alert(1)' },
    p => { p.effect = 'typo' },
    p => { p.scenes[1].id = 's1' },
    p => { p.scenes[0].regions[0].id = 'bad-key' },
    p => { p.start = 's99' },
  ]) {
    const invalid = structuredClone(raw)
    mutate(invalid)
    await load(invalid)
    await $('#message').waitFor()
    await at('After dark')
    await select('s2')
  }
  for (const width of [768,390,320]) {
    await page.setViewportSize({width,height:780})
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  const visitor = await browser.newPage({offline:true, viewport:{width:360,height:760}})
  visitor.setDefaultTimeout(6000)
  visitor.on('pageerror', e => errors.push(e.message))
  await visitor.setContent(html)
  await at('Hatch </script> & "sails"', visitor)
  await visitor.locator('.read').click()
  await at('Old cove', visitor)
  await visitor.locator('.read').click()
  await at('After dark', visitor)
  await visitor.locator('.read').click()
  assert.match(await visitor.locator('.cove-note').innerText(), /Lights out/)
  await visitor.keyboard.press('Escape')
  await visitor.locator('.back').click()
  await at('Old cove', visitor)
  await visitor.locator('.back').click()
  await at('Hatch </script> & "sails"', visitor)
  assert.ok(await visitor.locator('.back').isHidden())
  assert.deepEqual(errors, [])
}
