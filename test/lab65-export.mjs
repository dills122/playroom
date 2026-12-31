// Run the downloaded test against the actual exports. Add --rebuild for Astro.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, symlink, rm, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { chromium } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const run = promisify(execFile)
const rebuild = process.argv.includes('--rebuild')
const root = await mkdtemp(join(tmpdir(), 'lab-rehearsal-'))
const live = await exampleServer()
const browser = await chromium.launch()
const cli = resolve('node_modules/playwright/cli.js')
const url = file => pathToFileURL(file).href

async function execute(dir, target = '') {
  const env = { ...process.env, PLAYROOM_URL: target }
  const { stdout } = await run(process.execPath, [
    cli, 'test', '--workers=1', '--reporter=list', '--timeout=12000',
  ], { cwd:dir, timeout:60000, env })
  assert.match(stdout, /1 passed/)
}

async function astro(dir) {
  const cwd = join(root, 'astro')
  const options = { cwd, env:{ ...process.env, ASTRO_TELEMETRY_DISABLED:'1' } }
  await run('unzip', ['-oq', join(dir, 'project.zip'), '-d', cwd])
  const drawing = folder => readFile(join(folder, 'project.json'), 'utf8').then(JSON.parse)
  assert.deepEqual(await drawing(cwd), await drawing(dir))
  const pkg = JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8'))
  assert.equal(pkg.dependencies['playroom-theme'], 'file:playroom-theme.tgz')
  const archive = await readFile(join(cwd, 'playroom-theme.tgz'))
  assert.ok(archive.equals(await readFile('starters/playroom-theme.tgz')))
  await run('npm', ['install', '--no-audit', '--no-fund'], options)
  await run('npm', ['run', 'build', '--', '--base', '/playroom/'], options)
  const checker = join(cwd, 'node_modules/.bin/playroom')
  await run(process.execPath, [checker, 'check', 'dist', '--base', '/playroom/'], options)
  const site = await exampleServer(undefined, pathToFileURL(join(cwd, 'dist') + '/'))
  try { await execute(dir, site.base) } finally { site.server.close() }
}

async function record(name, sample, visit, expectedSteps) {
  const dir = join(root, name)
  await mkdir(dir)
  await symlink(resolve('node_modules'), join(dir, 'node_modules'), 'junction')
  const p = await browser.newPage({ viewport:{ width:1280, height:860 } })
  p.setDefaultTimeout(8000)
  async function download(selector, filename) {
    const [file] = await Promise.all([p.waitForEvent('download'), p.click(selector)])
    await file.saveAs(join(dir, filename))
    return file.suggestedFilename()
  }
  await p.goto(live.base + 'docs/research/layout-lab/connected.html#cloud-nine')
  if (sample) {
    await p.setInputFiles('#import', {
      name:'drawing.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(sample)),
    })
    await p.waitForFunction(title => document.title.startsWith(title), sample.title)
  }
  await p.click('#rehearse')
  const frame = p.frameLocator('#rehearsalFrame')
  let steps = 0
  async function check(action) {
    await action
    await p.locator('#rehearsalSteps li').nth(steps++).waitFor({state:'attached'})
  }
  await p.waitForSelector('#rehearsalRotate:enabled')
  await visit(frame, check, p)
  await p.click('#rehearsalKeep')
  await p.click('#rehearsalClose')
  await p.reload()
  await p.click('#rehearse')
  await p.waitForSelector('#rehearsal[data-mode="saved"]')
  const file = await download('#rehearsalDownload', 'visit.spec.mjs')
  assert.match(file, /\.spec\.mjs$/)
  const source = await readFile(join(dir, 'visit.spec.mjs'), 'utf8')
  const journey = JSON.parse(source.split('\nconst journey = ')[1].split('\n\n')[0])
  assert.equal(journey.steps.length, expectedSteps ?? steps)
  await p.click('#rehearsalClose')
  await p.click('#save')
  await download('#json', 'project.json')
  const drawing = JSON.parse(await readFile(join(dir, 'project.json'), 'utf8'))
  assert.ok(!('rehearsal' in drawing))
  await download('#html', 'scene.html')
  assert.doesNotMatch(await readFile(join(dir, 'scene.html'), 'utf8'), /rehearsalPlayer|rehearsalSteps/)
  if (rebuild) await download('#astroZip', 'project.zip')
  await p.close()
  await execute(dir)
  if (rebuild) await astro(dir)
  console.log(name, journey.steps.length, 'exported steps passed on', rebuild ? 'offline HTML and Astro' : 'offline HTML')
  return { dir, journey }
}

