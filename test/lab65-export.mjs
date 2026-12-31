// Run the two actual downloads in an isolated Playwright project.
import assert from 'node:assert/strict'
import { mkdtempSync, symlinkSync, rmSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const dir = mkdtempSync(join(tmpdir(), 'lab-rehearsal-'))
const live = await exampleServer()
const browser = await chromium.launch()
try {
  symlinkSync(resolve('node_modules'), join(dir, 'node_modules'), 'junction')
  const p = await browser.newPage({ viewport: { width:1280, height:860 } })
  p.setDefaultTimeout(8000)
  const download = async (selector, filename) => {
    const [file] = await Promise.all([p.waitForEvent('download'), p.click(selector)])
    await file.saveAs(join(dir, filename))
    return file.suggestedFilename()
  }
  await p.goto(live.base + 'docs/research/layout-lab/connected.html#cloud-nine')
  await p.click('#rehearse')
  const frame = p.frameLocator('#rehearsalFrame')
  let step = 0
  const check = async action => {
    await action
    await p.locator('#rehearsalSteps li').nth(step++).waitFor({state:'attached'})
  }
  await p.waitForSelector('#rehearsalRotate:enabled')
  await check(frame.locator('#drawing button[data-key=studio]').click())
  await check(frame.locator('#studio [data-pr-go=mail]').press('Enter'))
  await check(frame.locator('dialog[open] [data-pr-close]').click())
  await check(frame.locator('#studio [data-pr-go=home]').click())
  await check(frame.locator('input[type=range]').press('End'))
  await check(p.click('#rehearsalPhone'))
  await check(frame.locator('#map [data-pr-go=mail]').press('Enter'))
  await check(frame.locator('dialog[open] button').press('Escape'))
  await check(p.click('#rehearsalRotate'))
  const file = await download('#rehearsalDownload', 'visit.spec.mjs')
  assert.match(file, /\.spec\.mjs$/)
  await p.click('#rehearsalClose')
  await p.click('#save')
  await download('#html', 'scene.html')
  const source = readFileSync(join(dir, 'visit.spec.mjs'), 'utf8')
  assert.equal((source.match(/"after":/g)||[]).length, step)
  // Project titles and labels are literal strings, even when they look like JS.
  const unusual = await p.evaluate(() => window.rehearsalExport({
    title:'Ada’s "case"\n` ${throwError()} / 🎨', width:800, height:600,
    steps:[{type:'dial', value:71, label:'"quoted"', after:{room:'home',dialog:'',count:0}}],
  }))
  writeFileSync(join(dir, 'title.spec.mjs'), unusual)
  const output = execFileSync(process.execPath, [
    resolve('node_modules/playwright/cli.js'), 'test', '--workers=1', '--reporter=line',
  ], {cwd:dir, encoding:'utf8', timeout:60000, env:{...process.env, PLAYROOM_URL:''}})
  assert.match(output, /2 passed/)
  console.log('Downloaded spec replayed all', step, 'steps against offline HTML. Quoted project title passed.')
} catch (error) {
  console.error(error.stdout || error)
  throw error
} finally {
  await browser.close()
  live.server.close()
  rmSync(dir, { recursive:true, force:true })
}
