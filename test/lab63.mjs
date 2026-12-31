// --rebuild performs an actual consumer install and Astro build on Node 24.
// Ordinary engine checks only need the root dependencies and the shipped assets.
import { chromium, firefox, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { exampleServer } from './worlds/server.mjs'

const engines = process.argv.includes('--chromium') ? [chromium]
  : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]
const source = JSON.parse(await readFile('starters/bubble-bay/bubble-bay.json', 'utf8'))
const live = await exampleServer()
const lab = 'docs/research/layout-lab/connected.html'
const archive = 'playroom-theme.tgz'
let built
async function zip(page, dest, bundled = true) {
  const result = page.waitForEvent('download')
  await page.click('#astroZip')
  const download = await result
  assert.match(download.suggestedFilename(), /-astro\.zip$/)
  execFileSync('unzip', ['-q', await download.path(), '-d', dest])
  const read = name => readFile(join(dest, name), 'utf8')
  const manifest = JSON.parse(await read('package.json'))
  assert.equal(manifest.dependencies.astro, '7.5.3')
  assert.equal(manifest.dependencies['playroom-theme'], bundled ? 'file:' + archive : JSON.parse(await readFile('package.json', 'utf8')).version)
  if (bundled)
    assert.ok((await readFile(join(dest, archive))).equals(await readFile('starters/' + archive)))
  assert.match(await read('src/pages/index.astro'), /playroom-theme\/connected\.css/)
  assert.match(await read('src/scene.js'), /playroom-theme\/scene-links/)
  return JSON.parse(await read('project.json'))
}
async function build(dir) {
  const config = { cwd: dir, env: { ...process.env, ASTRO_TELEMETRY_DISABLED:'1' }, stdio:'inherit' }
  execFileSync('npm', ['install', '--no-audit', '--no-fund'], config)
  execFileSync('npm', ['run', 'build', '--', '--base', '/playroom/'], config)
  return exampleServer(undefined, pathToFileURL(join(dir, 'dist') + '/'))
}
async function explore(scene) {
  const hit = key => scene.locator('#drawing button[data-key="' + key + '"]')
  await hit('studio').click()
  await scene.locator('#studio').waitFor()
  assert.match(await scene.locator('#studio').innerText(), /Cloud Nine FM/)
  await scene.locator('[data-pr-directory] [data-pr-go="home"]').click()
  await hit('mail').click()
  await scene.locator('dialog[open]').waitFor()
  await scene.locator('dialog[open]').press('Escape')
  await hit('sky').click()
  await scene.locator('#destination').waitFor()
  assert.match(await scene.locator('#destination').textContent(), /Weather/)
  assert.match(await scene.locator('output').textContent(), /3 (of|\/) 3/)
}
async function test(engine, path) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage({ viewport:{width:1280,height:860} })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.setDefaultTimeout(8000)
    await page.goto(live.base + lab + '#cloud-nine')
    await page.waitForSelector('#fields .action-card.linked')
    assert.match(await page.textContent('#fields .action-card'), /Room → On Air/)
    assert.equal(await page.textContent('#checkCount'), '3 of 3 linked in wide')
    const scene = page.frameLocator('#sitePreview iframe')
    await page.click('#preview')
    await explore(scene)
    await page.click('#previewSize')
    await page.click('#restartPreview')
    await scene.locator('output', {hasText:'0 of 3'}).waitFor()
    await scene.locator('[data-pr-directory] [data-pr-go="sky"]').click()
    assert.equal(await scene.locator('output').textContent(), '1 of 3 found')
    await scene.locator('#drawing button[data-key="studio"]').click()
    await scene.locator('#studio').waitFor()
    await page.click('#closePreview')
    await page.click('#save')
    const exported = await zip(page, path)
    assert.equal(exported.title, 'Cloud Nine')
    if (process.argv.includes('--rebuild')) {
      built ??= await build(path)
      const app = await browser.newPage()
      app.setDefaultTimeout(6500)
      app.on('pageerror', e => errors.push(e.message))
      await app.goto(built.base)
      await explore(app)
      assert.equal(await app.locator('input').inputValue(), String(exported.value))
      await app.close()
    }
    await page.click('#downloads form button')
    await page.click('.action-card button:first-of-type')
    assert.equal(await page.inputValue('#linkRoute'), 'studio')
    await page.selectOption('#linkRoute', 'mail')
    await page.click('#discoverOptions summary')
    await page.fill('#linkDiscovery', 'broadcast')
    await page.click('#linkApply')
    assert.match(await page.textContent('#linkStatus'), /both layouts/)
    await page.selectOption('#linkSign', 'sky')
    await page.click('#discoverOptions summary')
    await page.fill('#linkDiscovery', 'broadcast')
    await page.click('#linkApply')
    assert.match(await page.textContent('#linkStatus'), /Discovery already used/)
    await page.fill('#linkDiscovery', '')
    await page.selectOption('#linkKind', 'link')
    await page.fill('#linkHref', 'https://example.org/weather/')
    await page.click('#linkApply')
    await page.click('#roomBox form button')
    assert.match(await page.textContent('.action-card'), /Pop-up window → Fan Mail/)
    await page.click('.action-card button:last-of-type')
    await scene.locator('dialog[open]').waitFor()
    await page.click('#closePreview')
    await page.click('#preview')
    await scene.locator('#drawing button[data-key="sky"]').click()
    assert.match(await scene.locator('#destination').textContent(), /https:\/\/example.org\/weather\//)
    await page.click('#closePreview')
    await page.setViewportSize({width:360,height:790})
    await page.click('.starter[data-key="bubble-bay"]')
    await page.locator('#checkCount',{hasText:'4 of 4'}).waitFor()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),360)
    await page.click('#preview')
    await scene.locator('#drawing button[data-key="Reef"]').waitFor()
    assert.deepEqual(JSON.parse(await scene.locator('#project').textContent()),source)
    await page.click('#closePreview')
    const broken = structuredClone(source)
    const [a,b,c] = broken.wide.layers.filter(l => l.destination)
    a.discovery = b.discovery = 'shell'
    delete a.destination
    b.destination = 'lost'
    c.hidden = true
    await page.setInputFiles('#import', { name:'broken.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(broken)) })
    await page.locator('#checkCount',{hasText:'Check'}).waitFor()
    await page.click('#checkCount')
    const notes = await page.innerText('#routeIssues')
    for (const phrase of ['A discovery needs', 'already belongs', 'Missing destination', 'Hidden sign', 'Different action', 'Different discovery'])
      assert.ok(notes.includes(phrase), notes)
    await page.locator('#routeIssues button',{hasText:'Missing destination'}).click()
    assert.match(await page.textContent('.action-card'), /Missing link → lost/)
    await page.click('#save')
    await page.click('#astroZip')
    assert.match(await page.textContent('#astroStatus'), /Fix duplicate discovery/)
    await page.goto(new URL('../' + lab + '#cloud-nine',import.meta.url).href)
    await page.click('#save')
    await zip(page, join(path,'fallback'),false)
    assert.deepEqual(errors,[])
    console.log(engine.name(), 'illustrated starters, inspector, diagnostics, preview, Astro ZIP and offline fallback passed')
  } finally { await browser.close() }
}
const root = await mkdtemp(join(tmpdir(),'pr-lab63-'))
try {
  for (const engine of engines) await test(engine, join(root, engine.name()))
} finally {
  built?.server.close()
  live.server.close()
  await rm(root, {recursive:true,force:true})
}