try {
  const { dir, journey } = await record('cloud-nine', null, async (frame, check, page) => {
    await check(frame.locator('[data-pr-directory] [data-pr-go=mail]').press('Enter'))
    await check(frame.locator('dialog[open] button').press('Escape'))
    await check(frame.locator('#drawing button[data-key=studio]').click())
    await check(frame.locator('#studio [data-pr-go=mail]').press('Space'))
    await check(frame.locator('dialog[open] [data-pr-close]').click())
    await check(frame.locator('#studio [data-pr-go=home]').click())
    await check(frame.locator('input[type=range]').press('End'))
    await check(page.click('#rehearsalPhone'))
    await check(frame.locator('#drawing button[data-key=sky]').press('Enter'))
    await check(page.click('#rehearsalRotate'))
  })
  assert.equal(journey.steps[0].keypress, 'Enter')
  assert.equal(journey.steps[2].method, 'pointer')
  assert.equal(journey.steps[3].keypress, 'Space')
  assert.equal(journey.steps[0].after.earned, 'mail')

  const html = await readFile(join(dir, 'scene.html'), 'utf8')
  // A wrong but still focused control and a different key at the same count
  // must both fail the actual test a visitor downloads.
  for (const [name, script, expected] of [
    ['focus', "document.addEventListener('close', () => document.querySelector('input').focus(), true)", /Return focus after closing mail/],
    ['discovery', "document.addEventListener('pr:visit', () => document.querySelector('output').dataset.prFound = 'wrong-key')", /wrong-key/],
  ]) {
    const file = join(dir, name + '.html')
    await writeFile(file, html.replace('</body>', '<script>' + script + '</script></body>'))
    await assert.rejects(execute(dir, url(file)), error => {
      assert.match(error.stdout || '', expected)
      return true
    }, name + ' regression should fail the downloaded test')
  }
  console.log('Wrong return target and swapped discovery key both failed as expected.')

  // The Astro template omits both the directory and progress for this drawing.
  const drawing = {
    format:'playroom-connected', version:1, title:'Ada’s "case" · ` ${throwError()} 🎨',
    parameter:'Daylight', value:25,
    wide:{width:600, height:320, layers:[
      {type:'control', key:'desk', label:'Desk', x:300, y:160, width:120, height:90},
      {type:'control', key:'star', label:'Star', destination:'star-page', x:115, y:160, width:110, height:90},
    ]},
  }
  await record('drawing', drawing, async (frame, check) => {
    await check(frame.locator('#drawing button[data-key=desk]').press('Enter'))
    await check(frame.locator('#drawing button[data-key=star]').press('Enter'))
    await check(frame.locator('input[type=range]').press('End'))
  })

  // Switching artwork removes the opener. Focus should land on the selected
  // sign. Verify its web link, then clip the rest of the visit.
  const desk = drawing.wide.layers[0]
  const outside = {
    ...drawing, title:'Other exhibits',
    wide:{ ...drawing.wide, layers:[{ ...desk, destination:'guide' }] },
    tall:{ width:320, height:600, layers:[
      { ...desk, key:'door', label:'Door', x:160, y:300, destination:'archive' },
    ] },
    destinations:[
      { kind:'dialog', id:'guide', title:'Guide' },
      { kind:'link', id:'archive', title:'Archive', href:'./archive.html' },
    ],
  }
  const trip = await record('outside', outside, async (frame, check, page) => {
    await check(frame.locator('#drawing button[data-key=desk]').press('Enter'))
    await check(page.click('#rehearsalPhone'))
    await check(frame.locator('dialog[open] button').press('Escape'))
    await check(frame.locator('#drawing button[data-key=door]').press('Enter'))
    await check(frame.locator('input[type=range]').press('End'))
  }, 4)
  assert.equal(trip.journey.steps.at(-1).external, './archive.html')
} catch (error) {
  console.error(error.stdout || error)
  throw error
} finally {
  await browser.close()
  live.server.close()
  await rm(root, { recursive:true, force:true })
}
