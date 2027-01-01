import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium, firefox, webkit } from 'playwright'
import { bindScene } from 'playroom-theme/scene-links'
import { discoveries } from 'playroom-theme/discoveries'

assert.equal(typeof bindScene, 'function')
assert.equal(discoveries(['x']).count, 0)
const pkg = process.env.PLAYROOM_CONSUMER
  ? resolve(process.env.PLAYROOM_CONSUMER, 'node_modules/playroom-theme') : process.cwd()
const engines = process.argv.includes('--chromium') ? [chromium]
  : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]
for (const engine of engines) {
  const browser = await engine.launch()
  try {
    const p = await browser.newPage()
    const errors = []
    p.setDefaultTimeout(5200)
    p.on('pageerror', err => errors.push(err.message))
    await p.setContent(`<!doctype html><main data-pr-scope>
      <section id="office" data-pr-room>
        <pr-connected id="atlas" style="width:620px;display:block"></pr-connected>
        <input id="dial" type="range" data-pr-parameter="atlas">
        <section id="panel">
          <input id="mirror" type="range" data-pr-parameter="atlas">
          <output id="panel-log" data-pr-progress="atlas">Panel</output>
        </section>
        <output id="log" data-pr-progress="atlas" data-pr-unit="files">Start</output>
        <span id="original" data-pr-discovery="safe"></span>
        <button id="menu" data-pr-open="lab">Text route</button>
        <section data-pr-scope>
          <input id="other" type="range" data-pr-parameter="atlas" value="19">
          <span id="nested" data-pr-discovery="safe"></span>
        </section>
      </section>
      <dialog id="case"><button data-pr-close>Done</button></dialog>
      <dialog id="lab"><button data-pr-close>Done</button></dialog>
    </main>`)
    for (const name of ['connected','elements']) await p.addStyleTag({ path: resolve(pkg,'dist',name+'.css') })
    for (const name of ['worlds','scene-links','devtools']) await p.addScriptTag({ path: resolve(pkg,'dist',name+'.js') })
    await p.evaluate(() => {
      const root = document.querySelector('main')
      const project = { format:'playroom-connected', version:1, title:'Visit', parameter:'Day', value:80,
        wide:{ width:600, height:150, layers:['safe','phone','lab','lost'].map((key, i) => ({
          type:'control', key, label:key, x:80+i*145, y:75, width:95, height:95,
          destination:i<2?'case':key, discovery:i<2?key:undefined,
        })) } }
      const world = Playroom.worlds(root, { history:false })
      const changes = [], failures = []
      const config = { project, world, onDiscover:key=>changes.push(key), onError:err=>failures.push(err) }
      const board = root.querySelector('pr-connected')
      window.site = { board, config, changes, failures, binding:Playroom.bindScene(board, config) }
    })
    await p.addScriptTag({ path: resolve(pkg,'dist/elements.js') })
    const hit = key => p.locator('[data-key="'+key+'"]')
    await hit('safe').waitFor()
    assert.equal(await p.inputValue('#dial'), '80')
    await p.locator('#mirror').press('End')
    assert.equal(await p.inputValue('#dial'), '100')
    assert.equal(await p.inputValue('#other'), '19')
    await p.evaluate(() => site.board.controller.set(-12))
    assert.equal(await p.inputValue('#mirror'), '0')
    await p.evaluate(() => site.board.controller.update({ ...site.config.project, value:37 }))
    assert.equal(await p.inputValue('#dial'), '37')
    assert.equal(await p.textContent('#log'), '0 of 4 files')
    // The panel becomes an independent scene without moving any nodes.
    assert.equal(await p.textContent('#panel-log'), '0 of 4 visited')
    await p.evaluate(() => {
      document.querySelector('#panel').setAttribute('data-pr-scope', '')
      document.querySelector('#mirror').value = '9'
      document.querySelector('#panel-log').textContent = 'Independent'
      site.board.controller.set(41)
    })
    assert.equal(await p.inputValue('#mirror'), '9', 'same-turn update respects the new scope')
    await p.locator('#mirror').press('End')
    assert.equal(await p.inputValue('#dial'), '41')
    await p.evaluate(() => site.board.controller.set(45))
    assert.equal(await p.inputValue('#mirror'), '100')
    for (const key of ['safe','safe','phone']) {
      await hit(key).click()
      await p.locator('#case[open]').waitFor()
      await p.keyboard.press('Escape')
      await hit(key).and(p.locator(':focus')).waitFor()
    }
    assert.equal(await p.textContent('#log'), '2 of 4 files')
    assert.equal(await p.textContent('#panel-log'), 'Independent')
    await p.evaluate(() => document.querySelector('#panel').removeAttribute('data-pr-scope'))
    assert.equal(await p.inputValue('#mirror'), '45', 'rejoined range takes the live parameter')
    assert.equal(await p.textContent('#panel-log'), '2 of 4 visited')
    await p.evaluate(() => {
      const mirror = document.querySelector('#mirror')
      mirror.type = 'text'
      mirror.value = 'Draft'
      site.board.controller.set(59)
    })
    assert.equal(await p.inputValue('#mirror'), 'Draft')
    await p.evaluate(() => { document.querySelector('#mirror').type = 'range' })
    assert.equal(await p.inputValue('#mirror'), '59')
    assert.equal(await p.locator('#original[data-pr-discovered]').count(), 1)
    assert.equal(await p.locator('#nested[data-pr-discovered]').count(), 0)
    await p.click('#menu')
    await p.locator('#lab[open] button').click()
    await hit('lost').press('Enter')
    assert.deepEqual(await p.evaluate(() => site.changes), ['safe','phone','lab'])
    assert.match(await p.evaluate(() => site.failures[0]), /lost/)
    assert.equal(await p.textContent('#log'), '3 of 4 files')
    const diagnostics = await p.evaluate(() => {
      const inspector = Playroom.inspect(document, { open:false })
      const warnings = () => inspector.snapshot().Connections.filter(row=>row.warning)
      const before = warnings().map(row => row.detail)
      const fixture = document.createElement('div')
      fixture.innerHTML = '<div id="lab"></div><div data-pr-progress="atlas"></div>' +
        '<output data-pr-progress="menu"></output><output data-pr-progress="absent"></output>'
      document.querySelector('main').append(fixture)
      const problems = warnings().map(row => row.detail)
      fixture.remove()
      document.querySelector('#dial').dataset.prParameter = 'typo'
      const after = warnings().map(row=>row.title)
      inspector.destroy()
      return { before, after, problems }
    })
    assert.deepEqual(diagnostics.before, ['Target in another scope'])
    for (const issue of ['Duplicate target', 'Use an output', 'Expected pr-connected', 'Missing target'])
      assert.ok(diagnostics.problems.includes(issue), issue)
    assert.ok(diagnostics.after.some(title=>title.includes('typo')))
    await p.evaluate(() => {
      const life = new AbortController()
      const next = Playroom.bindScene(site.board, { ...site.config, signal: life.signal })
      site.binding.destroy()
      site.binding = next
      site.abort = () => life.abort()
    })
    assert.equal(await p.textContent('#log'), '3 of 4 files', 'the same world restores the actual safe, phone and lab discoveries')
    await hit('safe').press('Enter')
    await p.keyboard.press('Escape')
    assert.equal(await p.textContent('#log'), '3 of 4 files')
    await p.evaluate(() => {
      document.querySelector('#panel').setAttribute('data-pr-scope', '')
      document.querySelector('#panel-log').textContent = 'New owner'
      site.abort()
    })
    assert.equal(await p.textContent('#panel-log'), 'New owner')
    await hit('phone').click()
    assert.equal(await p.locator('dialog[open]').count(), 0)
    assert.equal(await p.textContent('#log'), 'Start')
    assert.equal(await p.locator('[data-pr-discovered]').count(), 0)
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'scene links, scopes, command route, progress, diagnostics, rebind and cleanup passed')
  } finally {
    await browser.close()
  }
}
