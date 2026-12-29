// Start where an author does. Search the real guide, then use its output outside the repo.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { buildSync } from 'esbuild'
import { chromium, firefox, webkit } from 'playwright'

const folder = mkdtempSync(join(tmpdir(), 'playroom-build-path-'))
const guide = pathToFileURL(resolve('docs/components/index.html')).href
const npm = (args, cwd = folder) => execFileSync('npm', args, { cwd, encoding: 'utf8' })
const read = (file) => readFileSync(join(folder, file), 'utf8')
const write = (file, source) => writeFileSync(join(folder, file), source)
const names = ['connected', 'picker', 'sequence']
const errors = []
const listen = (p) => {
  p.setDefaultTimeout(5500)
  p.on('pageerror', e => errors.push(e.message))
  p.on('requestfailed', r => errors.push(r.url()))
  return p.addInitScript(() => {
    document.addEventListener('pr-error', e => { throw e.detail.error })
  })
}

async function buildFromGuide(page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      async writeText(value) { window.copied = value },
    } })
  })
  await page.goto(guide)
  const { elements } = JSON.parse(readFileSync('catalog.json', 'utf8'))
  for (const [tag, spec] of Object.entries(elements)) {
    if (!spec.binding) continue
    // A class pasted with the tag should never take precedence over the tag.
    const target = tag === 'pr-' + spec.guide ? '#' + spec.guide : '../elements/index.html#' + tag
    for (const term of [tag, '<' + tag + ' class="pr-nav">']) {
      await page.fill('#find', term)
      assert.equal(await page.locator('#catalog a').first().getAttribute('href'), target, term)
    }
  }
  for (const [term, target] of [['whenReady', 'trail-guide'], ['pair a picture with a menu', 'connected'], ['<pr-picker>', 'picker']]) {
    await page.fill('#find', term)
    assert.equal(await page.locator('#catalog a').first().getAttribute('href'), '#' + target, term)
  }
  for (const id of names) {
    const tag = 'pr-' + id
    await page.fill('#find', tag)
    assert.equal(await page.locator('#catalog a').first().getAttribute('href'), '#' + id, tag)
    await page.press('#find', 'Enter')
    await page.frameLocator('#example').locator(tag + '[data-pr-host]').waitFor()
    assert.match(await page.textContent('#output'), new RegExp('<' + tag))
    assert.ok(await page.isVisible('#buildPath a[href^="#trail-guide"]'))
    await page.click('[data-code=element]')
    assert.match(await page.textContent('#output'), new RegExp('<' + tag))
  }
  await page.click('#buildPath a[href^="#trail-guide"]')
  await page.frameLocator('#example').locator('pr-connected[data-arranged]').waitFor()
  const frame = page.frameLocator('#example')
  await frame.locator('pr-connected [data-key=pond]').click()
  await frame.locator('pr-picker [data-key=night]').click()
  await frame.getByText(/Pond · Listen for tree frogs/).waitFor()
  await page.click('#share')
  const shared = await page.evaluate(() => window.copied)
  assert.match(shared, /stop=pond%2Fnight/)
  await page.goto('about:blank')
  await page.goto(shared)
  await frame.getByText(/Pond · Listen for tree frogs/).waitFor()
  await frame.locator('[data-next]').click()
  await frame.getByText(/Oak · Listen for a hoot/).waitFor()
  // Only the preview frame navigates, so don't wait for a top-level load.
  await page.evaluate(() => history.back())
  await frame.getByText(/Pond · Listen for tree frogs/).waitFor()
  await page.selectOption('#palette', 'midnight')
  await frame.locator('body[data-playroom=midnight]').waitFor()
  await frame.getByText(/Pond · Listen for tree frogs/).waitFor()
  await page.click('#restart')
  await frame.getByText(/Gate · Look for butterfly wings/).waitFor()
  assert.ok(await page.locator('#examples a[href$="#sector-v"]').count())
  await page.click('#copyImports')
  const head = await page.evaluate(() => window.copied)
  const downloading = page.waitForEvent('download')
  await page.click('#downloadExample')
  const zip = await downloading
  await zip.saveAs(join(folder, 'starter.zip'))
  execFileSync('unzip', ['-q', 'starter.zip', '-d', 'plain'], { cwd: folder })
  const snippet = await page.textContent('#output')
  await page.click('#finder summary')
  await page.fill('#markup', snippet)
  assert.doesNotMatch(await page.textContent('#found'), /Unrecognized classes/)
  const links = await page.textContent('#foundCSS')
  assert.deepEqual(head.split('\n').sort(), links.split('\n').sort())
  assert.ok(links.includes('defer') && links.includes('elements.js') && links.includes('links.js'))
  // Substitute installed files for the CDN. Keep the guide's actual script order.
  const local = links.replaceAll(/https:\/\/cdn\.jsdelivr\.net\/npm\/playroom-theme@[^/]+\//g, 'node_modules/playroom-theme/')
  write('deferred.html', '<!doctype html><meta charset="utf-8">' + local + '<body>' + snippet)
  write('late.html', read('deferred.html').replace(/<script [^>]*elements\.js[^>]*><\/script>/, ''))
  await page.click('[data-type=tailwind]')
  await page.click('#copyRegistration')
  const registration = await page.evaluate(() => window.copied)
  for (const id of names) assert.ok(registration.includes('define' + id[0].toUpperCase() + id.slice(1) + '()'))
  for (const [view, file] of [['css', 'entry.css'], ['module', 'entry.js'], ['snippet', 'markup.html']]) {
    await page.click('[data-code=' + view + ']')
    await page.click('#quickCopy')
    assert.equal(await page.evaluate(() => window.copied), await page.textContent('#output'))
    write(file, await page.evaluate(() => window.copied))
  }
}

