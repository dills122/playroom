import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium, firefox, webkit } from 'playwright'

const pkg = process.env.PLAYROOM_CONSUMER
  ? resolve(process.env.PLAYROOM_CONSUMER, 'node_modules/playroom-theme') : process.cwd()
const engines = process.argv.includes('--chromium') ? [chromium]
  : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]

for (const engine of engines) {
  const browser = await engine.launch()
  try {
    const p = await browser.newPage()
    p.setDefaultTimeout(4500)
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    await p.route('http://playroom.test/**', route => route.fulfill({
      contentType:'text/html', body:`<!doctype html><main data-pr-scope>
        <section id="home" data-pr-room>
          <pr-connected style="display:block;width:700px" id="map"></pr-connected>
          <output data-pr-progress="map">Ready</output>
          <button data-pr-open="file">Read file</button>
        </section>
        <section id="tower" data-pr-room>Upstairs</section>
        <dialog id="file"><button data-pr-close>Done</button></dialog>
      </main><aside>
        <button data-pr-open="reader" data-key="letter1">One</button>
        <button data-pr-open="reader" data-key="letter2" data-pr-discovery="two">Two</button>
        <pr-dialog id="reader"><dialog aria-label="Post"><button data-pr-close>Done</button></dialog></pr-dialog>
      </aside>`,
    }))
    await p.goto('http://playroom.test/')
    for (const name of ['elements','connected']) await p.addStyleTag({ path:resolve(pkg,'dist',name+'.css') })
    for (const name of ['worlds','dialogs','scene-links','scene-actions','elements'])
      await p.addScriptTag({ path:resolve(pkg,'dist',name+'.js') })

    await p.evaluate(() => {
      const sign = (key, x, destination, discovery) => ({
        type:'control', key, label:key, x, y:70, width:100, height:70, destination, discovery,
      })
      const project = { format:'playroom-connected', version:1, title:'Test', parameter:'Time', value:50,
        wide:{ width:600, height:150, layers:[sign('door',80,'file'),sign('safe',220,'file','gem'),
          sign('tower',360),sign('lift',500,'tower')] },
        tall:{ width:340, height:150, layers:[sign('door',90,'file'),sign('stairs',250,'tower','attic')] },
        destinations:[] }
      const map = document.querySelector('#map'), main = document.querySelector('main')
      const calls = [], marks = [], selected = []
      const onActivate = ({ id, key, discovery, opener }) => calls.push([id,key,discovery,opener?.dataset.key])
      const start = () => {
        const world = Playroom.worlds(main, { id:'qa', onActivate })
        const link = Playroom.bindScene(map, { project, world,
          onDiscover:key=>marks.push(key), onSelect:action=>selected.push(action.key) })
        return { world, link }
      }
      Playroom.bindDialogs(document.querySelector('aside'), { onActivate })
      window.site = { ...start(), start, map, calls, marks, selected }
    })
    const hit = key => p.locator('[data-key="'+key+'"]')
    await hit('tower').press('Enter')
    assert.deepEqual(await p.evaluate(() => [site.selected,site.calls,site.world.current]), [['tower'],[],'home'])
    await hit('safe').press('Enter')
    await p.locator('#file[open]').waitFor()
    assert.deepEqual(await p.evaluate(() => site.calls), [['file','safe','gem','safe']])
    await p.evaluate(() => {
      site.world.open('file', { key:'next', discovery:'gem' })
      site.map.style.width = '370px'
    })
    await hit('stairs').waitFor()
    await p.keyboard.press('Escape')
    await p.waitForFunction(() => document.activeElement.dataset.key === 'door')
    assert.deepEqual(await p.evaluate(() => site.marks), ['gem'])
    await hit('stairs').press('Enter')
    await p.locator('#tower:visible').waitFor()
    await p.goBack()
    await hit('stairs').waitFor()
    await p.goForward()
    await p.locator('#tower:visible').waitFor()
    await p.goBack()
    await hit('stairs').waitFor()
    assert.deepEqual(await p.evaluate(() => site.world.discovered), ['gem','attic'])
    assert.equal(await p.evaluate(() => site.calls.length), 3)
    assert.equal(await p.evaluate(() => site.world.go('unknown')), false)
    await p.evaluate(() => {
      site.link.destroy()
      site.world.destroy()
      Object.assign(site, site.start())
    })
    await hit('stairs').waitFor()
    // A trip through history must not silently award the other route to the tower.
    assert.equal(await p.textContent('output'), '2 of 4 visited')
    assert.equal(await p.evaluate(() => site.calls.length), 3)
    await p.locator('[data-pr-open="file"]').press('Enter')
    await p.locator('#file[open]').waitFor()
    assert.deepEqual(await p.evaluate(() => site.marks), ['gem','attic','file'])
    await p.keyboard.press('Escape')

    await hit('letter2').press('Enter')
    await p.locator('#reader dialog[open]').waitFor()
    await hit('letter2').evaluate(node => node.replaceWith(node.cloneNode(true)))
    await p.keyboard.press('Escape')
    await p.waitForFunction(() => document.activeElement.dataset.key === 'letter2')
    assert.deepEqual(await p.evaluate(() => site.calls.at(-1)), ['reader','letter2','two','letter2'])
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'activations, responsive focus, history, persistence and replaced openers passed')
  } finally {
    await browser.close()
  }
}
