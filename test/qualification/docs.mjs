// Run the page people copy from the component guide, without a CDN or repository fallback.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { readFileSync, mkdirSync, writeFileSync, cpSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const theme = resolve(process.env.PLAYROOM_QA_THEME || '.')
const out = process.env.PLAYROOM_QA_OUT || mkdtempSync(join(tmpdir(), 'playroom-docs-'))
const cat = JSON.parse(readFileSync(join(theme, 'catalog.json')))
const browser = await chromium.launch()
const rows = []
const failures = []
const examples = join(out, 'recipes')
mkdirSync(examples, { recursive: true })
try {
  const guide = await browser.newPage({ offline: true, reducedMotion: 'reduce' })
  const errors = []
  guide.on('pageerror', (error) => errors.push(error.message))
  await guide.goto(pathToFileURL(resolve('docs/components/index.html')).href + '#select')
  // Verify that the bytes the ZIP button embeds came from this exact package.
  const { version, files, states } = await guide.evaluate(() => ({
    version: kit.version,
    files: kit.files,
    states: Object.entries(library).flatMap(([id, entry]) =>
      (entry.variants || ['']).map((style) => ({ id, style, title: entry.title }))
    ),
  }))
  assert.equal(version, cat.version)
  const prefix = 'https://cdn.jsdelivr.net/npm/playroom-theme@' + version + '/'
  const present = new Set()
  for (const [path, data] of Object.entries(files)) {
    if (!/^(dist|fonts)\//.test(path)) continue
    assert.match(path, /^(dist|fonts)\/(?:[\w-]+\/)*[\w-][\w.-]*$/)
    const source = join(theme, path)
    assert.ok(
      readFileSync(source).equals(Buffer.from(data, 'base64')),
      'Outdated guide asset ' + path
    )
    cpSync(source, join(examples, path))
    present.add(path)
  }
  assert.ok(present.has('dist/playroom.css') && present.has('dist/elements.js'))
  // Obtain the guide's rendered Full page tab, including authored scripts, for every style.
  const pages = await guide.evaluate(
    (states) =>
      states.map(({ id, style, title }) => {
        const hash = '#' + id + '?type=html&code=page&style=' + encodeURIComponent(style)
        history.replaceState(null, '', hash)
        dispatchEvent(new HashChangeEvent('hashchange'))
        const get = (key) => document.getElementById(key)
        if (get('title').textContent !== title || (style && get('variant').value !== style)) {
          throw new Error('Could not select ' + id + '/' + style)
        }
        return get('output').textContent
      }),
    states
  )
  assert.deepEqual(errors, [])
  await guide.close()
  const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' })
  page.setDefaultTimeout(6000)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('requestfailed', (req) => errors.push(req.url()))
  await page.addInitScript(() =>
    document.addEventListener('pr-error', (e) => {
      throw e.detail.error
    })
  )
  for (const [i, { id, style, title }] of states.entries()) {
    const filename = id + (style ? '-' + style.replace(/[^a-z0-9_-]+/gi, '-') : '') + '.html'
    assert.match(filename, /^[\w-]+\.html$/)
    try {
      errors.length = 0
      const html = pages[i]
      assert.ok(html.includes(prefix + 'dist/playroom.css'), 'Expected a versioned public import')
      const local = html.replaceAll(prefix, '')
      assert.doesNotMatch(local, /<(?:script|link)[^>]+(?:href|src)="(?:https?:|\/|\.\.)/i)
      const file = join(examples, filename)
      writeFileSync(file, local, { flag: 'wx' })
      await page.goto(pathToFileURL(file).href)
      const result = await page.evaluate(async () => {
        await document.fonts.ready
        await new Promise(requestAnimationFrame)
        const main = document.querySelector('main')
        const entries = [...main.querySelectorAll('*')]
        const tags = [
          ...new Set(entries.map((e) => e.localName).filter((tag) => tag.startsWith('pr-'))),
        ]
        const classes = entries.flatMap((el) =>
          [...el.classList].filter((name) => name.startsWith('pr-'))
        )
        return {
          components: [...new Set([...tags, ...classes])],
          missing: tags.filter((tag) => !customElements.get(tag)),
          sheets: [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => [
            l.getAttribute('href'),
            !!l.sheet,
          ]),
          scripts: [...document.scripts].filter((s) => s.src).map((s) => s.getAttribute('src')),
          content: !!main.childElementCount && main.scrollHeight > 0,
        }
      })
      assert.deepEqual(errors, [])
      assert.deepEqual(result.missing, [], 'Unregistered custom element')
      assert.ok(result.content, 'Empty page')
      for (const [path, ready] of result.sheets) assert.ok(present.has(path) && ready, path)
      for (const path of result.scripts) assert.ok(present.has(path), path)
      const contract = cat.guides[id]
      for (const css of contract.css)
        assert.ok(
          result.sheets.some(([path]) => path === 'dist/' + css),
          'Missing ' + css
        )
      for (const js of contract.scripts)
        assert.ok(result.scripts.includes('dist/' + js), 'Missing ' + js)
      rows.push({
        title: title + (style ? ' · ' + style : ''),
        id,
        style,
        components: result.components,
        detail: 'Standalone full page loaded offline with the installed styles and scripts.',
        engines: ['chromium'],
        url: 'recipes/' + filename,
      })
    } catch (e) {
      failures.push(id + '/' + style + ': ' + e.message.slice(0, 350))
    }
  }
  if (failures.length) throw Error(failures.length + ' recipe failures\n' + failures.join('\n'))
  assert.equal(rows.length, states.length)
  assert.ok(rows.length)
  assert.deepEqual([...new Set(rows.map((r) => r.id))].sort(), Object.keys(cat.guides).sort())
  if (process.env.PLAYROOM_QA_OUT) writeFileSync(join(out, 'docs.json'), JSON.stringify(rows))
  console.log(
    new Set(rows.map((r) => r.id)).size,
    'guides,',
    rows.length,
    'standalone pages,',
    present.size,
    'package assets verified'
  )
} finally {
  await browser.close()
  if (!process.env.PLAYROOM_QA_OUT) rmSync(out, { recursive: true, force: true })
}
