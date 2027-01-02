import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'

// At both ends of a sweep the animated drawing must match the resting
// drawing. Hold the sky, tyre and monitor animations still for this comparison.
async function checkHatches(page) {
  const still = await page.addStyleTag({ content: '.paper *, .cloudbank { animation: none !important }' })
  await page.evaluate(() => document.fonts.ready)
  const tree = page.locator('.paper')
  const shot = () => tree.screenshot({ animations: 'allow' })
  const exterior = await shot()
  // The split leaves must meet along one seam. A shared strip of artwork
  // makes the two outlines cross just after opening and just before closing.
  const seams = await tree.evaluate(svg => ['command', 'hangar'].map(name => {
    const [a, b] = [0, 1].map(i => svg.querySelector('#' + name + '-' + i + ' path').getBBox())
    return name === 'command' ? a.x + a.width - b.x : a.y + a.height - b.y
  }))
  assert.deepEqual(seams, [0, 0], 'Split hatch clips meet without overlap')
  const begin = async (view) => {
    const leaves = await page.evaluate((view) => {
      document.querySelector('[data-view=' + view + ']').click()
      const transitions = document.querySelector('.paper').getAnimations({ subtree: true })
        .filter(a => a.transitionProperty === 'transform')
      for (const t of transitions) {
        t.pause()
        t.currentTime = t.effect.getTiming().delay
      }
      return transitions.length
    }, view)
    assert.equal(leaves, 8, 'All six hatches must move, with two split pairs')
  }
  const finish = () => tree.evaluate(el => el.getAnimations({ subtree: true }).forEach(a => a.finish()))
  await begin('inside')
  assert.ok(exterior.equals(await shot()), 'No duplicate outlines on the first opening frame')
  await finish()
  const interior = await shot()
  assert.ok(!interior.equals(exterior), 'Cutaway must reveal the rooms')
  await begin('outside')
  assert.ok(interior.equals(await shot()), 'No jumps when the shutters start returning')
  await finish()
  assert.ok(exterior.equals(await shot()), 'Closed shutters restore the same drawing')
  await still.evaluate(style => style.remove())
}

// The rest of the Pages suite runs with reduced motion. Exercise the actual
// departure and reveal here, including a document slower than the old reset.
export async function treehouse(browser, site) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'no-preference',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const base = new URL('after-school/sector-v/', site)
  try {
    await page.goto(new URL('index.html', base).href)
    await page.waitForSelector('html.online')
    assert.ok(await page.evaluate(() => !document.activeElement.matches('.enter-pin,.enter-room')),
      'A fresh visit must not claim the keyboard')
    await checkHatches(page)
    await page.locator('#pins [data-key=command]').click()
    const enter = page.locator('.enter-pin')
    await enter.press('Enter')
    await page.waitForSelector('html.diving')
    assert.ok(await page.evaluate(() => document.activeElement.matches('dialog[data-pr-travel] button')),
      'Cancel is available as soon as the camera starts')
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('dialog[data-pr-travel][open], html.diving').count(), 0)
    assert.ok(await enter.isVisible(), 'Escape should keep the selected room open')
    assert.ok(await enter.evaluate(el => el === document.activeElement), 'Escape restores the actual picture link')
    // A keyboard user may retry the instant focus returns. The old departure
    // must not uncover the scene or close the new trip's modal.
    await enter.press('Enter')
    await page.waitForSelector('dialog[data-pr-travel="leaving"][open]')
    await enter.evaluate(el => el.addEventListener('focus', () => el.click(), {once:true}))
    await page.keyboard.press('Escape')
    assert.ok(await page.evaluate(() =>
      document.activeElement.matches('dialog[data-pr-travel="leaving"][open] button')),
      'The retry owns the cover and Cancel')
    await page.keyboard.press('Escape')
    assert.ok(await enter.evaluate(el => el === document.activeElement))

    const room = new URL('command.html', base).href
    // A pending navigation blocks automation in some engines. Sample the
    // outgoing document itself and inspect the results from its successor.
    await page.evaluate(() => {
      const [top, bottom] = document.querySelectorAll('.transit > div')
      const opaque = () => ['.passage','.transit'].every(sel => +getComputedStyle(document.querySelector(sel)).opacity === 1)
      // A requestAnimationFrame loop stops on navigation. Check the actual
      // outgoing handoff too, after Playroom has handled pagehide.
      addEventListener('pagehide', () => {
        const a = top.getBoundingClientRect()
        const b = bottom.getBoundingClientRect()
        sessionStorage.setItem('test.handoff', String(
          top.closest('dialog').open && opaque() && a.top <= 0 && a.bottom >= b.top && b.bottom >= innerHeight
        ))
      }, { once:true })
      let sealed = false
      function watch() {
        const a = top.getBoundingClientRect()
        const b = bottom.getBoundingClientRect()
        const covered = opaque() && a.top <= 0 && a.bottom >= b.top && b.bottom >= innerHeight
        if (!sealed && covered) {
          sealed = true
          sessionStorage.setItem('test.covered', 'yes')
        }
        if (sealed && !covered) sessionStorage.setItem('test.flash', 'yes')
        else requestAnimationFrame(watch)
      }
      watch()
    })
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        const [top, bottom] = document.querySelectorAll('.transit > div')
        const a = top.getBoundingClientRect()
        const b = bottom.getBoundingClientRect()
        window.startsCovered = a.top <= 0 && a.bottom >= b.top && b.bottom >= innerHeight
      })
    })
    await page.route(
      room,
      async (route) => {
        await wait(2900)
        await route.continue()
      },
      { times: 1 }
    )
    await enter.press('Enter')
    await page.waitForURL(room)
    const result = await page.evaluate(() =>
      ['test.covered', 'test.flash'].map((key) => sessionStorage.getItem(key))
    )
    assert.deepEqual(result, ['yes', null], 'Keep both panels closed while the room loads')
    assert.equal(await page.evaluate(() => sessionStorage.getItem('test.handoff')), 'true',
      'A covered departure must stay covered through pagehide')
    assert.ok(await page.evaluate(() => window.startsCovered), 'Reveal only after the room is ready')
    await page.waitForSelector('.transit', { state: 'hidden' })
    await page.locator('#name').waitFor()
    await page.goBack()
    await enter.waitFor()
    await page.waitForFunction(() => document.activeElement.matches('.enter-pin'), null, { timeout: 2500 })
    assert.ok(!await page.evaluate(() => sessionStorage.getItem('sv.arrival.return:' + location.pathname)), 'Back consumes its one-use marker')
    assert.equal(new URL(page.url()).searchParams.get('room'), 'command')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForSelector('html.still')
    await enter.press('Enter')
    await page.waitForURL(room)
    assert.equal(await page.evaluate(() => window.startsCovered), false)
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
}
