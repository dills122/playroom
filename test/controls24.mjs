import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium, firefox, webkit } from 'playwright'

const engines = process.argv.includes('--chromium') ? [chromium]
  : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]
const pkg = process.env.PLAYROOM_THEME || process.cwd()
for (const engine of engines) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage({viewport:{width:840, height:540}, hasTouch:true})
    page.setDefaultTimeout(5500)
    const errors = []
    page.on('pageerror', err => errors.push(err.message))
    page.on('console', msg => { if (msg.type() === 'warning') errors.push(msg.text()) })
    await page.setContent(`<!doctype html><body data-playroom="shelf">
      <main data-pr-scope><section id="office" data-pr-room>
        <pr-connected id="board" style="display:block;width:600px"></pr-connected>
        <nav><button data-key="desk"><span>Desk</span></button></nav>
      </section>
      <dialog id="file"><button data-pr-close>Done</button></dialog></main>
      <div id="outside" style="width:100px;margin:100px">Stamp</div>
      <div style="overflow:auto"><span id="inside">Stamp</span></div>`)
    for (const name of ['elements','connected','reactions']) await page.addStyleTag({ path: resolve(pkg,'dist',name+'.css') })
    for (const name of ['playroom','worlds','scene-links']) await page.addScriptTag({ path: resolve(pkg,'dist',name+'.js') })
    await page.evaluate(() => {
      const el = document.querySelector('pr-connected')
      const root = document.querySelector('main')
      const world = Playroom.worlds(root, {history:false})
      const frame = x => ({width:600,height:180,layers:[
        {type:'control', key:'desk', label:'Desk', x, y:90, width:100, height:80, destination:'file'},
      ]})
      const project = { format:'playroom-connected', version:1, title:'Office', value:0, parameter:'Day',
        wide:frame(120), tall:frame(270) }
      const events = [], warnings = [], frames = []
      const settings = {project, world, directory:{root:document.querySelector('nav')},
        tallWhen:'(orientation: portrait)',
        activate(key, layer, context) { window.lastContext = context },
        debug(message, detail) { warnings.push({message, detail}) },
        change(report) { frames.push(report.variant) },
      }
      el.addEventListener('pr-activate', e => {
        const {key,context} = e.detail
        events.push([key, context === window.lastContext, context.source, context.method, context.variant,
          context.opener === document.querySelector((context.source === 'drawing'?'pr-connected':'nav')+' button')])
      })
      window.site = { el, events, frames, warnings, binding:Playroom.bindScene(el,settings) }
    })
    await page.addScriptTag({path:resolve(pkg,'dist/elements.js')})
    const button = page.locator('pr-connected button')
    const directory = page.locator('nav button')
    const close = async target => {
      await page.locator('dialog[open]').waitFor()
      await page.keyboard.press('Escape')
      await page.locator('dialog').waitFor({state:'hidden'})
      assert.ok(await target.evaluate(el => document.activeElement === el))
    }
    await button.press('Enter')
    await close(button)
    await page.setViewportSize({width:840, height:950})
    await page.waitForFunction(() => site.el.controller.report.variant === 'tall')
    await directory.press('Space')
    await close(directory)
    await button.evaluate(el => el.click())
    await close(button)
    if (engine === webkit) await directory.locator('span').tap()
    else await directory.locator('span').click()
    await close(directory)
    const state = await page.evaluate(() => {
      const {el, events, frames, warnings} = site
      for (const width of [210,208,203,600,210,600]) {
        el.style.width = width + 'px'
        el.controller.refresh()
      }
      const pulses = ['inside','outside','outside','outside'].map((key,index) => {
        const node = document.getElementById(key)
        Playroom.react(node, 'stamp', [{contain:'auto'},{contain:'auto'},{contain:true},{}][index])
        return node.hasAttribute('data-pr-contained')
      })
      site.binding.destroy()
      el.remove()
      return {events, frames, warnings, pulses}
    })
    assert.deepEqual(state.events.slice(0,3), [
      ['desk', true,'drawing','keyboard','wide',true],
      ['desk', true,'directory','keyboard','tall',true],
      ['desk', true,'drawing','programmatic','tall',true],
    ])
    const pointer = state.events[3]
    assert.ok(['mouse','touch'].includes(pointer[3]), JSON.stringify(pointer))
    assert.deepEqual(pointer,['desk',true,'directory',pointer[3],'tall',true])
    assert.deepEqual(state.pulses,[true,false,true,false])
    assert.equal(state.warnings.length,2)
    assert.match(state.warnings[0].message,/Desk.*tall.*28px.*44px/)
    assert.deepEqual(state.warnings[0].detail,{code:'under-44px',key:'desk',keys:['desk'],width:210,variant:'tall'})
    await page.setViewportSize({width:900,height:480})
    assert.equal(await page.evaluate(() => site.frames.length), state.frames.length)
    assert.deepEqual(errors,[])
    console.log(engine.name(), 'activation, dialog return, media query, diagnostics, containment and disposal passed')
  } finally { await browser.close() }
}
