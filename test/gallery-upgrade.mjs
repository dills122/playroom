// Compare what visitors get with an installed release. Run from the repository root.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { install } from './after-school-consumer/install.mjs'
import { chromium, firefox, webkit } from 'playwright'
import { checkRoutes } from './gallery-routes.mjs'
import demos from '../gallery/catalog.js'
import { exampleServer } from './worlds/server.mjs'

const read = file => JSON.parse(readFileSync(file))
const control = 'test/after-school-consumer'
const candidate = process.argv.includes('--candidate')
const project = candidate ? fileURLToPath(install('starters/playroom-theme.tgz')) : process.env.PLAYROOM_CONSUMER || control
const installed = resolve(project, 'node_modules/playroom-theme')
const version = read(installed + '/package.json').version
const archive = readFileSync('starters/playroom-theme.tgz')
const integrity = 'sha512-' + createHash('sha512').update(archive).digest('base64')
const visitors = new Set(demos.map(d => d.path))
const sites = demos.filter(d => d.path.startsWith('sites/')).map(d => d.path.split('/')[1])
const engines = { chromium, firefox, webkit }
const engine = process.argv.slice(2).find(arg => arg !== '--candidate') || 'chromium'
assert.ok(Object.hasOwn(engines, engine), 'Choose chromium, firefox or webkit')
const sizes = [[1366,768], [375,740], [740,375], [320,568]]

function checkPackages() {
  assert.equal(version, read('package.json').version, 'The installed gallery package is stale')
  // The six independent npm projects must still install before a new tag exists.
  // Keep the published controls pinned together and audit the candidate separately.
  const baseline = read(control + '/package-lock.json').packages['node_modules/playroom-theme']
  assert.equal(read('examples/astro-radio/package.json').dependencies['playroom-theme'], baseline.version, 'Pinecone FM')
  if (!candidate) {
    assert.equal(baseline.version, version)
    assert.equal(baseline.integrity, integrity)
  }
  assert.equal(visitors.size, demos.length, 'Duplicate gallery path')
  for (const path of [control, ...sites.map(id => 'test/sites/' + id)]) {
    const lock = read(path + '/package-lock.json').packages['node_modules/playroom-theme']
    assert.equal(read(path + '/package.json').dependencies['playroom-theme'], baseline.version, path)
    assert.equal(lock.version, baseline.version, path)
    assert.equal(lock.integrity, baseline.integrity, path + ' uses a different public package')
  }
  for (const zip of ['astro/pinecone-fm','bubble-bay/bubble-bay','moon-mail/moon-mail']) {
    const extract = name => execFileSync('unzip', ['-p', 'starters/' + zip + '.zip', name], {maxBuffer: 4e6})
    const lock = JSON.parse(extract('package-lock.json')).packages['node_modules/playroom-theme']
    assert.equal(lock.version, version, zip)
    assert.equal(lock.integrity, integrity, zip)
    assert.ok(archive.equals(extract('playroom-theme.tgz')), zip)
  }
  for (const dir of ['src', 'dist', 'fonts']) {
    for (const name of readdirSync(installed + '/' + dir, {recursive:true, withFileTypes:true})) {
      if (!name.isFile()) continue
      const path = (name.parentPath + '/' + name.name).slice(installed.length + 1)
      assert.ok(readFileSync(path).equals(readFileSync(installed + '/' + path)), path + ' differs from the installed package')
    }
  }
  console.log(`Playroom ${version} from ${candidate ? 'starter archive' : 'npm'} · three ZIPs, source, dist and fonts match. ${sites.length} projects and After School pin ${baseline.version}.`)
}

function pages(dir) {
  return readdirSync(dir, {withFileTypes:true}).flatMap(entry => {
    const path = dir + '/' + entry.name
    if (entry.isDirectory()) return ['node_modules','dist','.astro'].includes(entry.name) ? [] : pages(path)
    return entry.name.endsWith('.html') ? [path] : []
  })
}

checkPackages()
const queue = [...new Set([...visitors, ...['adventures','after-school','capsule','examples','sites','starters','web','worlds'].flatMap(pages),
  'gallery/index.html','wireframes/index.html','showcase/index.html'])]
const browser = await engines[engine].launch()
const live = await exampleServer(pathToFileURL(installed + '/'))
const results = []
async function inspect(path) {
  const page = await browser.newPage({viewport:{width:sizes[0][0],height:sizes[0][1]}, serviceWorkers:'block'})
  const errors = new Set(), assets = new Set()
  page.on('pageerror', error => errors.add(error.message))
  page.on('response', response => {
    const url = response.url().slice(live.base.length)
    if (response.status() >= 400) errors.add(response.status() + ' ' + url)
    if (/^(dist|fonts)\//.test(url)) assets.add(url)
  })
  const row = { path, gallery:visitors.has(path), overflow:[] }
  try {
    await page.goto(live.base + path, {timeout:20000})
    await page.evaluate(() => document.fonts.ready)
    for (const [width,height] of sizes) {
      await page.setViewportSize({width,height})
      // Measure during resize. Waiting for the page to settle hid stale coordinates
      // in directed layouts on WebKit when going from landscape to portrait.
      const state = await page.evaluate(async () => {
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
        const doc = document.documentElement
        const root = document.body
        return { excess: doc.scrollWidth - doc.clientWidth, title:document.title,
          visible:root.innerText.trim().length > 0,
          tags:[...new Set([...document.querySelectorAll('*')].map(el => el.localName).filter(name => name.startsWith('pr-')))],
          classes:[...new Set([...document.querySelectorAll('[class]')].flatMap(el => [...el.classList]).filter(name => name.startsWith('pr-')))] }
      })
      if (state.excess > 1) row.overflow.push([width, height, state.excess])
      if (!state.visible || !state.title) errors.add('missing text or title')
      row.title = state.title
      row.classes = state.classes
      row.tags = state.tags
    }
    if (row.gallery && !path.startsWith('sites/') && ![...assets].some(url => /^dist\/.*\.css/.test(url)))
      errors.add('No shared Playroom stylesheet')
  } catch (error) { errors.add(error.message) }
  finally { await page.close() }
  row.errors = [...errors]
  row.assets = [...assets]
  results.push(row)
  if (results.length % 50 === 0) console.log(engine, results.length, 'pages checked')
  if (row.errors.length || row.overflow.length) console.error(path, row.errors, row.overflow)
}
async function worker() {
  while (queue.length) await inspect(queue.shift())
}
try {
  await Promise.all([worker(),worker(),worker()])
  results.sort((a,b) => a.path.localeCompare(b.path))
  if (process.env.PLAYROOM_REPORT) writeFileSync(process.env.PLAYROOM_REPORT, JSON.stringify(results, null, 2))
  const failed = results.filter(row => row.errors.length || row.overflow.length)
  console.log(`${engine}: ${visitors.size} gallery sites, ${results.length} pages × ${sizes.length} viewports, ${failed.length} failed`)
  if (failed.length) process.exitCode = 1
  if (engine === 'chromium') await checkRoutes(browser, live.base)
} finally { await browser.close(); live.server.close() }
