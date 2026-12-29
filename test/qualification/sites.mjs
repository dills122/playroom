// Replay the three independent first-build projects against one candidate.
// Their own plain HTML, artwork and copy scripts live under sites/. No bundles,
// tarballs or installed dependencies belong there.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import fc from 'fast-check'

const fixtures = fileURLToPath(new URL('sites/', import.meta.url))
const theme = resolve(process.env.PLAYROOM_QA_THEME || join(fixtures, '../../..'))
const out = process.env.PLAYROOM_QA_OUT
const engines = [chromium, firefox, webkit]
const seed = Number(process.env.PLAYROOM_QA_SEED ?? 18017)
// Straddle the map's 34rem and 50rem media queries. Also force a directory
// fallback, then return to the tour's original phone viewport.
const widths = [
  320,
  543,
  545,
  799,
  801,
  1280,
  ...fc.sample(fc.integer({ min: 320, max: 1280 }), { seed, numRuns: 4 }),
  185,
  375,
]
const sites = [
  {
    name: 'orbit',
    second: 'hunt.html',
    title: 'Orbit Scouts',
    components: ['pr-connected', 'pr-picker', 'pr-sequence', 'pr-path', 'pr-progress'],
    detail:
      widths.length +
      ' resizes per engine, seed ' +
      seed +
      '. Checked caption hits, compact directory, history, lens, retry and progress after reload.',
    run: orbit,
  },
  {
    name: 'marsh',
    second: 'notebook.html',
    title: 'Wigglewater Swamp Field Center',
    components: ['pr-catalog', 'pr-sequence', 'pr-drawer'],
    detail:
      'Checked focus after pointer and keyboard activation, filtered results, empty state, reset and saved clues in the notebook.',
    run: marsh,
  },
  {
    name: 'press',
    second: 'print.html',
    title: 'Inkbug Press',
    components: ['pr-picker', 'pr-sequence', 'pr-swatch', 'pr-toast', 'pr-choice'],
    detail:
      'Checked a fictional nickname, ink and club selection, Undo, the print room link, blank extras and print styles.',
    run: press,
  },
]

async function build(site, temp) {
  const cwd = join(temp, site.name)
  await cp(join(fixtures, site.name), cwd, { recursive: true })
  // The original builders read node_modules/playroom-theme. Point that path
  // at this run's installation; the symlink never reaches the static output.
  await mkdir(join(cwd, 'node_modules'))
  await symlink(theme, join(cwd, 'node_modules/playroom-theme'), 'junction')
  const node = (...args) =>
    execFileSync(process.execPath, args, { cwd, stdio: 'inherit', timeout: 30000 })
  node(site.name === 'marsh' ? 'copy.cjs' : 'build.cjs')
  const { bin } = JSON.parse(await readFile(join(theme, 'package.json'), 'utf8'))
  node(join(theme, bin.playroom), 'check', 'index.html', site.second)
  await rm(join(cwd, 'node_modules'), { recursive: true })
}

// Only these generated files can be requested through the loopback server.
// The report receives the very same bytes that passed the browser tests.
const types = {
  '.html': 'text/html; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.txt': 'text/plain',
}
async function assets(temp) {
  const files = new Map()
  for (const path of await readdir(temp, { recursive: true })) {
    const type = types[extname(path)] || (path.endsWith('LICENSE') && 'text/plain')
    if (type)
      files.set('/sites/' + path.split(sep).join('/'), {
        type,
        body: await readFile(join(temp, path)),
      })
  }
  return files
}

async function fits(page) {
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    'viewport overflow'
  )
}

async function resizeMap(page) {
  const names = ['mars', 'jupiter', 'neptune', 'moon', 'saturn']
  let selected = 'moon'
  for (const [index, width] of widths.entries()) {
    await page.setViewportSize({ width, height: 780 })
    // Let ResizeObserver and the next layout pass run before measuring.
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())))
    )
    const directory = page.locator('#worlds')
    assert.equal(
      await directory.locator('[aria-pressed=true]').getAttribute('data-key'),
      selected,
      'selection at ' + width
    )
    const key = names[index % names.length]
    if (width === 185) {
      await page.locator('#map[data-directory]').waitFor({ state: 'attached' })
      await directory.locator('[data-key=' + key + ']').press('Enter')
    } else {
      await fits(page)
      const targets = await page.locator('#map button').evaluateAll((buttons) =>
        buttons.map((button) => {
          const { width, height } = button.getBoundingClientRect()
          return Math.min(width, height)
        })
      )
      assert.ok(targets.length === 5 && Math.min(...targets) >= 44, 'map hit areas at ' + width)
      const label = page.locator('#spot-' + key + ' text')
      await label.scrollIntoViewIfNeeded()
      const box = await label.boundingBox()
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    }
    assert.equal((await page.innerText('#world')).toLowerCase(), key, 'activation at ' + width)
    selected = key
  }
}

async function orbit(page) {
  await resizeMap(page)
  await page.locator('#map').getByRole('button', { name: 'Saturn' }).click()
  await page.getByRole('button', { name: 'Flyby' }).click()
  await page.locator('#next').press('Enter')
  assert.equal(await page.innerText('#world'), 'Neptune')
  assert.ok(page.url().endsWith('#orbit/neptune/flyby'))
  await page.goBack()
  await page.waitForFunction(() => document.querySelector('#world').innerText === 'Saturn')
  await page.getByRole('link', { name: 'Signal Hunt' }).click()
  const signals = page.locator('#signals button')
  await signals.first().press('Enter')
  assert.match(await page.title(), /^Signal Hunt/)
  const question = page.getByRole('dialog')
  await question.getByRole('button', { name: 'Mars' }).click()
  assert.match(await question.getByRole('status').innerText(), /widest rings/)
  assert.equal(await page.getAttribute('#progress', 'value'), '0')
  await question.getByRole('button', { name: 'Saturn' }).click()
  await question.getByRole('button', { name: 'Back to signals' }).click()
  await page.reload()
  await signals.nth(1).waitFor()
  assert.equal(await page.getAttribute('#progress', 'value'), '1')
  assert.ok(await signals.nth(1).isEnabled())
}

