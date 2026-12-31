// Project text stays in JSON. The downloaded test runs without the editor.
window.rehearsalExport = function ({ title, width, height, steps, project }) {
  const links = new Map((project?.destinations || [])
    .filter(stop => stop.kind === 'link').map(stop => [stop.id, stop.href]))
  const journey = { title, width, height, steps: [] }
  for (const step of steps) {
    const external = links.get(step.type === 'sign' ? step.destination : step.id)
    journey.steps.push(external ? { ...step, external } : step)
    if (external) break
  }

  async function rehearse({ page }) {
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.setViewportSize({ width: journey.width, height: journey.height })
    await page.goto(process.env.PLAYROOM_URL || sceneURL.href)
    await page.locator('#drawing[data-arranged]').waitFor()
    const room = page.locator('[data-pr-room]:not([hidden])')
    const modal = page.locator('dialog[open]')
    const directory = page.locator('[data-pr-directory]')
    const dial = page.locator('input[type=range]')
    const escape = value => page.evaluate(value => CSS.escape(value), value)
    const settle = () => page.evaluate(() => new Promise(done =>
      requestAnimationFrame(() => requestAnimationFrame(() => done()))))
    let opener, dialogId

    async function inspect() {
      return page.evaluate(() => {
        const current = document.querySelector('[data-pr-room]:not([hidden])')
        const dialog = document.querySelector('dialog[open]')
        const notice = document.querySelector('#destination')
        const progress = document.querySelector('output')
        const surfaces = [document.documentElement, current, dialog, notice, document.querySelector('[data-pr-directory]')]
        return {
          room: current?.id || '',
          dialog: dialog?.id || '',
          count: parseInt(progress?.textContent, 10) || 0,
          earned: progress?.dataset.prFound || '',
          notice: notice.hidden ? '' : notice.textContent,
          overflow: Math.max(0, ...surfaces.filter(Boolean).map(el => el.scrollWidth - el.clientWidth)),
        }
      })
    }

    async function activate(control, step) {
      if (step.after.dialog) {
        opener = control
        dialogId = step.after.dialog
      }
      if (step.method === 'keyboard') await control.press(step.keypress === 'Space' ? 'Space' : 'Enter')
      else await control.click()
    }

    async function checkReturn() {
      // Native restoration can run before the dialog's close listeners.
      await settle()
      // A layout change can replace a sign. Prefer the same control by key,
      // then the selected sign or the matching directory entry if it vanished.
      const message = 'Return focus after closing ' + dialogId
      if (opener && await opener.isVisible() && await opener.isEnabled()) {
        await expect(opener, message).toBeFocused()
        return
      }
      const selected = page.locator('#drawing button[aria-pressed="true"]')
      const fallback = directory.locator('[data-pr-go="' + await escape(dialogId) + '"]')
      await expect(selected.or(fallback).and(page.locator(':focus')), message).toBeVisible()
    }

    for (const step of journey.steps) {
      await test.step(step.label || step.type, async () => {
        if (step.external) {
          // A rehearsal ends at the outgoing link. Stay on the exported site.
          if (step.type === 'sign') {
            const sign = page.locator('#drawing button[data-key="' + await escape(step.key) + '"]')
            await expect(sign).toHaveAttribute('data-destination', step.destination)
          }
          const scope = step.type === 'room' ? room : directory
          expect(await scope.locator('a').evaluateAll(links => links.map(a => a.getAttribute('href'))))
            .toContain(step.external)
          return
        }
        switch (step.type) {
          case 'sign': {
            const sign = page.locator('#drawing button[data-key="' + await escape(step.key) + '"]')
            await activate(sign, step)
            break
          }
          case 'directory':
          case 'room': {
            const scope = step.type === 'directory' ? directory : room
            const link = scope.locator('[data-pr-go="' + await escape(step.id) + '"]')
            await activate(link, step)
            break
          }
          case 'close': await activate(modal.locator('[data-pr-close]'), step); break
          case 'escape': await page.keyboard.press('Escape'); break
          case 'resize':
            await page.setViewportSize({ width: step.width, height: step.height })
            await settle()
            break
          case 'dial':
            if (step.method === 'keyboard' && step.keypress) await dial.press(step.keypress)
            else await dial.fill(String(step.value))
            await expect(dial).toHaveValue(String(step.value))
            break
          default: throw Error('Unrecognized action ' + step.type)
        }
        await expect.poll(inspect).toMatchObject({ ...step.after, overflow: 0 })
        if (step.after.dialog) await expect(modal.locator('[data-pr-close]')).toBeFocused()
        if (step.type === 'escape' || step.type === 'close') await checkReturn()
      })
    }
    expect(errors).toEqual([])
  }
  return [
    '// Save Offline HTML as scene.html here, or set PLAYROOM_URL to the served HTML or Astro site.',
    '// npm install -D playwright  &&  npx playwright install chromium',
    '// npx playwright test',
    "import { test, expect } from 'playwright/test'",
    '',
    'const journey = ' + JSON.stringify(journey, null, 2),
    '',
    "const sceneURL = new URL('./scene.html', import.meta.url)",
    rehearse.toString(),
    '',
    'test(journey.title, rehearse)',
    '',
  ].join('\n')
}
