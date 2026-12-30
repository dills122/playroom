// Replay one authored route in Preview, offline HTML and the unpacked starter ZIP.
// --rebuild also installs the exported Astro project and visits its compiled output.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const run = promisify(execFile)
const engines = process.argv.includes('--chromium') ? [chromium]
  : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]
const wide = { width: 1280, height: 860 }
const tall = { width: 390, height: 844 }
const root = await mkdtemp(join(tmpdir(), 'playroom-parity-'))
const lab = await exampleServer()
let built

async function edit(page) {
  await page.goto(lab.base + 'docs/research/layout-lab/connected.html#bubble-bay')
  await page.click('#wide')
  await page.click('#buildSite')
  // Two discoveries share a dialog. Only one has an explicit key.
  await page.selectOption('#linkSign', 'Cave')
  await page.selectOption('#linkRoute', 'Reef')
  await page.click('#discoverOptions summary')
  await page.fill('#linkDiscovery', 'cave-file')
  await page.click('#linkApply')
  assert.match(await page.textContent('#linkStatus'), /both layouts/)
  // The route still exists in tall, but wide Lab should now only select itself.
  await page.selectOption('#linkSign', 'Lab')
  await page.uncheck('#linkBoth')
  await page.click('#unlink')
  await page.click('#roomBox form button')
}

async function download(page, button, file) {
  const [item] = await Promise.all([page.waitForEvent('download'), page.click(button)])
  await item.saveAs(file)
}

async function astro(page) {
  const zip = join(root, 'astro.zip')
  const cwd = join(root, 'consumer')
  await download(page, '#astroZip', zip)
  await run('unzip', ['-q', zip, '-d', cwd])
  const pkg = JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8'))
  assert.equal(pkg.dependencies['playroom-theme'], 'file:playroom-theme.tgz')
  const archive = await readFile(join(cwd, 'playroom-theme.tgz'))
  assert.ok(archive.equals(await readFile('starters/playroom-theme.tgz')))
  const options = { cwd, env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } }
  await run('npm', ['install', '--no-audit', '--no-fund'], options)
  await run('npm', ['run', 'build', '--', '--base', '/playroom/'], options)
  return exampleServer(undefined, pathToFileURL(join(cwd, 'dist') + '/'))
}

async function visit(scene, resize, reload) {
  const hit = key => scene.locator('#drawing button[data-key="' + key + '"]')
  const count = () => scene.locator('output').textContent()
  async function open(button, id) {
    await button.press('Enter')
    const dialog = scene.locator('#' + id + '[open]')
    await dialog.waitFor()
    await dialog.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await button.and(scene.locator(':focus')).waitFor()
    return count()
  }
  await hit('Lab').waitFor()
  const route = { start: await count() }
  route.cave = await open(hit('Cave'), 'Reef')
  if (reload) {
    // Restore the explicit Cave discovery, not just the Reef dialog it opened.
    await reload()
    await hit('Lab').waitFor()
    assert.equal(await count(), route.cave, 'Keep the Cave stamp across page loads')
  }
  route.repeat = await open(hit('Cave'), 'Reef')
  route.menu = await open(scene.locator('[data-pr-directory] [data-pr-go="Reef"]'), 'Reef')
  route.reef = await open(hit('Reef'), 'Reef')
  await hit('Lab').press('Enter')
  route.wideDialog = await scene.locator('dialog[open]').evaluateAll(nodes => nodes.map(n => n.id))
  // Finish recording both regressions even if the wide sign opened a dialog.
  if (route.wideDialog.length) await scene.locator('dialog[open]').press('Escape')
  route.wideSelected = await hit('Lab').getAttribute('aria-pressed')
  route.wideCount = await count()
  await resize(tall)
  await scene.locator('#drawing [data-key="Lab"][data-destination="Lab"]').waitFor()
  route.tallLab = await open(hit('Lab'), 'Lab')
  route.last = await open(hit('Wreck'), 'Wreck')
  return route
}

const expected = {
  start: '0 of 4 found',
  cave: '1 of 4 found',
  repeat: '1 of 4 found',
  menu: '2 of 4 found',
  reef: '2 of 4 found',
  wideDialog: [],
  wideSelected: 'true',
  wideCount: '2 of 4 found',
  tallLab: '3 of 4 found',
  last: '4 of 4 found',
}

async function verify(engine) {
  const browser = await engine.launch()
  try {
    const context = await browser.newContext({ viewport: wide })
    context.setDefaultTimeout(8000)
    const errors = []
    context.on('weberror', error => errors.push(error.error().message))
    const page = await context.newPage()
    await edit(page)
    await page.click('#preview')
    const routes = {}
    routes.preview = await visit(page.frameLocator('#sitePreview iframe'), () => page.click('#previewSize'))
    await page.click('#closePreview')
    await page.click('#save')
    const file = join(root, engine.name() + '.html')
    await download(page, '#html', file)
    const readSite = async (url, restore = false) => {
      const site = await context.newPage()
      await site.goto(url)
      const result = await visit(site, size => site.setViewportSize(size), restore && (() => site.reload()))
      await site.close()
      return result
    }
    routes.offline = await readSite(pathToFileURL(file).href)
    const zip = join(root, engine.name() + '.zip')
    const path = join(root, engine.name())
    await download(page, '#zip', zip)
    await run('unzip', ['-q', zip, '-d', path])
    const dir = pathToFileURL(path + '/')
    const starter = await exampleServer(dir, dir)
    try { routes.starter = await readSite(starter.base, true) }
    finally { starter.server.close() }
    if (process.argv.includes('--rebuild')) {
      built ??= await astro(page)
      routes.astro = await readSite(built.base)
    }
    assert.deepEqual(errors, [])
    assert.deepEqual(routes, Object.fromEntries(Object.keys(routes).map(name => [name, expected])))
    console.log(engine.name(), Object.keys(routes).join(', '), 'shared dialogs, keyboard focus and responsive links passed')
  } finally { await browser.close() }
}

try {
  for (const engine of engines) await verify(engine)
} finally {
  built?.server.close()
  lab.server.close()
  await rm(root, { recursive: true, force: true })
}
