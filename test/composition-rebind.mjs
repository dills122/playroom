// node test/composition-rebind.mjs [--firefox|--webkit]
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'

const engine = process.argv.includes('--webkit') ? webkit : process.argv.includes('--firefox') ? firefox : chromium
const file = (name) => fileURLToPath(new URL('../dist/' + name, import.meta.url))
const browser = await engine.launch()
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setContent(`
    <nav data-playroom="shelf" class="pr-composition" data-layout="free" style="width:600px;--pr-hub-size:10%">
      <a class="pr-button pr-anchor" href="#one" style="--pr-x:25%;--pr-y:50%">House</a>
      <a class="pr-button pr-anchor" href="#two" style="--pr-x:75%;--pr-y:50%">Tent</a>
    </nav>
    <style>[data-fallback] > a { width:100% }</style>
  `)
  for (const name of ['playroom.css', 'composition.css']) await page.addStyleTag({ path: file(name) })
  await page.addScriptTag({ path: file('composition.js') })
  const changes = await page.evaluate(async () => {
    const root = document.querySelector('nav')
    const [house, tent] = root.children
    house.focus()
    const changes = []
    const layout = Playroom.composition(root, { change: (reason) => changes.push(reason) })
    let writes = 0
    const observer = new MutationObserver(() => writes++)
    observer.observe(root, { attributeFilter: ['data-arranged', 'data-fallback'] })
    const settle = async () => {
      for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame)
    }
    async function check(reason) {
      await settle()
      if (root.dataset.fallback !== reason || root.hasAttribute('data-arranged') !== !reason)
        throw Error(`Expected ${reason || 'arranged'}, got ${root.dataset.fallback || 'arranged'}`)
      if (root.children[0] !== house || root.children[1] !== tent || document.activeElement !== house)
        throw Error('Lost link identity, order or focus')
      const before = writes
      await settle()
      if (writes !== before) throw Error('Composition kept measuring after settling')
    }
    await check()
    root.style.width = '300px'
    await check('width')
    root.style.width = '600px'
    await check()
    for (const [x, reason] of [['0%', 'edge'], ['25%', 'overlap'], ['75%', undefined]]) {
      tent.style.setProperty('--pr-x', x)
      layout.refresh()
      await check(reason)
    }

    const portrait = new Image(12, 12)
    house.prepend(portrait)
    await new Promise((resolve, reject) => {
      portrait.onerror = resolve
      portrait.onload = () => reject(Error('Expected a broken portrait'))
      portrait.src = 'data:image/png;base64,AAAA'
    })
    await check()
    const center = document.createElement('div')
    center.className = 'pr-center'
    const picture = portrait.cloneNode()
    center.append(picture, portrait.cloneNode())
    root.append(center)
    await check('image')
    await new Promise((resolve, reject) => {
      picture.onload = resolve
      picture.onerror = () => reject(Error('Expected the center to load'))
      picture.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"/>'
    })
    await check()
    observer.disconnect()
    layout.destroy()
    return changes
  })
  assert.deepEqual(changes, ['', 'width', '', 'edge', 'overlap', '', 'image', ''])
  assert.deepEqual(errors, [])
  console.log(engine.name(), 'Composition recovered with the same focused link and stable fallback states.')
} finally {
  await browser.close()
}
