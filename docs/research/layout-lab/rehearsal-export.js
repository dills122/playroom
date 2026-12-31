// Save executable steps alongside the standalone HTML export. Project text is
// data only, including user-supplied sign labels and destination identifiers.
window.rehearsalExport = function ({ title, width, height, steps, project }) {
  const external = new Map((project?.destinations || []).filter(d => d.kind === 'link').map(d => [d.id, d.href]))
  const journey = { title, width, height, steps: steps.map(step => {
    const url = external.get(step.id) || (step.type === 'sign' && [...external.values()]
      .find(href => step.after?.notice?.endsWith('This web page opens at ' + href)))
    return url ? { ...step, external: url } : step
  }) }

  async function rehearse({ page }) {
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.setViewportSize({ width: journey.width, height: journey.height })
    await page.goto(process.env.PLAYROOM_URL || sceneURL.href)
    await page.locator('#drawing[data-arranged]').waitFor()
    const room = page.locator('[data-pr-room]:not([hidden])')
    const modal = page.locator('dialog[open]')
    const directory = page.locator('#map')
    const dial = page.locator('input[type=range]')
    async function inspect() {
      return page.evaluate(() => {
        const current = document.querySelector('[data-pr-room]:not([hidden])')
        const dialog = document.querySelector('dialog[open]')
        const notice = document.querySelector('#destination')
        const surfaces = [document.documentElement, current, dialog, notice, document.querySelector('#map')]
        return {
          room: current?.id || '',
          dialog: dialog?.id || '',
          count: parseInt(document.querySelector('output').textContent, 10) || 0,
          notice: notice.hidden ? '' : notice.textContent,
          overflow: Math.max(0, ...surfaces.filter(Boolean).map(el => el.scrollWidth - el.clientWidth)),
        }
      })
    }
    for (const step of journey.steps) {
      await test.step(step.label || step.type, async () => {
        if (step.external) {
          // Rehearsal simulates external travel. Stop at the boundary of our site.
          await expect(directory.locator('a').evaluateAll(links => links.map(a => a.getAttribute('href'))))
            .toContain(step.external)
          return
        }
        switch (step.type) {
          case 'sign': {
            const key = await page.evaluate(key => CSS.escape(key), step.key)
            await page.locator('#drawing button[data-key="' + key + '"]').click()
            break
          }
          case 'directory':
          case 'room': {
            const scope = step.type === 'directory' ? directory : room
            const id = await page.evaluate(id => CSS.escape(id), step.id)
            await scope.locator('[data-pr-go="' + id + '"]').click()
            break
          }
          case 'close': await modal.locator('[data-pr-close]').click(); break
          case 'escape': await page.keyboard.press('Escape'); break
          case 'resize':
            await page.setViewportSize({ width: step.width, height: step.height })
            await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))))
            break
          case 'dial':
            await dial.fill(String(step.value))
            await expect(dial).toHaveValue(String(step.value))
            break
          default: throw Error('Unrecognized action ' + step.type)
        }
        await expect.poll(inspect).toMatchObject({ ...step.after, overflow: 0 })
        if (step.after.dialog) await expect(modal.locator('[data-pr-close]')).toBeFocused()
        expect(errors).toEqual([])
      })
      if (step.external) break
    }
  }
  return [
    '// Save your downloaded HTML beside this file as scene.html or set PLAYROOM_URL.',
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
