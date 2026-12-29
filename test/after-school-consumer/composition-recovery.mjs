// The Valley exposed a measurement that can keep a directory stuck after a resize.
import { chromium, firefox, webkit } from 'playwright'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = process.env.PLAYROOM_CONSUMER
  ? resolve(process.env.PLAYROOM_CONSUMER, 'node_modules/playroom-theme/dist')
  : fileURLToPath(new URL('../../dist/', import.meta.url))

const file = (name) => resolve(dist, name)
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    for (const guard of ['', ':not([data-arranged])']) {
      const page = await browser.newPage()
      await page.setContent(`
        <main data-playroom="bubblegum">
          <pr-composition class="pr-composition" data-layout="free" style="width:600px">
            <a class="pr-button pr-anchor" href="#one" style="--pr-x:25%;--pr-y:50%">House</a>
            <a class="pr-button pr-anchor" href="#two" style="--pr-x:75%;--pr-y:50%">Tent</a>
          </pr-composition>
        </main>
      `)
      for (const name of ['playroom.css', 'composition.css', 'elements.css']) {
        await page.addStyleTag({ path: file(name) })
      }
      await page.addStyleTag({ content: '[data-fallback]' + guard + ' > a { width:100% }' })
      await page.addScriptTag({ path: file('elements.js') })
      await page.waitForFunction(() => !!document.querySelector('pr-composition').controller)
      const states = await page.evaluate(async () => {
        const layout = document.querySelector('pr-composition')
        const first = layout.firstElementChild
        first.focus()
        const states = []
        for (const width of [600, 300, 600]) {
          layout.style.width = width + 'px'
          for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
          states.push(document.activeElement === first ? layout.dataset.fallback || 'arranged' : 'blur')
        }
        return states.join(' → ')
      })
      console.log(engine.name(), guard || 'unguarded', states)
      if (states !== 'arranged → width → arranged') process.exitCode = 1
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
