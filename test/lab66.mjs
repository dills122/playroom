// Observe real visits without firing extra actions or leaking trace data into a draft.
// Use --rebuild to also run the Astro handoff as a fresh local project.
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {mkdir, mkdtemp, readFile, rm, symlink, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join, resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {promisify} from 'node:util'
import {chromium, firefox, webkit} from 'playwright'
import ts from 'typescript'
import {exampleServer} from './worlds/server.mjs'

const engines = process.argv.includes('--chromium') ? [chromium]
  : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]
const root = await mkdtemp(join(tmpdir(), 'playroom-lab66-'))
const {server, base} = await exampleServer()
const run = promisify(execFile)
const url = path => pathToFileURL(path).href
const lab = base + 'docs/research/layout-lab/connected.html#cloud-nine'
let typed = false

async function usePage(p, href) {
  await p.goto(href)
  const sign = p.locator('pr-connected [data-key=mail]')
  await sign.press('Enter')
  await p.locator('dialog#mail[open]').waitFor()
  assert.equal(await p.textContent('output'), '1 of 1 visited')
  await p.keyboard.press('Escape')
  await p.locator('pr-connected [data-key=mail]:focus').waitFor()
  await p.locator('nav [data-pr-go=mail]').click()
  await p.locator('dialog#mail[open]').waitFor()
  assert.equal(await p.textContent('output'), '1 of 1 visited')
}
async function handoff(p, html, astro) {
  const page = join(root, 'trace.html')
  await writeFile(page, html)
  await usePage(p, url(page))
  if (typed) return
  typed = true
  const module = join(root, 'client.mts')
  await writeFile(module, astro.split('<script>')[1].split('</script>')[0])
  const program = ts.createProgram([module], {
    strict:true, noEmit:true, module:ts.ModuleKind.NodeNext,
    target:ts.ScriptTarget.ES2022, types:[],
  })
  assert.deepEqual(ts.getPreEmitDiagnostics(program).map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n')), [])
  if (!process.argv.includes('--rebuild')) return
  const cwd = join(root, 'astro'), options = {cwd, env:{...process.env, ASTRO_TELEMETRY_DISABLED:'1'}}
  await mkdir(join(cwd, 'src/pages'), {recursive:true})
  await writeFile(join(cwd, 'src/pages/trace.astro'), astro)
  await writeFile(join(cwd, 'package.json'), JSON.stringify({
    private:true, type:'module', scripts:{build:'astro build'},
    dependencies:{astro:'7.5.3','playroom-theme':'file:' + resolve('starters/playroom-theme.tgz')},
  }))
  await run('npm', ['install', '--no-audit', '--no-fund'], options)
  await run('npm', ['run', 'build', '--', '--base', '/playroom/'], options)
  const preview = await exampleServer(undefined, pathToFileURL(join(cwd, 'dist') + '/'))
  try { await usePage(p, preview.base + 'trace/') } finally { preview.server.close() }
  console.log('Layout Lab 6.6 · Astro project built and exercised')
}
// An off-screen preview can report before its ResizeObserver runs. The trace
// must still name the layout that is being drawn.
async function lateResize(browser) {
  const p = await browser.newPage({viewport:{width:320,height:675}})
  p.setDefaultTimeout(7500)
  await p.addInitScript(() => {
    if (window === top) return
    const Observer = window.ResizeObserver
    window.ResizeObserver = class extends Observer {
      constructor(callback) { super((...args) => setTimeout(callback, 2000, ...args)) }
    }
  })
  await p.goto(lab)
  await p.locator('#traceConnections').press('Enter')
  await p.waitForSelector('#rehearsalRotate:enabled')
  await p.selectOption('#traceSource', 'sign-mail')
  await p.locator('#tracePath', {hasText:'mail · tall'}).waitFor()
  await p.locator('#rehearsalWide').press('Enter')
  await p.locator('#tracePath', {hasText:'mail · wide'}).waitFor()
  // Turn the screen while a room hides the drawing, then go back to it.
  const inside = p.frameLocator('#rehearsalFrame')
  const settled = () => p.waitForSelector('#rehearsalRotate:enabled')
  await p.locator('#rehearsalRotate').press('Enter')
  await p.locator('#tracePath', {hasText:'mail · tall'}).waitFor()
  await inside.locator('#map [data-pr-go=studio]').press('Enter')
  await settled()
  await p.locator('#rehearsalWide').press('Enter')
  await settled()
  await inside.locator('#map [data-pr-go=home]').press('Enter')
  const home = p.locator('#traceHistory option', {hasText:'Back to drawing'})
  await home.waitFor({state:'attached'})
  assert.match(await home.textContent(), /wide/)
  await p.close()
}
async function test(engine) {
  const browser = await engine.launch()
  const p = await browser.newPage({viewport:{width:1280,height:820}})
  const errors = []
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(7500)
  const scene = p.frameLocator('#rehearsalFrame')
  const drawing = key => scene.locator('#drawing [data-key="' + key + '"]')
  const ready = () => p.waitForSelector('#rehearsalRotate:enabled')
  const trace = text => p.locator('#tracePath',{hasText:text}).waitFor()
  const step = n => p.locator('#rehearsalSteps li').nth(n-1).waitFor({state:'attached'})
  const click = id => p.locator('#'+id).click()
  const key = id => p.locator('#'+id).press('Enter')
  const noOverflow = async id => assert.ok(await p.locator(id).evaluate(el=>el.scrollWidth <= el.clientWidth+1), id)
  try {
    await lateResize(browser)
    await p.goto(lab)
    await key('traceConnections')
    await ready()
    await trace('Follow a click')
    await p.selectOption('#traceSource','sign-mail')
    await trace('#home → #drawing → mail')
    await scene.locator('#drawing [data-key=mail][data-trace-peer=source]').waitFor()
    await scene.locator('[data-pr-go=mail][data-trace-peer=peer]').first().waitFor({state:'attached'})
    assert.equal(await p.locator('#rehearsalSteps li').count(),0)
    await drawing('mail').press('Enter')
    await step(1)
    await trace('1 × pr:visit')
    await trace('First visit')
    await trace('→ Close')
    await trace('+1 discovery')
    await scene.locator('dialog[open] [data-pr-close]').press('Escape')
    await step(2)
    await trace('→ Fan Mail')
    await scene.locator('#map [data-pr-go=mail]').press('Enter')
    await step(3)
    await trace('Return visit')
    await trace('no new discovery')
    await scene.locator('dialog[open] [data-pr-close]').click()
    await step(4)
    await p.selectOption('#traceSource','0')
    await trace('First visit')
    await key('traceExample')
    const html = await p.textContent('#traceSnippet')
    assert.match(html,/Playroom/)
    assert.doesNotMatch(html,/rehearsalPlayer|data-trace-peer/)
    await p.selectOption('#traceFormat','astro')
    const astro = await p.textContent('#traceSnippet')
    assert.match(astro,/playroom-theme\/scene-links/)
    await key('traceClose')
    await p.waitForSelector('#traceExample:focus')
    await key('rehearsalKeep')
    const stored = await p.evaluate(()=>JSON.parse(localStorage.getItem('playroom.wireframe.v1.cloud-nine')))
    assert.equal(stored.rehearsal.steps.length,4)
    assert.ok(stored.rehearsal.steps.every(s=>!s.trace && !s.after.trace))
    await key('rehearsalClose')
    await p.waitForSelector('#traceConnections:focus')
    await p.reload()
    await key('traceConnections')
    await trace('Saved rehearsal')
    await key('rehearsalReplay')
    const status = p.locator('#rehearsalStatus',{hasText:/Replay matched|Choose Start replay/})
    await status.waitFor({timeout:15000})
    if ((await status.textContent()).includes('Choose Start replay')) {
      await scene.locator('#startVisit').click()
      await p.locator('#rehearsalStatus',{hasText:'Replay matched'}).waitFor()
    }
    assert.equal(await p.locator('#traceHistory option').count(),4)
    await p.selectOption('#traceSource','2')
    await trace('Return visit')
    await key('rehearsalCheck')
    await p.locator('#rehearsalStatus',{hasText:'Both layouts matched'}).waitFor({timeout:15000})
    const passes = await p.locator('#traceHistory option').allTextContents()
    assert.equal(passes.length,8)
    assert.match(passes[0], /wide/)
    assert.match(passes[4], /tall/)
    await p.locator('.trace-tabs button[data-key=steps]').click()
    await p.waitForSelector('#rehearsalSteps')
    assert.equal(await p.locator('#rehearsalSteps li').count(),4)
    await click('rehearsalClose')
    const bay = JSON.parse(await readFile('starters/bubble-bay/bubble-bay.json'))
    bay.tall.layers.find(l=>l.key==='Cave').hidden=true
    await p.setInputFiles('#import', {name:'bay.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bay))})
    await p.locator('#checkCount',{hasText:'Check'}).waitFor()
    await p.setViewportSize({width:320,height:675})
    await click('traceConnections')
    await ready()
    await key('traceJump')
    await p.waitForSelector('#traceSource:focus')
    await p.selectOption('#traceSource','sign-Cave')
    await trace('Missing in tall')
    await key('rehearsalWide')
    await trace('Cave · wide')
    await noOverflow('#rehearsal')
    await key('traceExample')
    await noOverflow('#traceCode')
    await p.keyboard.press('Escape')
    await p.waitForSelector('#traceCode',{state:'hidden'})
    await key('traceEdit')
    await p.waitForSelector('#roomBox[open]')
    await handoff(p, html, astro)
    assert.deepEqual(errors,[])
    console.log(engine.name()+' · Layout Lab 6.6 connections, focus, saved replay, responsive repair and live HTML example passed')
  } catch (error) {
    console.error(engine.name(), p.url(), errors, await p.locator('#rehearsalStatus,#tracePath').allTextContents())
    throw error
  } finally { await browser.close() }
}

try {
  await mkdir(join(root,'node_modules'))
  await symlink(resolve('.'),join(root,'node_modules/playroom-theme'),'junction')
  for (const engine of engines) await test(engine)
} finally {
  server.close()
  await rm(root,{recursive:true,force:true})
}
