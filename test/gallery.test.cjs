const test = require('node:test')
const assert = require('node:assert/strict')
const { existsSync, readFileSync, readdirSync } = require('node:fs')
const { dirname, join, resolve, sep } = require('node:path')
const { fileURLToPath, pathToFileURL } = require('node:url')
const demos = require('../gallery/catalog.js')

test('The gallery and no-script list have one destination per example', () => {
  const html = readFileSync('gallery/index.html', 'utf8')
  const links = html.split('<!-- catalog:start -->')[1].split('<!-- catalog:end -->')[0]
  const entries = [...links.matchAll(/<a href="\.\.\/([^"]+)"/g)].map(([, path]) => path)
  assert.deepEqual(entries.sort(), demos.map(d => d.path).sort())
  assert.equal(new Set(entries).size, demos.length)
  assert.equal(new Set(demos.map(d => d.id)).size, demos.length)
  for (const demo of demos) {
    assert.ok(existsSync(demo.path), demo.path)
    assert.ok(existsSync('gallery/previews/' + demo.id + '.webp'), demo.id)
  }
})

test('After School publishes each page and its local links under a project prefix', () => {
  const fanSites = demos.filter(d => d.collection === 'After School')
  assert.equal(fanSites.length, 6)
  const home = readFileSync('index.html', 'utf8')
  const album = readFileSync('after-school/index.html', 'utf8')
  for (const d of fanSites) {
    const dir = dirname(d.path)
    const pages = readdirSync(dir, { recursive: true }).filter(name => name.endsWith('.html'))
    assert.ok(home.includes('href="' + d.path + '"'), d.id)
    assert.ok(album.includes('href="' + d.id + '/index.html"'), d.id)
    assert.equal(d.pages, pages.length, d.id)
  }
  for (const path of readdirSync('after-school', { recursive: true })) {
    if (!path.endsWith('.html')) continue
    const file = join('after-school', path)
    const html = readFileSync(file, 'utf8')
    assert.match(html, /<title>[^<]+<\/title>/i, file)
    for (const [, ref] of html.matchAll(/\s(?:href|src)=["']([^"'<>]+)["']/gi)) {
      if (/^(?:https:|data:|#)/.test(ref) || ref.includes('${')) continue
      const url = new URL(ref, pathToFileURL(file))
      const dest = fileURLToPath(url)
      assert.ok(dest.startsWith(resolve('.') + sep) && existsSync(dest), file + ' → ' + ref)
    }
  }
})
