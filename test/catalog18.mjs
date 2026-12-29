import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'

const engine = process.argv.includes('--webkit') ? webkit :
  process.argv.includes('--firefox') ? firefox : chromium
const browser = await engine.launch()
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(5000)
  const asset = name => readFileSync('dist/' + name, 'utf8')
  const html = `<!doctype html>
    <style>${asset('native.css')}${asset('collection.css')}</style>
    <body data-playroom="shelf">
    <label>Find <input type="search"></label>
    <label>Kind <select><option value="">All</option><option>Bird</option></select></label>
    <pr-catalog></pr-catalog>
    <pr-favorite variant="label"><button><span aria-hidden="true">☆</span>Save to shelf</button></pr-favorite>
    <button class="pr-favorite" data-variant="label">In der Lieblingsgeschichtensammlung aufbewahren</button>
    <script>
      const shelf = document.querySelector('pr-catalog')
      window.draws = 0
      shelf.options = {
        items: [
          { title: 'Owl', kind: 'Bird', url: 'owl.html' },
          { title: 'Fox', kind: 'Mammal', url: 'fox.html' }
        ],
        search: document.querySelector('input'),
        searchFields: ['title'],
        filters: { kind: document.querySelector('select') },
        restoreOnShow: true,
        render: item => Object.assign(document.createElement('a'), { href: item.url, textContent: item.title }),
        change() { window.draws++ }
      }
    </script><script defer src="/elements.js"></script>`
  await page.route('**/*', route => {
    const path = new URL(route.request().url()).pathname
    return route.fulfill(path === '/elements.js'
      ? { contentType: 'text/javascript', body: asset('elements.js') }
      : { contentType: 'text/html', body: path === '/' ? html : '<p>Owl</p>' })
  })
  await page.goto('http://localhost/')
  const links = page.locator('pr-catalog a')
  const search = page.locator('input')
  await search.fill('html')
  assert.equal(await links.count(), 0)
  await search.fill('')
  await links.first().focus()
  const show = value => page.evaluate(async value => {
    dispatchEvent(new Event('pageshow'))
    document.querySelector('select').value = value
    await new Promise(resolve => setTimeout(resolve, 0))
    return window.draws
  }, value)
  assert.equal(await show(''), 3)
  assert.equal(await show('Bird'), 4)
  assert.deepEqual(await links.allTextContents(), ['Owl'])
  assert.equal(await show('Bird'), 4)
  assert.ok(await links.evaluate(link => document.activeElement === link))
  assert.equal(await show(''), 5)
  assert.equal(await links.count(), 2)
  await page.selectOption('select', 'Bird')
  await links.click()
  await page.waitForURL('http://localhost/owl.html')
  await page.getByText('Owl', { exact: true }).waitFor()
  await page.goBack()
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 0)))
  const selected = await page.inputValue('select')
  assert.deepEqual(await links.allTextContents(), selected ? ['Owl'] : ['Owl', 'Fox'])

  const save = page.getByRole('button', { name: 'Save to shelf', exact: true })
  await save.click()
  assert.equal(await save.getAttribute('aria-pressed'), 'true')
  const buttons = page.locator('button.pr-favorite[data-variant="label"]')
  assert.equal(await buttons.count(), 2)
  assert.ok(await buttons.evaluateAll(nodes =>
    nodes.every(node => node.scrollWidth <= node.clientWidth && node.offsetHeight >= 44) &&
    document.documentElement.scrollWidth <= innerWidth))
  assert.deepEqual(errors, [])
  console.log(engine.name(), 'catalog search, pageshow, Back and labeled favorites passed')
} finally {
  await browser.close()
}
