import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const theme = process.env.PLAYROOM_CONSUMER &&
  pathToFileURL(resolve(process.env.PLAYROOM_CONSUMER, 'node_modules/playroom-theme') + '/')
const live = await exampleServer(theme)
const engines = process.argv.includes('--chromium') ? [chromium]
  : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]
const titles = { budapest: 'A Change of Crown', prague: 'Out of Office', warsaw: 'The Golden Shrimp' }

async function exercise(engine) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    page.setDefaultTimeout(6000)
    const errors = []
    page.on('pageerror', err => errors.push(err.message))
    // Exercise click ordering without outputting audio on the host.
    await page.addInitScript(() => {
      window.cues = []
      HTMLAudioElement.prototype.play = async function () { cues.push(this.src) }
      HTMLAudioElement.prototype.pause = () => cues.push('pause')
    })
    await page.goto(live.base + 'adventures/lady-international/')
    await page.waitForSelector('#floor .pr-hit')
    await page.evaluate(() => document.fonts.ready)
    const initial = page.viewportSize()
    for (const [width,height] of [[375,740], [320,568]]) {
      await page.setViewportSize({width,height})
      // Wider fallback fonts can push the hints button past the viewport.
      // Check the toolbar itself, even when the page margin hides the defect.
      const fits = await page.locator('.mast .utilities').evaluate(async controls => {
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
        const doc = document.documentElement
        const bounds = controls.closest('.mast').getBoundingClientRect()
        return doc.scrollWidth <= doc.clientWidth + 1 && controls.scrollWidth <= controls.clientWidth + 1 &&
          [...controls.querySelectorAll('button:not([hidden])')].every(button => {
            const rect = button.getBoundingClientRect()
            return rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1
          })
      })
      assert.ok(fits, engine.name() + ' office controls exceed the header at ' + width)
    }
    await page.setViewportSize(initial)
    const enter = selector => page.press(selector, 'Enter')
    const check = async (id, count) => {
      assert.equal(await page.locator('dialog[open]').getAttribute('id'), 'file')
      assert.equal(await page.getByRole('dialog', { name: titles[id] }).count(), 1)
      assert.equal(await page.textContent('#ledger'), count + ' of 3 files opened')
      assert.equal(await page.locator('#directory [data-pr-discovered]').count(), count)
      assert.equal(await page.locator('#trips [data-pr-discovered]').count(), count)
      assert.equal(await page.locator('#trips [aria-current=true]').getAttribute('data-pr-discovery'), id)
      assert.equal(await page.getAttribute('#download', 'href'), 'films/' + id + '.mp4')
      assert.equal(await page.locator('#stills:visible img[src*="' + id + '-"]').count(), 3)
      assert.ok(await page.isVisible('#memo'))
      assert.ok(await page.isHidden('#paper'))
    }

    const safe = '#directory [data-key=budapest]'
    await enter(safe)
    await check('budapest', 1)
    assert.match(await page.evaluate(() => cues.at(-1)), /^data:audio/)
    await enter('button[data-key=witness]')
    assert.ok(await page.isVisible('#paper'))
    await enter('#next')
    await check('prague', 2)
    assert.ok(await page.isVisible('#film-title:focus'))
    assert.equal(await page.textContent('#next'), 'Next · Warsaw →')
    assert.match(await page.evaluate(() => cues.at(-1)), /^data:audio/)
    await enter('#file [data-pr-sound]')
    assert.equal(await page.getAttribute('#office [data-pr-sound]', 'aria-pressed'), 'false')
    assert.ok(await page.locator('#movie').evaluate(video => video.muted))
    await enter('#file [data-pr-open=archive]')
    assert.match(await page.textContent('#trips [aria-current=true]'), /Prague • Opened/)
    await enter('#trips [data-pr-discovery=budapest]')
    await check('budapest', 2)
    assert.ok(await page.isVisible('#next[data-pr-discovered]'))
    await page.keyboard.press('Escape')
    await page.waitForSelector(safe + ':focus')
    await page.click('#floor .pr-hit[data-key=warsaw]')
    await check('warsaw', 3)
    await page.setViewportSize({ width: 320, height: 710 })
    await enter('#next')
    await check('budapest', 3)
    assert.ok(await page.locator('#file').evaluate(node => node.scrollWidth <= node.clientWidth))
    assert.equal(await page.evaluate(() => cues.at(-1)), 'pause')

    // Simulate a blocked film followed by a missing decoder. No H.264 support required.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.reload()
    await page.waitForSelector('#floor .pr-hit')
    assert.equal(await page.getAttribute('#office [data-pr-sound]', 'aria-pressed'), 'false')
    await page.evaluate(() => {
      window.films = []
      HTMLVideoElement.prototype.play = async function () {
        films.push(this.getAttribute('src'))
        throw new DOMException('Test playback failure', films.length === 1 ? 'NotAllowedError' : 'NotSupportedError')
      }
    })
    await enter('#directory [data-key=map]')
    await enter('#trips [data-pr-discovery=prague]')
    assert.equal(await page.textContent('#again'), 'Play')
    await enter('#next')
    await check('warsaw', 2)
    assert.equal(await page.textContent('#clock'), 'Film unavailable • Stills')
    assert.deepEqual(await page.evaluate(() => films), ['films/prague.mp4', 'films/warsaw.mp4'])
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'Lady International office, archive, Next, focus, case identity, cues and playback fallback passed')
  } finally {
    await browser.close()
  }
}

try {
  for (const engine of engines) await exercise(engine)
} finally {
  live.server.close()
}
