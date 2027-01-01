// Test the published UI and the exact source developers copy from it.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { buildSync } from 'esbuild'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const guide = await readFile(new URL('../COMPOSING.md', import.meta.url), 'utf8')
const blocks = [...guide.matchAll(/^\x60{3}(\w+)\n([\s\S]*?)^\x60{3}/gm)]
const snippets = blocks.map(match => match[2])
// Check every script, including framework lifecycle fragments. The React
// consumer mounts the complete TSX sample with its own copy of React.
for (const [, loader, contents] of blocks) {
  if (['astro','html'].includes(loader)) continue
  buildSync({
    stdin: { loader, contents, resolveDir: process.env.PLAYROOM_CONSUMER || process.cwd() },
    bundle: true, write: false, outdir: 'out', jsx: 'automatic',
    loader: { '.woff2': 'dataurl' }, external: ['react'],
  })
}
const find = marker => {
  const match = snippets.find(code => code.includes(marker))
  assert.ok(match, 'Missing guide snippet for ' + marker)
  return match
}
const picker = find('definePicker()')
const plain = find('Playroom.autoLinks(document)')
const retire = find('Retire Blue')
const directory = find('defineCatalog()')
const directoryJS = find('Playroom.bindDialogs()')
const main = code => code.match(/<main[\s\S]*?<\/main>/)[0]
const [styles, script] = plain.split(/(?=<script src="\/playroom\/dist\/elements.js")/)
const { server, base } = await exampleServer()
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage()
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      page.on('response', res => { if (res.status() >= 400) errors.push(res.url()) })
      page.setDefaultTimeout(4000)
      await page.goto(base + 'docs/composing/')
      const channel = unit => page.inputValue('#' + unit + ' select[data-pr-link=station]')
      const trail = page.locator('#porch button[data-key=trail]')
      const title = page.locator('#porch section:not([hidden]) output')
      await page.click('#preview')
      assert.equal(await channel('porch'), 'trail')
      assert.equal(await channel('loft'), 'marsh')
      assert.equal(await title.textContent(), 'Deer tracks')
      assert.equal(await page.textContent('#counter'), 'Changes · 0')
      await page.click('#remount')
      assert.equal(await channel('porch'), 'marsh')
      await trail.press('Enter')
      await trail.press('Space')
      await page.selectOption('#porch [data-key=trail] select', 'Pinecone patrol')
      const check = async () => {
        assert.equal(await channel('porch'), 'trail')
        assert.equal(await channel('loft'), 'marsh')
        assert.equal(await title.textContent(), 'Pinecone patrol')
      }
      await check()
      await page.click('#remount')
      await check()
      assert.equal(await page.textContent('#counter'), 'Changes · 2')
      for (const width of [320, 768, 1280]) {
        await page.setViewportSize({ width, height: 850 })
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), engine.name() + ' ' + width)
      }
      const source = await page.textContent('#example')
      assert.ok(source.includes('<!doctype html>'))
      const copy = new URL('copy.html', base).href
      await page.route(copy, route => route.fulfill({ contentType: 'text/html', body: source }))
      await page.goto(copy)
      await check()
      await page.selectOption('#loft select[data-pr-link=station]', 'trail')
      assert.equal(await page.textContent('#loft section:not([hidden]) output'), 'Deer tracks')
      assert.equal(await title.textContent(), 'Pinecone patrol')
      async function openExample(name, html) {
        const url = base + name + '.html'
        await page.route(url, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' + styles + html }))
        await page.goto(url)
      }
      await openExample('retire', main(picker) + script + retire)
      await page.getByRole('button', { name: 'Blue', exact: true }).press('Enter')
      assert.equal(await page.inputValue('select'), 'blue')
      await page.click('#retire')
      assert.equal(await page.inputValue('select'), 'red')
      assert.equal(await page.textContent('#retire'), 'Playing red')
      await openExample('restore', main(picker).replace('Red studio', find('value="rescue"')) + script)
      await page.addScriptTag({ content: find('links.whenReady(') })
      assert.equal(await page.inputValue('select[data-pr-link=channel]'), 'blue')
      await page.addScriptTag({ content: find("links.refresh('episode'") })
      assert.equal(await page.evaluate(() => episode.value), 'pilot')
      await openExample('signs', main(picker).replace(/<pr-picker[\s\S]*?<\/pr-picker>/,
        '<pr-connected data-pr-link="channel"></pr-connected>') +
        '<script>' + find('const sign =') + '</script>' + script)
      await page.selectOption('select', 'blue')
      assert.equal(await page.evaluate(() => document.querySelector('pr-connected').controller.report.selected), 'blue')
      await openExample('directory', main(directory) + directoryJS)
      await page.press('[data-pr-open]', 'Enter')
      await page.fill('input[type=search]', 'blue')
      assert.deepEqual(await page.locator('pr-catalog a:visible').allTextContents(), ['Blue studio'])
      await page.press('[data-pr-close]', 'Escape')
      await page.waitForSelector('[data-pr-open]:focus')
      assert.deepEqual(errors, [])
      console.log(engine.name(), 'two radios, reconnection, copy, saved channels, retirement and directory passed')
    } finally {
      await browser.close()
    }
  }
} finally {
  server.close()
}
