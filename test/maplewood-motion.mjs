// Issue #37. An animation can create a scroll range for a single frame even on
// browsers with invisible overlay scrollbars. Compare it to the settled message.
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const pkg = process.env.PLAYROOM_CONSUMER
const live = await exampleServer(pkg && pathToFileURL(resolve(pkg, 'node_modules/playroom-theme') + '/'))
const failures = []
async function check(engine) {
  const browser = await engine.launch()
  const page = await browser.newPage({ reducedMotion: 'no-preference' })
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  try {
    await page.goto(live.base + 'adventures/maplewood/')
    await page.evaluate(() => document.fonts.ready)
    for (const [width, height, reduce] of [[1810,925], [375,740], [320,320], [390,720,true]]) {
      await page.setViewportSize({ width, height })
      await page.emulateMedia({ reducedMotion: reduce ? 'reduce' : 'no-preference' })
      for (let room = 0; room < 4; room++) {
        await page.locator('[data-room="'+room+'"]').press('Enter')
        for (const success of [false,true]) {
          const sample = await page.evaluate(correct => {
            const dialog = document.querySelector('#room')
            const message = dialog.querySelector('[role=status]')
            dialog.querySelector('#answers button' + (correct ? '[data-correct]' : ':not([data-correct])')).click()
            const animation = message.getAnimations()[0]
            const extent = () => [dialog.scrollWidth - dialog.clientWidth, dialog.scrollHeight - dialog.clientHeight,
              document.documentElement.scrollWidth - document.documentElement.clientWidth]
            const frames = []
            if (animation) {
              animation.pause()
              for (let i = 0; i <= 40; ++i) {
                animation.currentTime = animation.effect.getTiming().duration * i / 40
                frames.push(extent())
              }
              animation.finish()
            }
            const end = extent()
            return { motion: animation?.animationName, tone: message.dataset.tone, end,
              excess: end.map((n,i) => Math.max(0,...frames.map(frame => frame[i] - n))),
              overflow: getComputedStyle(dialog).overflowY }
          },success)
          assert.equal(sample.tone, success ? 'success' : 'hint')
          assert.equal(!!sample.motion, !reduce)
          if (!reduce) assert.equal(sample.motion, success ? 'pr-contained' : 'pr-contained-hint')
          assert.equal(sample.overflow, 'auto', 'Long questions must still scroll')
          if (sample.excess.some(n => n > 1) || sample.end[0] || sample.end[2])
            failures.push({engine:engine.name(),width,height,room,...sample})
        }
        await page.locator('#answers button').press('Enter')
        await page.locator('#room').waitFor({state:'hidden'})
      }
      assert.equal(await page.locator('#stars [data-earned]').count(), 4)
      await page.locator('#again').press('Enter')
    }
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'four rooms, hints, correct answers, motion and reduced motion checked')
  } finally { await browser.close() }
}
try {
  for (const engine of [chromium, firefox, webkit]) await check(engine)
  assert.equal(failures.length, 0, JSON.stringify(failures.slice(0,6)))
} finally { live.server.close() }
