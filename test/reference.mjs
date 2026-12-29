import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
const folders = []

await (async function run() {
  const b = await chromium.launch()
  try {
    const p = await b.newPage({
      viewport: { width: 1280, height: 874 },
      offline: true,
      reducedMotion: 'reduce',
    })
    const errors = []
    let active = ''
    p.on('pageerror', (e) => errors.push([active, e.message]))
    p.on('requestfailed', (r) => errors.push([active, r.url().slice(-90), r.failure().errorText]))
    p.setDefaultTimeout(6000)
    const guide = pathToFileURL('docs/components/index.html').href
    await p.goto(guide + '#select')
    await p.frameLocator('#example').locator('select').waitFor()
    const count = await p.evaluate(() => Object.keys(library).length)
    assert.equal(await p.locator('#catalog a').count(), count)

    assert.deepEqual(
      await p.evaluate(() => Object.keys(componentsByDemo).filter((id) => !library[id])),
      []
    )
    assert.deepEqual(
      await p.evaluate(() => Object.keys(workshopRecipes).filter((id) => !library[id])),
      []
    )
    const states = await p.evaluate(() =>
      Object.entries(library).flatMap(([id, e]) => (e.variants || ['']).map((style) => [id, style]))
    )
    const frame = p.frameLocator('#example')
    async function visit(id, style = '', suffix = '') {
      active = id + '/' + style
      const hash = '#' + id + '?style=' + encodeURIComponent(style) + suffix
      await p.evaluate(async (hash) => {
        const f = document.getElementById('example')
        if (location.hash !== hash) {
          const wait = new Promise((ok, fail) => {
            const timer = setTimeout(() => fail(Error('Preview did not load ' + hash)), 5000)
            f.addEventListener(
              'load',
              () => {
                clearTimeout(timer)
                ok()
              },
              { once: true }
            )
          })
          location.hash = hash
          await wait
        }
        await f.contentDocument.fonts.ready
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
      }, hash)
    }
    let checks = 0
    for (const width of [1180, 320]) {
      await p.setViewportSize({ width, height: 840 })
      for (const [id, style] of states) {
        await visit(id, style)
        const result = await p.evaluate(() => {
          const f = document.getElementById('example')
          const d = f.contentDocument
          const m = d.querySelector('main')
          const missing = [...m.querySelectorAll('button,select,input,a[href]')]
            .filter(
              (el) =>
                !el.closest('[hidden],dialog:not([open])') &&
                getComputedStyle(el).display !== 'none' &&
                !el.offsetWidth &&
                !el.offsetHeight
            )
            .map((el) => el.id || el.className)
          return [
            document.documentElement.scrollWidth - innerWidth,
            d.documentElement.scrollWidth - d.documentElement.clientWidth,
            missing.join(','),
            m.innerText.trim().length,
            m.children.length,
          ]
        })
        if (result[0] > 0 || result[1] > 1 || result[2] || !result[4])
          errors.push([width, active, result])
        checks++
      }
      console.log('Checked', width, checks, errors.slice(-14))
    }

    async function download(button) {
      const [download] = await Promise.all([p.waitForEvent('download'), p.click(button)])
      const folder = mkdtempSync(join(tmpdir(), 'playroom-kit-'))
      folders.push(folder)
      execFileSync('unzip', ['-qq', await download.path(), '-d', folder])
      return folder
    }
    async function checkKit(dir, selector) {
      const isolated = await b.newPage({ offline: true, viewport: { width: 650, height: 600 } })
      isolated.on('pageerror', (e) => errors.push(['starter', e.message]))
      isolated.on('requestfailed', (r) => errors.push(['starter', r.url()]))
      await isolated.goto(pathToFileURL(join(dir, 'index.html')).href)
      await isolated.evaluate(() => document.fonts.ready)
      const buttons = isolated.locator(selector)
      await buttons.first().waitFor({ timeout: 3500 })
      assert.equal(await buttons.count(), 3)
      for (const button of await buttons.all()) await button.click({ timeout: 2000 })
      assert.equal(
        await isolated.locator('#starCount,[data-route-status]').innerText(),
        'All connected!'
      )
      await isolated.close()
    }
    await p.setViewportSize({ width: 1180, height: 860 })
    await visit('spotlight', '', '&type=tailwind')
    await p.click('[data-code=css]')
    assert.match(await p.innerText('#output'), /@import "playroom-theme\/scene.css";/)
    await p.click('#finder summary')
    await p.fill('#markup', '<a class="pr-tile pr-ribbon pr-missing pr-spotlight-title">')
    assert.equal(await p.innerText('#foundCSS'), '@import "playroom-theme";\n@import "playroom-theme/collection.css";\n@import "playroom-theme/scene.css";')
    assert.match(await p.innerText('#found'), /pr-missing/)
    assert.match(
      await p.innerText('#found'),
      /Matched pr-tile, pr-ribbon \(collection\.css\), pr-spotlight-title \(scene\.css\)\./
    )
    await p.click('#finder summary')
    for (const [query, title] of [
      ['Heading', 'Card and heading'],
      ['button', 'Button'],
      ['pr-window', 'Window'],
    ]) {
      await p.fill('#find', query)
      assert.equal(await p.locator('#catalog a').first().innerText(), title)
      await p.press('#find', 'Enter')
      await p.waitForFunction((name) => document.querySelector('#title').textContent === name, title)
      assert.equal(await p.locator('#catalog a').count(), count)
    }
    for(const [q,id] of [['game card','tile'],['metadata','tile'],['game portal','spotlight'],['pr-spotlight-title','spotlight']]){
      await p.fill('#find',q)
      assert.ok(await p.locator('#catalog a[href^="#'+id+'"]').count(),q)
    }
    await p.fill('#find','')
    await visit('select', 'standard')
    await frame.locator('select').selectOption('Cedar Ridge')
    await p.selectOption('#variant', 'radio group')
    await frame.locator('input').last().check()
    await p.fill('#find', 'dropdown')
    assert.equal(await p.locator('#catalog a').first().innerText(), 'Select')
    await p.fill('#find', 'pr-object')
    await p.click('#catalog a')
    await frame.locator('#campArt').waitFor()
    for (const motion of ['float', 'wobble', 'pulse', 'swing']) {
      await visit('object', motion)
      const art = frame.locator('#campArt')
      const bounds = await art.boundingBox()
      assert.ok(bounds.width >= 230 && bounds.height >= 120)
      await art.click()
      assert.equal(await art.getAttribute('aria-pressed'), 'true')
      assert.equal(
        await frame.locator('[data-motion]').evaluate((el) => getComputedStyle(el).animationName),
        'none'
      )
    }
    await visit('orb', 'railroad', '&palette=garden&size=64')
    await p.reload()
    assert.equal(await p.inputValue('#variant'), 'railroad')
    assert.equal(await p.inputValue('#size'), '64')
    await frame.locator('#starPath[data-line="railroad"] .pr-connection').waitFor()
    await frame.locator('#starPath[data-line="railroad"] .pr-connection').waitFor()
    await p.selectOption('#variant', 'wire')
    await frame.locator('#starPath[data-line="wire"] .pr-connection').waitFor()
    await p.goBack()
    await p.waitForFunction(() => document.getElementById('variant').value === 'railroad')
    await frame.locator('#starPath[data-line="railroad"] .pr-connection').waitFor()
    await p.goForward()
    await p.waitForFunction(() => document.getElementById('variant').value === 'wire')
    await frame.locator('#starPath[data-line="wire"] .pr-connection').waitFor()
    await visit('orb', 'railroad', '&palette=garden&size=64&type=html')
    await checkKit(await download('#save'), '#starPath button')
    await p.click('[data-type=tailwind]')
    const tw = await download('#save')
    assert.equal(
      JSON.parse(readFileSync(join(tw, 'package.json'))).dependencies['playroom-theme'],
      JSON.parse(readFileSync('package.json')).version
    )
    assert.match(readFileSync(join(tw, 'input.css'), 'utf8'), /playroom-theme/)
    await checkKit(tw, '#starPath button')
    await p.click('#editRoute')
    await p.waitForSelector('#links .pr-orb')
    assert.equal(await p.locator('#links .pr-orb').count(), 3)
    assert.equal(await p.inputValue('#material'), 'railroad')
    assert.equal(await p.inputValue('#palette'), 'garden')
    assert.equal(
      await p
        .locator('#links .pr-orb')
        .first()
        .evaluate((e) => e.offsetWidth),
      64
    )
    await p.click('#export')
    await checkKit(await download('#zip'), '#artboard .pr-orb')
    await p.close()
    const gallery = await b.newPage({ offline: true })
    gallery.setDefaultTimeout(4000)
    await gallery.goto(pathToFileURL('gallery/index.html').href + '#clockwork?search=clockwork')
    await gallery.click('[data-width="844"]')
    await gallery.reload()
    assert.equal(await gallery.getAttribute('[data-width="844"]', 'aria-pressed'), 'true')
    await gallery.click('#inspect')
    await gallery.click('#partsList [href$="#object"]')
    await gallery.frameLocator('iframe').locator('#campArt').waitFor()
    await gallery.close()
    console.log(
      count +
        ' component guides, ' +
        states.length +
        ' states, gallery, history, Lab and offline ZIP checks passed'
    )

    if (errors.length) console.log('Problems', JSON.stringify(errors))
    assert.equal(errors.length, 0)
  } finally {
    await b.close()
    for (const folder of folders) rmSync(folder, { recursive: true, force: true })
  }
})()