async function marsh(page) {
  await page.fill('#search', 'birds')
  await page.getByRole('button', { name: 'Next animal' }).press('Enter')
  assert.equal(await page.innerText('#name'), 'Wood duck')
  await page.click('#save')
  const look = page.getByRole('button', { name: 'Look closer' })
  const drawer = page.getByRole('dialog')
  for (const input of ['pointer', 'keyboard']) {
    if (input === 'pointer') await look.click()
    else await look.press('Enter')
    await drawer.waitFor()
    assert.match(await drawer.innerText(), /wood duck/i)
    await page.keyboard.press('Escape')
    await drawer.waitFor({ state: 'hidden' })
    assert.ok(
      await look.evaluate((button) => button === document.activeElement),
      input + ' focus return'
    )
  }
  await page.fill('#search', 'zeroresults')
  await page.getByRole('button', { name: 'Show all animals' }).click()
  await page.waitForSelector('#subject')
  assert.equal(await page.innerText('#position'), '1 / 8')
  await page.getByRole('link', { name: /My notebook/ }).click()
  await page.locator('#clues summary').press('Enter')
  assert.match(await page.title(), /^My notebook/)
  assert.equal(await page.innerText('#clues details h3'), 'Wood duck')
  await page.getByRole('button', { name: 'Remove card' }).click()
  assert.ok(await page.isVisible('#blank'))
  assert.equal(await page.locator('#clues .clue').count(), 0)
}

async function press(page) {
  await page.getByLabel('Your nickname').fill('Lemon')
  await page.getByRole('button', { name: 'Bug', exact: true }).click()
  await page.getByRole('button', { name: 'Watermelon' }).click()
  await page.getByRole('button', { name: 'Next club' }).press('Enter')
  await page.waitForSelector('#clubs [data-key=moon][aria-pressed=true]')
  const draft = await page.innerText('#sheet')
  assert.match(draft, /Lemon/i)
  await page.click('#shuffle')
  assert.notEqual(await page.innerText('#sheet'), draft)
  await page.getByRole('button', { name: 'Undo' }).click()
  assert.equal(await page.innerText('#sheet'), draft)
  await page.getByRole('link', { name: 'Print room', exact: true }).click()
  await page.locator('#copies').getByRole('button', { name: '4' }).click()
  assert.match(await page.title(), /^Print room/)
  assert.equal((await page.innerText('#sheet')).match(/Lemon/gi)?.length, 4)
  await page.check('#blank')
  assert.equal((await page.innerText('#sheet')).match(/Lemon/gi)?.length, 1)
  await fits(page)
  await page.setViewportSize({ width: 794, height: 1123 })
  await page.emulateMedia({ media: 'print' })
  assert.ok(await page.isVisible('#sheet'))
  assert.ok(await page.isHidden('#print'))
}

async function tour(browser, site, origin) {
  const page = await browser.newPage({ viewport: { width: 1160, height: 830 } })
  const problems = []
  page.setDefaultTimeout(5000)
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  page.on('requestfailed', (request) =>
    problems.push(request.url() + ' ' + request.failure()?.errorText)
  )
  page.on('response', (res) => {
    if (res.status() >= 400) problems.push(res.url())
  })
  try {
    await page.addInitScript(() =>
      document.addEventListener('pr-error', (event) => {
        throw event.detail.error
      })
    )
    await page.goto(origin + '/sites/' + site.name + '/index.html')
    await page.evaluate(() => document.fonts.ready)
    assert.ok((await page.title()).includes(site.title))
    if (site.name === 'orbit') await page.waitForSelector('#map[data-arranged] button')
    await fits(page)
    await page.setViewportSize({ width: 375, height: 780 })
    await fits(page)
    await site.run(page)
    assert.equal(new URL(page.url()).pathname, '/sites/' + site.name + '/' + site.second)
    await fits(page)
    assert.deepEqual(problems, [])
  } catch (error) {
    throw new Error(site.title + ' ' + browser.browserType().name() + ' ' + problems.join(', '), {
      cause: error,
    })
  } finally {
    await page.close()
  }
}

const temp = await mkdtemp(join(tmpdir(), 'playroom-first-builds-'))
try {
  for (const site of sites) await build(site, temp)
  const files = await assets(temp)
  const server = createServer((req, res) => {
    const asset = files.get(req.url.split('?')[0])
    if (asset) res.writeHead(200, { 'Content-Type': asset.type }).end(asset.body)
    else res.writeHead(404).end()
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    for (const engine of engines) {
      const browser = await engine.launch()
      try {
        for (const site of sites) {
          await tour(browser, site, 'http://127.0.0.1:' + server.address().port)
          console.log(engine.name(), site.title, 'passed')
        }
      } finally {
        await browser.close()
      }
    }
  } finally {
    server.close()
  }
  if (out) {
    for (const [path, { body }] of files) {
      const file = join(out, path)
      await mkdir(dirname(file), { recursive: true })
      await writeFile(file, body)
    }
    const rows = sites.map(({ title, components, detail, name }) => ({
      title,
      components,
      detail,
      engines: engines.map((engine) => engine.name()),
      url: 'sites/' + name + '/index.html',
    }))
    await writeFile(join(out, 'sites.json'), JSON.stringify(rows, null, 2) + '\n')
  }
} finally {
  await rm(temp, { recursive: true, force: true })
}
