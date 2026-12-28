// Pass the isolated working directory from test/frameworks/README.md.
import { chromium, firefox, webkit } from 'playwright'
import { readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import assert from 'node:assert/strict'
const dir = resolve(process.argv[2])
const engine = process.argv[3] ?? 'chromium'
const browser = await ({ chromium, firefox, webkit })[engine].launch()
try {
  const p = await browser.newPage()
  const errors = []
  p.setDefaultTimeout(4500)
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  await p.route('https://playroom.test/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname
    if (pathname === '/react' || pathname === '/angular') {
      const host = pathname === '/angular' ? '<app-test></app-test>' : '<div id="app"></div>'
      const script = pathname === '/angular' ? 'angular' : 'playroom'
      return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><body>' + host + '<script src="/' + script + '.js"></script>',
      })
    }
    if (/^\/(?:playroom|angular)\.js$/.test(pathname))
      return route.fulfill({ path: join(dir, 'dist-app', pathname) })
    if (pathname === '/' || /^\/_astro\/[\w.-]+$/.test(pathname))
      return route.fulfill({ path: join(dir, 'dist', pathname === '/' ? 'index.html' : pathname) })
    return route.abort()
  })
  await p.goto('https://playroom.test/react')
  for (const css of ['native', 'studio'])
    await p.addStyleTag({
      content: readFileSync(join(dir, 'node_modules/playroom-theme/dist/' + css + '.css'), 'utf8'),
    })
  const click = (name) => p.getByRole('button', { name, exact: true }).click()
  await p.getByRole('tab', { name: 'Scores' }).click()
  await click('Add star')
  await click('Confirm')
  assert.equal(await p.locator('output').innerText(), '1')
  await click('Undo')
  assert.equal(await p.locator('output').innerText(), '0')
  await p.goto('https://playroom.test/angular')
  await click('Leaf')
  await p.waitForFunction(() => document.querySelector('output').textContent === '1')
  await click('Reset')
  await p.waitForFunction(() => document.querySelector('output').textContent === '0')
  await p.goto('https://playroom.test/')
  await p.waitForSelector('pr-favorite .pr-favorite')
  await click('Sun')
  assert.equal(await p.getByRole('button', { name: 'Sun' }).getAttribute('aria-pressed'), 'true')
  assert.deepEqual(errors, [])
  console.log(engine, 'Strict React, Angular and Astro consumer interactions passed')
} finally {
  await browser.close()
}
