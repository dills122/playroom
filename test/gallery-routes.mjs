// The static checker can validate the page and exact fragment, but only the
// running site can prove that the intended destination actually opens.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import demos from '../gallery/catalog.js'

export async function checkRoutes(browser, base) {
  const routes = JSON.parse(readFileSync('playroom.routes.json'))
  const { guides } = JSON.parse(readFileSync('catalog.json'))
  const page = await browser.newPage()
  const errors = []
  let count = 0
  page.setDefaultTimeout(6500)
  page.on('pageerror', error => errors.push(error.message))
  try {
    for (const [file, fragments] of Object.entries(routes)) {
      for (const fragment of fragments) {
        const id = fragment.split('?')[0]
        const url = base + file + '#' + fragment
        await page.goto(url, { waitUntil:'domcontentloaded' })
        if (file === 'gallery/index.html') {
          const item = demos.find(demo => demo.id === id)
          assert.ok(item, url)
          await page.locator('dialog[open] #title').waitFor()
          assert.equal((await page.textContent('#title')).trim(), item.name, url)
        } else if (file === 'docs/components/index.html') {
          await page.locator('#title').waitFor()
          assert.equal((await page.textContent('#title')).trim(), guides[id].title, url)
        } else if (file === 'docs/research/layout-lab/connected.html') {
          assert.equal(fragment, 'orbit?rooms=1')
          await page.locator('[data-key=planet0]').first().waitFor({state:'attached'})
          await page.getByText('Launch pad', {exact:true}).first().waitFor()
        } else {
          const view = /^(random|game[0-5])$/.test(id) ? 'play'
            : ['action','sports','brain'].includes(id) ? 'catalog' : id
          await page.locator('[data-page="' + view + '"]').waitFor()
        }
        assert.deepEqual(errors, [], url)
        count++
      }
    }
    console.log('Chromium opened', count, 'declared fragment routes across', Object.keys(routes).length, 'pages')
  } finally { await page.close() }
}