function assemble() {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
  const spec = process.argv[2] ? resolve(process.argv[2]) :
    JSON.parse(npm(['pack', '--json', '--pack-destination', folder], process.cwd()))[0].filename
  write('package.json', JSON.stringify({ private: true }))
  npm(['install', '--no-audit', '--no-fund', '--ignore-scripts', spec,
    ...['tailwindcss', '@tailwindcss/cli'].map(name => name + '@' + pkg.devDependencies[name])])
  const installed = 'node_modules/playroom-theme/'
  const catalog = JSON.parse(read(installed + 'catalog.json'))
  for (const name of names) {
    assert.equal(catalog.elements['pr-' + name].guide, name)
    assert.ok(read('entry.js').includes('define' + name[0].toUpperCase() + name.slice(1) + '()'))
  }
  assert.doesNotMatch(read('markup.html'), /<script/)
  assert.ok(read('entry.js').includes("from 'playroom-theme/links'"))
  assert.doesNotMatch(read('entry.js'), /definePlayroom\(/)
  const markup = read('markup.html')
  const shell = '<!doctype html><html lang="en"><meta charset="utf-8"><title>My trail</title>'
  write('index.html', shell + '<link rel="stylesheet" href="entry.css"><body>' + markup +
    '<script type="module" src="entry.js"></script></body></html>')
  execFileSync(process.execPath, [installed + 'src/check.cjs', 'check', 'index.html'], { cwd: folder })
  mkdirSync(join(folder, 'dist'))
  npm(['exec', '--offline', '--', 'tailwindcss', '-i', 'entry.css', '-o', 'dist/main.css'])
  const result = buildSync({
    absWorkingDir: folder, entryPoints: ['entry.js'], outfile: 'dist/main.js',
    bundle: true, minify: true, metafile: true,
  })
  assert.ok(Object.keys(result.metafile.inputs).some(s => s.includes('playroom-theme/dist/elements.mjs')))
  // The bare CLI retains the theme's relative font URLs.
  cpSync(join(folder, installed, 'fonts'), join(folder, 'fonts'), { recursive: true })
  write('built.html', shell + '<link rel="stylesheet" href="dist/main.css"><body>' +
    markup.replace('<strong>Oak</strong>', '<strong>Pine</strong>').replace('Listen for a hoot.', 'Count the fireflies.') +
    '<script src="dist/main.js"></script></body></html>')
}

async function visit(browser, variant) {
  const page = await browser.newPage({ offline: true, viewport: { width: 900, height: 770 } })
  await listen(page)
  const url = pathToFileURL(join(folder, variant)).href
  const map = page.locator('pr-connected')
  const check = async (key, shift, clue, number) => {
    await page.waitForFunction(([key, shift, clue]) => {
      const active = selector => document.querySelector(selector + ' [aria-pressed=true]')?.dataset.key
      return active('#stops') === key && active('pr-picker') === shift &&
        active('pr-connected') === key && document.querySelector('#tour output').textContent.includes(clue)
    }, [key, shift, clue])
    assert.equal(await page.textContent('[data-count]'), number + ' / 3')
    assert.equal(await page.isDisabled('[data-back]'), number === 1)
    assert.equal(await page.isDisabled('[data-next]'), number === 3)
  }
  await page.goto(url)
  assert.deepEqual(errors, [])
  await check('gate', 'day', 'butterfly', 1)
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await map.evaluate(m => m.controller.report.fallback), false)
  await map.locator('[data-key=pond]').click()
  await check('pond', 'day', 'turtle', 2)
  await page.locator('pr-picker [data-key=night]').press('Space')
  await check('pond', 'night', 'tree frogs', 2)
  const saved = page.url()
  await page.locator('[data-next]').press('Enter')
  await check('oak', 'night', variant === 'built.html' ? 'fireflies' : 'hoot', 3)
  await page.goBack()
  await check('pond', 'night', 'tree frogs', 2)
  assert.equal(page.url(), saved)
  await page.goForward()
  const label = variant === 'built.html' ? 'Pine' : 'Oak'
  await check('oak', 'night', label, 3)
  await map.getByRole('button', { name: label }).waitFor()
  await page.locator('#stops').getByRole('button', { name: label }).waitFor()
  await page.goBack()
  await page.reload()
  await check('pond', 'night', 'tree frogs', 2)
  await map.locator('[data-key=pond]').focus()
  await page.setViewportSize({ width: 250, height: 600 })
  await page.waitForFunction(() => document.querySelector('pr-connected').controller.report.fallback)
  await page.waitForFunction(() => document.activeElement === document.querySelector('#stops [data-key=pond]'))
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.locator('#stops [data-key=gate]').press('Enter')
  await check('gate', 'night', 'moths', 1)
  await page.setViewportSize({ width: 900, height: 760 })
  await page.waitForFunction(() => !document.querySelector('pr-connected').controller.report.fallback)
  await check('gate', 'night', 'moths', 1)
  await page.close()

  if (variant === 'deferred.html') {
    const late = await browser.newPage({ offline: true })
    await listen(late)
    await late.goto(pathToFileURL(join(folder, 'late.html')).href + '#trail/oak/night')
    assert.equal(await late.locator('#trail li:visible').count(), 3)
    assert.equal(await late.isVisible('#tour'), false)
    await late.addScriptTag({ path: join(folder, 'node_modules/playroom-theme/dist/elements.js') })
    await late.getByText(/Oak · Listen for a hoot/).waitFor()
    await late.close()
  }
  const plain = await browser.newPage({ offline: true, javaScriptEnabled: false })
  await plain.goto(url)
  assert.equal(await plain.locator('#trail li:visible').count(), 3)
  assert.equal(await plain.isVisible('#tour'), false)
  await plain.close()
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      if (engine === chromium) {
        const page = await browser.newPage({ offline: true })
        await listen(page)
        await buildFromGuide(page)
        await page.close()
        assemble()
      }
      for (const variant of ['deferred.html', 'plain/index.html', 'built.html']) {
        await visit(browser, variant)
        console.log(engine.name(), variant, 'map, picker, steps, Back, Forward, reload, narrow focus and static notes passed')
      }
      assert.deepEqual(errors, [])
    } finally {
      await browser.close()
    }
  }
} finally {
  rmSync(folder, { recursive: true, force: true })
}
