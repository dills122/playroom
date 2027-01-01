// FFFBI and Saturday TV both found an ending label that survives a new binding.
// Each case uses one button and the built runtime, no site code.
import { chromium, firefox, webkit } from 'playwright'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = process.env.PLAYROOM_CONSUMER
  ? resolve(process.env.PLAYROOM_CONSUMER, 'node_modules/playroom-theme/dist')
  : fileURLToPath(new URL('../../dist/', import.meta.url))

const runtime = resolve(dist, 'elements.js')
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage()
    await page.addScriptTag({ path: runtime })
    for (const action of ['refresh', 'reconnect']) {
      for (const illustrated of [false, true]) {
        const result = await page.evaluate(async ({ action, illustrated }) => {
          const host = document.createElement('pr-sequence')
          const next = document.createElement('button')
          next.innerHTML = illustrated
            ? '<svg aria-hidden="true"></svg><span data-pr-label>Next desk</span>'
            : 'Next desk'
          const icon = next.querySelector('svg')
          host.append(next)
          host.options = {
            items: ['First', 'Second', 'Third'],
            next,
            last: 'Final report',
            end: 'wrap',
            initial: 0,
          }
          const attach = async () => {
            const ready = new Promise((resolve, reject) => {
              const timer = setTimeout(() => reject(new Error('No pr-ready')), 3000)
              host.addEventListener('pr-ready', () => { clearTimeout(timer); resolve() }, { once: true })
            })
            document.body.append(host)
            await ready
          }
          await attach()
          host.controller.select(2)
          host.controller.select(0)
          const ordinary = next.textContent
          host.controller.select(2)
          if (action === 'refresh') host.refresh()
          else {
            host.remove()
            // Moving keeps the controller. Wait for the removal, so this binds again.
            await null
            await attach()
          }
          host.controller.select(0)
          const rebound = next.textContent
          next.click()
          const index = host.controller.index
          const intact = icon === next.querySelector('svg')
          host.remove()
          return { ordinary, rebound, index, intact }
        }, { action, illustrated })
        console.log(engine.name(), action, illustrated ? 'icon' : 'plain', JSON.stringify(result))
        if (result.ordinary !== 'Next desk' || result.rebound !== 'Next desk' ||
            result.index !== 1 || !result.intact) process.exitCode = 1
      }
    }
  } finally {
    await browser.close()
  }
}
