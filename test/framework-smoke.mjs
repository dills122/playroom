// Pass the isolated working directory from test/frameworks/README.md.
import { chromium, firefox, webkit } from 'playwright'
import { resolve, join } from 'node:path'
import assert from 'node:assert/strict'
const dir = resolve(process.argv[2])
const engine = process.argv[3] ?? 'chromium'
const browser = await { chromium, firefox, webkit }[engine].launch()
try {
  const p = await browser.newPage()
  const ssr = await browser.newPage({ javaScriptEnabled: false })
  const errors = []
  const origin = 'https://playroom.test'
  const bundle = join(dir, 'node_modules/playroom-theme')
  async function serve(route) {
    const { origin: host, pathname } = new URL(route.request().url())
    if (host !== origin) return route.abort()
    if (pathname === '/react' || pathname === '/angular') {
      const hostTag = pathname === '/angular' ? '<app-test></app-test>' : '<div id="app"></div>'
      const script = pathname === '/angular' ? 'angular' : 'playroom'
      return route.fulfill({
        contentType: 'text/html',
        body:
          '<!doctype html><link rel="stylesheet" href="/dist/native.css">' +
          '<link rel="stylesheet" href="/dist/studio.css"><body>' +
          hostTag +
          '<script src="/' +
          script +
          '.js"></script>',
      })
    }
    if (/^\/(?:dist\/(?:native|studio)\.css|fonts\/[\w.-]+\.woff2)$/.test(pathname))
      return route.fulfill({ path: join(bundle, pathname) })
    if (/^\/(?:playroom|angular)\.js$/.test(pathname))
      return route.fulfill({ path: join(dir, 'dist-app', pathname) })
    if (pathname === '/' || /^\/_astro\/[\w.-]+$/.test(pathname))
      return route.fulfill({ path: join(dir, 'dist', pathname === '/' ? 'index.html' : pathname) })
    if (pathname === '/favicon.ico') return route.fulfill({ status: 204 })
    return route.abort()
  }

  for (const page of [p, ssr]) {
    page.setDefaultTimeout(8000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('requestfailed', (r) => errors.push(r.url() + ' ' + r.failure().errorText))
    page.on('response', (r) => {
      if (!r.ok()) errors.push(r.url() + ' HTTP ' + r.status())
    })
    await page.route('**/*', serve)
  }
  await p.addInitScript(() =>
    document.addEventListener('pr-error', (event) => {
      throw event.detail.error
    })
  )
  const button = (name) => p.getByRole('button', { name, exact: true })
  const tab = (name) => p.getByRole('tab', { name, exact: true })
  async function selected(name) {
    await p.getByRole('tab', { name, selected: true }).waitFor()
    assert.equal(await p.getByRole('tab', { selected: true }).count(), 1)
    assert.equal(await p.getByRole('tabpanel').count(), 1)
    assert.ok(await p.getByRole('tabpanel', { name }).isVisible())
  }
  await p.goto(origin + '/react')
  await selected('Log')
  await tab('Scores').click()
  await selected('Scores')
  await p.locator('pr-button button.pr-button').waitFor()
  await button('Add star').click()
  await p.getByRole('dialog', { name: 'Confirm star' }).waitFor()
  await button('Confirm').click()
  assert.equal(await p.locator('output').innerText(), '1')
  assert.ok(await p.getByRole('dialog', { name: 'Confirm star' }).isHidden())
  await button('Undo').click()
  assert.equal(await p.locator('output').innerText(), '0')

  // A duplicate subscription from Strict Mode would count this switch twice.
  await p.waitForFunction(() => document.querySelector('[data-switches]').textContent === '1')
  assert.equal(await p.inputValue('select'), 'stats')
  await p.selectOption('select', 'log')
  await selected('Log')
  await p.waitForFunction(() => document.querySelector('[data-switches]').textContent === '2')
  await p.goto(origin + '/angular')
  await p.getByRole('button', { name: 'Leaf', pressed: true }).waitFor()
  await p.locator('pr-button button.pr-button').waitFor()
  await button('Shell').click()
  assert.equal(await button('Leaf').getAttribute('aria-pressed'), 'false')
  assert.equal(await button('Shell').getAttribute('aria-pressed'), 'true')
  await p.waitForFunction(() => document.querySelector('output').textContent === '0')
  await button('Leaf').click()
  await p.waitForFunction(() => document.querySelector('output').textContent === '1')
  await button('Reset count').click()
  await p.waitForFunction(() => document.querySelector('output').textContent === '0')
  assert.equal(await button('Leaf').getAttribute('aria-pressed'), 'true')

  assert.equal(await p.inputValue('select'), 'leaf')
  await p.selectOption('select','shell')
  await p.getByRole('button',{name:'Shell',pressed:true}).waitFor()
  await p.waitForFunction(() => document.querySelector('[data-switches]').textContent === '3')
  // The linked picker was updated silently, so the original pr-change binding stays put.
  assert.equal(await p.locator('output').innerText(),'0')

  // Verify the production Astro HTML independently of browser-side registration.
  await ssr.goto(origin + '/')
  assert.deepEqual(await ssr.getByRole('button').allTextContents(), ['Moon', 'Sun'])
  assert.equal(await ssr.getByRole('button', { pressed: false }).count(), 2)
  await p.goto(origin + '/')
  await p.waitForSelector('pr-favorite .pr-favorite')
  assert.equal(await p.getByRole('button', { pressed: false }).count(), 2)
  await button('Sun').click()
  assert.equal(await button('Sun').getAttribute('aria-pressed'), 'true')
  assert.equal(await button('Moon').getAttribute('aria-pressed'), 'false')
  await button('Sun').click()
  assert.equal(await button('Sun').getAttribute('aria-pressed'), 'false')
  assert.deepEqual(errors, [])
  console.log(engine, 'Strict React, Angular and Astro consumer interactions passed')
} finally {
  await browser.close()
}
