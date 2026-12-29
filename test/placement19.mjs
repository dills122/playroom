import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const installed = process.env.PLAYROOM_CONSUMER
const { server, base } = await exampleServer(installed
  ? pathToFileURL(resolve(installed, 'node_modules/playroom-theme') + '/') : undefined)

async function geometry(page) {
  await page.goto(base + 'after-school/sector-v/index.html?room=command&cat=7#plan')
  await page.waitForSelector('.enter-pin[data-pr-placement=lawn]')
  await page.locator('.rooms [data-room=bunks]').click()
  assert.equal(new URL(page.url()).searchParams.get('cat'), '7')
  assert.equal(new URL(page.url()).hash, '#plan')
  // Mount another board using the same installed optional scripts. It starts invisible.
  await page.setContent(`<!doctype html>
    <style>.stage{position:relative;width:320px}.pin{position:absolute;top:var(--pr-y);left:var(--pr-x);
    translate:-50% -50%;width:80px;height:44px} #stage.off .pin{display:none}</style>
    <div id="stage" class="stage off"><div id="board"></div>
      <a href="#open" data-pr-placement="original" class="pin" style="--pr-x:11%">Go</a>
      <a href="#save" class="pin">Save</a>
    </div><nav><button data-key="first">First</button></nav>`)
  await page.addStyleTag({url:base+'dist/connected.css'})
  for (const js of ['connected','placement']) await page.addScriptTag({url:base+'dist/'+js+'.js'})
  const shape = await page.evaluate(() => {
    const logs=[]
    const project={format:'playroom-connected',version:1,title:'Town',parameter:'Light',value:0,selected:'first',
      wide:{width:320,height:240,layers:[
        {type:'control',key:'first',label:'First',x:80,y:60,width:64,height:64},
        {type:'control',key:'second',label:'Second',x:240,y:60,width:64,height:64},
        {type:'art',key:'art',label:'Face',x:80,y:180,width:64,height:64,obstacle:true}
      ]}}
    const a=document.querySelectorAll('.pin')
    const first=Playroom.safePlacement({alternatives:[
      {name:'outside',offsetX:-3}, {name:'right',offsetX:2.5},
      {name:'below',x:.25,y:.75}, {name:'lawn',x:.75,y:.75}],
      onChange:result=>logs.push(result)})
    const second=Playroom.safePlacement({alternatives:[
      {name:'lawn',x:.75,y:.75}, {name:'middle',x:.5,y:.5}],
      onChange:result=>window.other=result})
    window.room=Playroom.connected(document.querySelector('#board'),project,{
      directory:{root:document.querySelector('nav')},
      attachments:[{element:a[0],placement:first},{element:a[1],placement:second}]})
    window.logs=logs
    const initial=a[0].dataset.prPlacement
    document.querySelector('#stage').classList.remove('off')
    return initial
  })
  assert.equal(shape,'pending')
  await page.waitForSelector('[data-pr-placement=lawn]')
  assert.deepEqual(await page.evaluate(()=>logs.at(-1).attempts.map(a=>[a.reason,a.blocker||''])),
    [['center','first'],['outside',''],['target','second'],['obstacle','art'],['clear','']])
  assert.deepEqual(await page.evaluate(()=>other.attempts.map(a=>a.reason)),['center','overlap','clear'])
  const pin = page.locator('.pin').first()
  // A selection can update the board while its attached link is still hidden.
  // Check the first visible frame, without giving a second frame time to repair it.
  assert.deepEqual(await pin.evaluate(async el => {
    el.hidden=true
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const before=el.dataset.prPlacement
    el.hidden=false
    await Promise.resolve()
    return [before,el.dataset.prPlacement]
  }),['pending','lawn'])
  await pin.focus()
  await pin.evaluate(el=>el.style.width='340px')
  await page.waitForFunction(()=>document.activeElement.matches('nav button'))
  assert.equal(await pin.isVisible(),false)
  await pin.evaluate(el=>el.style.width='80px')
  await pin.waitFor()
  await page.evaluate(()=>room.destroy())
  assert.deepEqual(await pin.evaluate(el=>[el.dataset.prPlacement,el.style.getPropertyValue('--pr-x'),el.hasAttribute('data-pr-detached')]),['original','11%',false])
  assert.equal(await page.evaluate(()=>{
    try { Playroom.safePlacement({alternatives:[{name:'bad',x:-1,y:0}]}) }
    catch (e) { return e instanceof RangeError }
    return false
  }),true)
}

// The bedroom ships this attachment. Both the logical date and its directory
// remain usable when the drawing runs out of space or the helper fails to load.
async function bedroom(page) {
  await page.goto(base+'after-school/barbie/')
  await page.waitForFunction(()=>document.querySelector('#map')?.controller?.report?.controls?.length===8)
  const placed = '#open-planner[data-pr-placement=follow]'
  await page.waitForSelector(placed)
  assert.ok(await page.locator(placed).evaluate(el => {
    const box = el.getBoundingClientRect()
    return box.height >= 44 && el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
  }))
  await page.setViewportSize({width:390,height:760})
  await page.waitForSelector('#open-planner[data-pr-placement=headboard]')
  // Return immediately on focus handoff. A detached link may have seen the
  // smaller size even when the board coalesced the two resize events.
  for(let pass=0;pass<4;pass++){
    await page.locator('#open-planner').focus()
    await page.setViewportSize({width:313,height:520})
    await page.waitForFunction(()=>document.activeElement.matches('nav [data-key=planner]'))
    await page.setViewportSize({width:1024,height:760})
    await page.waitForSelector(placed)
  }
  await page.click('#map [data-key=style]')
  await page.waitForSelector('#style[open]')
  await page.keyboard.press('Escape')
  await page.click('#open-planner')
  await page.waitForURL('**/calendar.html')
  await page.route('**/dist/placement.js', route => route.abort())
  await page.goto(base+'after-school/barbie/')
  await page.waitForSelector('#map [data-key=planner]')
  assert.equal(await page.isVisible('#open-planner'),false)
  await page.locator('nav [data-key=planner]').press('Enter')
  await page.waitForURL('**/calendar.html')
}
try {
  for(const engine of [chromium,firefox,webkit]){
    const browser=await engine.launch()
    try{
      const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(5000)
      await geometry(page)
      await page.setViewportSize({width:1024,height:760})
      await bedroom(page)
      assert.deepEqual(errors,[])
      console.log(engine.name(),'attachment fallback, cleanup, treehouse restore and bedroom handoff passed')
    }finally{await browser.close()}
  }
}finally{server.close()}
