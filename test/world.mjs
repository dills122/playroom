import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const tmp = mkdtempSync(join(tmpdir(), 'worlds-'))
const browser = await chromium.launch(),
  errors = []
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1280, height: 850 },
    reducedMotion: 'reduce',
  })
  page.on('pageerror', (err) => {
    console.error(err)
    errors.push(err.message)
  })
  page.setDefaultTimeout(5500)
  const click = (s) => page.locator(s).first().click()
  const open = async (file) => {
    await page.goto(pathToFileURL(file).href)
    await page.evaluate(async () => {
      await document.fonts.ready
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
    })
  }
  const pad = (i) => page.locator('#stage .pr-anchor').nth(i).click()
  for (const name of ['switchboard', 'deepsea', 'clockwork']) {
    await open('adventures/' + name + '/index.html')
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [844, 390],
      [768, 1024],
      [1280, 850],
    ]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(async () => {
        for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
      })
      const result = await page.evaluate(() => {
        const buttons = [...document.querySelectorAll('#stage .pr-anchor')]
        return [
          document.getElementById('stage').dataset.fallback || '',
          document.documentElement.scrollWidth <= innerWidth + 1,
          buttons.every((b) => {
            const r = b.getBoundingClientRect()
            return Math.min(r.width, r.height) >= 30 && r.left >= -1 && r.right <= innerWidth + 1
          }),
        ]
      })
      assert.deepEqual(result, ['', true, true], name + ' ' + width + ' ' + JSON.stringify(result))
    }
    await click('#pause')
    assert.equal(await page.getAttribute('#pause', 'aria-pressed'), 'true')
    if (name === 'switchboard') {
      await pad(0)
      assert.match(await page.innerText('#message'), /Oops/)
      for (const i of [2, 6, 1, 7, 3, 0, 5, 4]) await pad(i)
      assert.match(await page.innerText('#message'), /eight calls/)
      await click('#again')
      assert.match(await page.innerText('#score'), /0/)
    } else if (name === 'deepsea') {
      for (let i = 0; i < 3; i++) {
        await pad(i)
        await click('#record')
      }
      assert.match(await page.innerText('#read'), /complete/)
    } else {
      for (const [i, answer] of ['a', 'b', 'b', 'a'].entries()) {
        await pad(i)
        await click('#' + answer)
      }
      await page.reload()
      assert.match(await page.innerText('#msg'), /curator/)
      await click('#reset')
      assert.equal(await page.locator('#passport [data-earned]').count(), 0)
    }
    console.log('Completed', name)
  }
  await open('docs/research/layout-lab/index.html')
  // Deliberately put three controls in the same place. Preserve source order and focus.
  const proof = await page.evaluate(() => {
    const root = document.createElement('nav')
    root.style.cssText = 'position:fixed;top:0;left:0;width:420px'
    root.className = 'pr-composition'
    for (const k of ['high', 'low', 'pinned']) {
      const b = document.createElement('button')
      b.className = 'pr-anchor pr-button'
      b.dataset.key = b.textContent = k
      root.append(b)
    }
    document.body.append(root)
    const first = root.firstElementChild
    first.focus()
    const options = {
      threshold: 300,
      partial: true,
      wide: { kind: 'free', links: [{ priority: 10 }, { priority: 1 }, { pin: [80, 50] }] },
    }
    const board = Playroom.direction(root, options)
    const docked = board.report.docked
    const stayed = document.activeElement === first && root.children[1].dataset.key === 'low'
    options.wide.links[0].free = [18, 50]
    const returned = board.refresh().docked
    board.destroy()
    const clean = !root.hasAttribute('data-partial') && !root.querySelector('[data-docked]')
    root.remove()
    return { docked, stayed, returned, clean }
  })
  assert.deepEqual(proof, { docked: ['low'], stayed: true, returned: [], clean: true })
  await click('[data-tab=studio]')
  for (let i = 0; i < 10; i++) {
    await page.selectOption('#starter', String(i))
    await click('#plant')
    assert.equal((await page.locator('#links button').count()) > 0, true)
  }
  await page.selectOption('#starter', '0')
  await click('#plant')
  await click('#sketch')
  const r = await page.locator('#ink').boundingBox()
  await page.mouse.move(r.x + 0.12 * r.width, r.y + 0.2 * r.height)
  await page.mouse.down()
  await page.mouse.move(r.x + 0.9 * r.width, r.y + 0.8 * r.height, { steps: 20 })
  await page.mouse.up()
  await click('#trace')
  assert.ok((await page.locator('#ink circle').count()) > 8)
  await click('#endPath')
  await page.locator('#pathFile').setInputFiles({
    name: 'route.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg"><path d="M10 40C30 7 60 70 90 40"/><script>throw Error("import")</script></svg>'
    ),
  })
  await page.waitForFunction(() => document.getElementById('curve').getAttribute('d').length > 450)
  await click('#studio details:nth-of-type(3) summary')
  await click('#captureSize')
  await click('[data-tab=link]')
  await page.selectOption('#action', 'count')
  await page.fill('#actionText', 'Stars </script>')
  await click('#dockSign')
  await click('#export')
  await click('#checks summary')
  await click('#sizesTest')
  await page.waitForSelector('#heat button')
  assert.equal(await page.locator('#heat button').count(), 10)
  assert.match(await page.innerText('#heat'), /Landscape/)
  await click('#noArt')
  await click('#sweep')
  await page.waitForFunction(() => document.querySelectorAll('#heat button').length === 31)
  assert.match(await page.innerText('#heat'), /image/)
  await click('#noArt')
  await click('#heights')
  await page.waitForFunction(() => document.querySelectorAll('#heat button').length === 20)
  const [download] = await Promise.all([page.waitForEvent('download'), click('#zip')])
  const zip = join(tmp, 'scene.zip')
  await download.saveAs(zip)
  execFileSync('unzip', ['-q', zip, '-d', tmp])
  const project = join(tmp, 'playroom.scene.json')
  assert.equal(JSON.parse(readFileSync(project)).wide.nodes.length, 64)
  await open(join(tmp, 'index.html'))
  await click('#artboard button')
  assert.match(await page.innerText('output'), /Stars <\/script> × 1/)
  assert.ok(await page.locator('.pr-connection').count())
  assert.equal(await page.locator('img[src^="http"]').count(), 0)
  const docked = await page.evaluate(() => {
    const root = document.getElementById('artboard')
    return root.querySelector('[data-docked]')?.dataset.key
  })
  assert.equal(docked, 'sign1')
  await open('docs/research/layout-lab/index.html')
  await page.locator('#file').setInputFiles(project)
  await page.waitForSelector('#message:text("Draft opened")')
  await click('[data-tab=studio]')
  await click('#pen')
  const b = await page.locator('#ink').boundingBox()
  for (const [x, y] of [
    [0.1, 0.6],
    [0.25, 0.1],
    [0.75, 0.9],
    [0.9, 0.5],
  ])
    await page.mouse.click(b.x + x * b.width, b.y + y * b.height)
  await click('#endPath')
  assert.match(await page.getAttribute('#curve', 'd'), /C/)
  await page.waitForFunction(() =>
    document.getElementById('autosave').textContent.includes('Autosaved')
  )
  await page.reload()
  await click('[data-tab=studio]')
  await click('#recover')
  await page.waitForSelector('#message:text("Draft opened")')
  assert.match(await page.getAttribute('#curve', 'd'), /C/)
  assert.deepEqual(errors, [])
  console.log(
    'Studio drawing, SVG import, variants, stress checks, autosave and offline ZIP round-trip passed'
  )
} finally {
  await browser.close()
  rmSync(tmp, { recursive: true, force: true })
}
