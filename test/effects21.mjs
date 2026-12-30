// Standalone effects deliberately have no dependency on travel or a router.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const theme = process.env.PLAYROOM_CONSUMER &&
  pathToFileURL(resolve(process.env.PLAYROOM_CONSUMER, 'node_modules/playroom-theme') + '/')
const engines = [chromium, firefox, webkit]
const requested = process.argv.slice(2)
for (const name of requested) assert.ok(engines.some(e => e.name() === name), name)
const { server, base } = await exampleServer(theme)

async function exercise(browser) {
  const page = await browser.newPage({ reducedMotion:'no-preference' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/effects.html', route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><style>
      .gate { width:100px; height:100px; --pr-duration-scene:1.5s; --pr-ease-mechanical:linear }
      .gate>div { height:50% }
      @keyframes thump { from { opacity:.4 } to { opacity:.8 } }
      @keyframes pulse { from { color:red } to { color:green } }
      .stamp { animation:thump 60s, pulse 1s infinite }
      .stamp>i { animation:pulse 60s }
      #viewport { margin:40px 30px; width:500px; height:250px }
      #camera { width:100%; height:100%; position:relative }
      #spot { position:absolute; top:10px; left:60px; width:40px; height:50px; animation:thump 10s infinite }
      #camera.freeze * { animation:none }
    </style><script src="dist/effects.js"></script>
    <div id="viewport"><div id="camera"><div id="spot"></div></div></div>`,
  }))
  await page.goto(base + 'effects.html')
  await page.evaluate(() => {
    window.parts = Object.fromEntries(['viewport','camera','spot'].map(name => [name,document.getElementById(name)]))
  })
  assert.deepEqual(await page.evaluate(() => {
    const { viewport, camera, spot } = parts
    const invalid = [
      () => Playroom.coverEffect('gate', { effect:'wrong' }),
      () => Playroom.coverEffect(document.createElement('div'), { effect:'split' }),
      () => Playroom.zoomTo(camera, viewport),
      () => Playroom.zoomTo(camera, spot, { maxScale:.5 }),
    ]
    return invalid.map(fn => {
      try { fn() } catch (e) { return e.name }
    })
  }), ['TypeError','TypeError','TypeError','RangeError'])

  // Reverse a live sweep. The two panels must never jump, especially if
  // cancellation came before the first paint or during a delayed departure.
  for (const effect of ['split','curtain','fade','wipe']) {
    const result = await page.evaluate(async effect => {
      const gate = Playroom.coverEffect('gate', { effect })
      document.body.append(gate.cover)
      const leaving = gate.leave()
      const animations = gate.cover.getAnimations({ subtree:true })
      const first = animations[0]
      for (const animation of animations) {
        animation.pause()
        animation.currentTime = 450
      }
      const pose = () => animations.map(a => {
        const css = getComputedStyle(a.effect.target)
        return [css.transform, css.opacity]
      })
      const before = pose()
      const arriving = gate.arrive()
      const after = pose()
      gate.finish()
      const final = pose()
      gate.reset()
      const count = gate.cover.getAnimations({ subtree:true }).length
      const early = gate.leave({ delay:500 })
      const initial = pose()
      const undo = gate.arrive()
      const immediate = pose()
      gate.reset()
      gate.cover.remove()
      return {
        results:await Promise.all([leaving,arriving,early,undo]),
        duration:first.effect.getTiming().duration,
        decorative:gate.cover.getAttribute('aria-hidden'),
        count, panels:animations.length, before, after, final, initial, immediate,
      }
    }, effect)
    assert.equal(result.decorative, 'true')
    assert.equal(result.duration, 1500)
    assert.equal(result.panels, ['split','curtain'].includes(effect) ? 2 : 1)
    assert.deepEqual(result.after, result.before, effect + ' changes direction in place')
    assert.notDeepEqual(result.final, result.before, effect + ' reaches the open pose')
    assert.deepEqual(result.immediate, result.initial, effect + ' stays open during an early reversal')
    assert.deepEqual(result.results, ['cancelled','skipped','cancelled','cancelled'])
    assert.equal(result.count,0)
  }

  assert.deepEqual(await page.evaluate(async () => {
    const gate = Playroom.coverEffect('gate', { effect:'split', duration:5000 })
    document.body.append(gate.cover)
    const departing = gate.leave()
    const opening = gate.arrive()
    const result = await Promise.race([opening,new Promise(resolve => setTimeout(() => resolve('timeout'),1500))])
    const ended = gate.cover.getAnimations({subtree:true}).every(a => a.currentTime === 0)
    gate.reset()
    gate.cover.remove()
    return [await departing, result, ended]
  }), ['cancelled','finished',true], 'An unpainted departure can open again without waiting a full sweep')

  assert.deepEqual(await page.evaluate(async () => {
    const gate = Playroom.coverEffect('gate', { effect:'split', duration:40 })
    document.body.append(gate.cover)
    const out = new AbortController()
    const closed = await gate.leave({ signal:out.signal })
    out.abort() // A full document handoff can still paint after pagehide.
    const held = gate.cover.getAnimations({subtree:true}).length
    const back = new AbortController()
    const reveal = gate.arrive({ signal:back.signal })
    back.abort()
    const released = gate.cover.getAnimations({subtree:true}).length
    gate.cover.remove()
    return [closed,held,await reveal,released]
  }), ['finished',2,'cancelled',0], 'Hold completed panels through handoff and clear an interrupted reveal')

  assert.deepEqual(await page.evaluate(async () => {
    const stamp = Playroom.coverEffect('stamp', { text:'<i>' })
    const safe = stamp.cover.childElementCount === 0
    stamp.cover.append(document.createElement('i'))
    document.body.append(stamp.cover)
    const pending = stamp.leave()
    stamp.cover.getAnimations().find(a => a.animationName === 'thump').finish()
    const result = await Promise.race([pending,new Promise(resolve => setTimeout(() => resolve('timeout'),1000))])
    stamp.reset()
    const loop = stamp.cover.getAnimations().some(a => a.animationName === 'pulse' && a.playState === 'running')
    stamp.cover.remove()
    return [safe,result,loop]
  }), [true,'finished',true], 'CSS waits only for the finite animation on the cover')

  assert.deepEqual(await page.evaluate(async () => {
    const { viewport, camera, spot } = parts
    spot.style.opacity = '.95'
    const zoom = Playroom.zoomTo(camera,spot,{ viewport, holdDrawing:true, duration:10000, maxScale:3 })
    camera.classList.add('freeze')
    zoom.finish()
    const p = spot.getBoundingClientRect(), v = viewport.getBoundingClientRect()
    const close = (a,b) => Math.abs(a - b) < .5
    const center = close(p.x+p.width/2,v.x+v.width/2) && close(p.y+p.height/2,v.y+v.height/2)
    spot.style.color = 'blue'
    zoom.reset()
    camera.classList.remove('freeze')
    const ctrl = new AbortController()
    const pending = Playroom.zoomTo(camera, spot, { holdDrawing:true, signal:ctrl.signal })
    ctrl.abort()
    const cancelled = await pending.finished
    return [await zoom.finished,center,close(p.width,120),cancelled,camera.getAnimations().length,
      Number(spot.style.opacity),spot.style.color]
  }), ['skipped',true,true,'cancelled',0,.95,'blue'], 'Zoom stays bounded and preserves unrelated edits')

  await page.evaluate(() => {
    window.shutters = Playroom.coverEffect('gate',{ effect:'split', duration:60000 })
    document.body.append(shutters.cover)
    window.pending = shutters.leave()
  })
  await page.emulateMedia({ reducedMotion:'reduce' })
  assert.deepEqual(await page.evaluate(async () => {
    const { camera, spot } = parts
    const result = await Promise.race([pending,new Promise(resolve => setTimeout(() => resolve('timeout'),2500))])
    shutters.reset()
    return [result,await shutters.leave(),await Playroom.zoomTo(camera,spot).finished,
      shutters.cover.getAnimations({subtree:true}).length]
  }), ['skipped','skipped','skipped',0], 'Motion preferences apply before and during an effect')
  assert.deepEqual(errors, [])
}

try {
  for (const engine of engines) {
    if (requested.length && !requested.includes(engine.name())) continue
    const browser = await engine.launch()
    try {
      await exercise(browser)
      console.log(engine.name(), 'effects reversal, CSS ownership, camera, cancellation and preferences passed')
    } finally { await browser.close() }
  }
} finally { server.close() }
