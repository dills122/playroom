// This tests only the form. All fixtures and downloads stay in a temporary folder.
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const source = fileURLToPath(new URL('.', import.meta.url))
const repo = fileURLToPath(new URL('../../../', import.meta.url))
const root = mkdtempSync(join(tmpdir(), 'playroom-manual-test-'))
const report = join(root, 'test-results', 'qualification')
const manual = join(report, 'manual')
const candidate = { version: '0.0.0-fixture', sha256: 'ab'.repeat(32) }
let browser
try {
  mkdirSync(manual, { recursive: true })
  for (const file of ['index.html', 'review.js', 'review.css'])
    cpSync(join(source, file), join(manual, file))
  for (const asset of ['dist/playroom.css', 'dist/studio.css', 'fonts'])
    cpSync(join(repo, asset), join(root, asset), { recursive: true })
  const metadata = (data) =>
    writeFileSync(join(report, 'candidate.js'), 'window.playroomCandidate = ' + JSON.stringify(data))
  browser = await chromium.launch()
  const page = await browser.newPage({ offline: true })
  page.setDefaultTimeout(3000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('requestfailed', (r) => errors.push(r.url()))
  page.on('request', (r) => { if (/^https?:/.test(r.url())) errors.push(r.url()) })
  const button = page.locator('#download')
  metadata({ version: 'unbound' })
  await page.goto(pathToFileURL(join(manual, 'index.html')).href)
  assert.ok(await page.isVisible('#unavailable'))
  assert.equal(await page.locator('button:enabled').count(), 0)
  metadata(candidate)
  await page.reload()
  await page.evaluate(() => document.fonts.ready)
  assert.deepEqual(await page.locator('.state').allTextContents(), ['Pending', 'Pending', 'Pending'])
  assert.ok(await button.isDisabled())
  for (const [id, field, choice, outcome] of [
    ['screen-reader', 'reader', 'Synthetic reader', 'failed'],
    ['phone', 'orientation', 'Portrait only', 'passed'],
    ['print', 'printer', 'Synthetic print', 'blocked'],
  ]) {
    const task = page.locator('#' + id)
    if (!(await task.evaluate((el) => el.open))) await task.locator('summary').click()
    for (const width of [320, 1024]) {
      await page.setViewportSize({ width, height: 820 })
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    const input = (name) => task.locator('[name=' + name + ']')
    const record = async () => {
      await input('confirmed').check()
      await task.locator('button').click()
    }
    if (id === 'phone') await input(field).selectOption(choice)
    else await input(field).fill(choice)
    await input('device').fill('Test only')
    await input('browser').fill('Test only')
    await input('outcome').selectOption(outcome)
    await input('notes').fill('   ')
    await record()
    assert.equal(await task.locator('.state').innerText(), 'Pending')
    await input('notes').fill('Fixture <notes>')
    if (id === 'phone') {
      await record()
      assert.equal(await task.locator('.state').innerText(), 'Pending')
      await input(field).selectOption('Portrait and landscape')
    }
    assert.ok(!(await input('confirmed').isChecked()))
    await record()
    assert.equal(await task.locator('.state').getAttribute('data-result'), outcome)
  }
  const exportFile = async () => {
    const download = page.waitForEvent('download')
    await button.click()
    return JSON.parse(readFileSync(await (await download).path(), 'utf8'))
  }
  const data = await exportFile()
  assert.equal(data.version, candidate.version)
  assert.equal(data.sha256, candidate.sha256)
  assert.deepEqual(data.checks.map((test) => test.status), ['failed', 'passed', 'blocked'])
  assert.equal(data.checks[1].environment.device, 'Test only')
  assert.equal(data.checks[0].notes, 'Fixture <notes>')
  await page.fill('#print textarea', '')
  assert.deepEqual((await exportFile()).checks[2], { id: 'print', status: 'pending' })
  await page.reload()
  assert.ok(await button.isDisabled())
  assert.deepEqual(errors, [])
  console.log('Manual form validation, candidate binding, offline export and invalidation passed. No human results recorded.')
} finally {
  await browser?.close()
  rmSync(root, { recursive: true, force: true })
}
