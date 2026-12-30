import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const theme = process.env.PLAYROOM_CONSUMER &&
  pathToFileURL(resolve(process.env.PLAYROOM_CONSUMER, 'node_modules/playroom-theme') + '/')
const live = await exampleServer(theme)

async function exercise(engine) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage({ reducedMotion: 'no-preference' })
    page.setDefaultTimeout(6000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/sound.html', route => route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><script src="dist/sound.js"></script>
        <main>
          <button data-pr-sound id="toggle"><span>Sound</span></button>
          <button id="tap" data-pr-cue="tap">Tap</button>
          <dialog>
            <button data-pr-sound id="mirror">Sound</button>
            <video controls></video>
          </dialog>
        </main><button data-pr-sound id="other">Other</button>`
    }))
    await page.goto(live.base + 'sound.html')

    // Native controls, dialog events and the media query are real. Stub the two
    // playback endpoints to exercise policy errors without producing any sound.
    await page.evaluate(() => {
      window.movie = document.querySelector('video')
      window.dialog = document.querySelector('dialog')
      window.root = document.querySelector('main')
      window.events = []
      window.Audio = class {
        constructor() { window.channel = this }
        pause() { this.paused = true }
        play() {
          if (this.src === 'bad') return Promise.reject(new Error('No codec'))
          this.paused = false
          events.push(this.src)
          return Promise.resolve()
        }
      }
      movie.pause = () => { movie.stopped = true }
      movie.play = () => {
        movie.stopped = false
        if (movie.result === 'later') return new Promise((_, reject) => { window.fail = reject })
        if (movie.result) return Promise.reject(new DOMException('Denied', movie.result))
        return Promise.resolve()
      }
      window.life = new AbortController()
      window.settings = {
        media: movie, preference: 'test-sound', signal: life.signal,
        effects: { tap: 'tap.mp3', ring: 'ring.mp3', missing: 'bad' },
        onChange: enabled => events.push(enabled),
        onMotionChange: motion => events.push(motion ? 'reduced' : 'normal')
      }
      window.audio = Playroom.sound(root, settings)
    })
    assert.deepEqual(await page.evaluate(() => events), [true])
    await page.click('#other')
    await page.click('#tap')
    assert.deepEqual(await page.evaluate(() => events), [true, 'tap.mp3'])
    await page.click('#toggle span')
    assert.deepEqual(await page.evaluate(async () => [
      movie.muted, channel.paused, audio.enabled, await audio.cue('ring'),
      localStorage.getItem('test-sound'), document.getElementById('mirror').getAttribute('aria-pressed'),
    ]), [true, true, false, false, 'off', 'false'])

    // Rebinding must leave only one active listener and restore stored mute.
    await page.evaluate(() => {
      audio.destroy()
      movie.muted = false
      window.audio = Playroom.sound(root, settings)
      dialog.showModal()
    })
    assert.equal(await page.evaluate(() => movie.muted), true)
    await page.click('#mirror')
    assert.equal(await page.getAttribute('#toggle', 'aria-pressed'), 'true')
    assert.equal(await page.evaluate(() => localStorage.getItem('test-sound')), 'on')
    await page.evaluate(async () => {
      await audio.cue('tap')
      movie.volume = 0.4
    })
    await page.waitForFunction(() => channel.volume === movie.volume)
    await page.evaluate(() => { movie.volume = 0 })
    await page.waitForFunction(() => !audio.enabled)
    await page.click('#mirror')
    assert.ok(await page.evaluate(() => movie.volume > 0 && !movie.muted))
    await page.evaluate(() => { movie.muted = true })
    await page.waitForFunction(() => !audio.enabled)
    await page.click('#mirror')
    assert.deepEqual(await page.evaluate(async () => [
      await audio.cue('toString'), await audio.cue('missing'), await audio.cue('ring'), channel.src,
    ]), [false, false, true, 'ring.mp3'])

    assert.deepEqual(await page.evaluate(async () => {
      const results = []
      for (const value of ['NotAllowedError', 'NotSupportedError', 'AbortError', null]) {
        movie.result = value
        results.push(await audio.playMedia())
      }
      movie.result = 'later'
      const old = audio.playMedia()
      movie.result = null
      await audio.playMedia()
      fail(new DOMException('Old film', 'NotSupportedError'))
      return [...results, await old]
    }), ['blocked', 'unavailable', 'cancelled', 'playing', 'cancelled'])

    await page.emulateMedia({ reducedMotion:'reduce' })
    await page.waitForFunction(() => events.includes('reduced'))
    assert.deepEqual(await page.evaluate(async () => [
      movie.stopped, audio.reducedMotion, await audio.playMedia(), await audio.playMedia({ force: true })
    ]), [true, true, 'stills', 'playing'])
    await page.evaluate(() => dialog.close())
    await page.waitForFunction(() => channel.paused && movie.stopped)
    await page.emulateMedia({ reducedMotion:'no-preference' })
    await page.waitForFunction(() => events.includes('normal'))
    assert.equal(await page.evaluate(() => movie.stopped), true)

    assert.deepEqual(await page.evaluate(async () => {
      dialog.showModal()
      dialog.close()
      dialog.showModal()
      const closed = new Promise(resolve => dialog.addEventListener('close', resolve, { once:true }))
      await audio.playMedia()
      await closed
      const reopened = !movie.stopped
      await audio.cue('tap')
      Object.defineProperty(document, 'hidden', { value: true, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
      return [reopened, movie.stopped, channel.paused, await audio.cue('tap'), await audio.playMedia()]
    }), [true, true, true, false, 'cancelled'])
    assert.deepEqual(await page.evaluate(async () => {
      delete document.hidden
      await audio.playMedia()
      await audio.cue('tap')
      life.abort()
      document.getElementById('mirror').click()
      return [movie.stopped, channel.paused, audio.enabled, await audio.cue('tap'), await audio.playMedia()]
    }), [true, true, true, false, 'cancelled'])
    assert.deepEqual(await page.evaluate(async () => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('Private storage') } })
      const silent = Playroom.sound(root, { preference: 'nothing', enabled:false })
      silent.setEnabled(true)
      const results = [silent.enabled, await silent.cue('missing'), await silent.playMedia()]
      silent.destroy()
      return results
    }), [true, false, 'unavailable'])
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'Sound cues, native controls, motion, blocked playback and cleanup passed')
  } finally {
    await browser.close()
  }
}

try {
  const engines = process.argv.includes('--chromium') ? [chromium]
    : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]
  for (const engine of engines) await exercise(engine)
} finally {
  live.server.close()
}
