import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'

const engine = process.argv.includes('--webkit')
  ? webkit
  : process.argv.includes('--firefox')
  ? firefox
  : chromium
const browser = await engine.launch()
try {
  const context = await browser.newContext()
  // A local secure context lets two real pages share Web Locks and storage, with no network.
  const markup = `<!doctype html><html><body>
    <script>${readFileSync('dist/collection.js', 'utf8')}</script>
    <script>${readFileSync('dist/progress.js', 'utf8')}</script>
    <button data-unlock-count="2">Gallery</button>
    <select><option value="2">Two stars</option></select>
    <script>
      const shelf = Playroom.collection(['shell', 'feather', 'leaf'], {key:'items', rewards:document})
      const slot = Playroom.saveSlot('notes', {shell:0, feather:0, name:''})
    </script></body></html>`
  await context.route('**/*', (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: markup })
  )
  const a = await context.newPage()
  const b = await context.newPage()
  await Promise.all([a, b].map((page) => page.goto('http://localhost/index.html')))
  await a.evaluate(() => {
    shelf.add('shell')
    slot.data.shell++
    slot.save()
  })
  await b.evaluate(() => {
    shelf.add('feather')
    slot.data.feather++
    slot.save()
  })
  await a.reload()
  assert.deepEqual(
    await a.evaluate(() => [shelf.items, slot.data, document.querySelector('button').disabled]),
    [['shell', 'feather'], { shell: 1, feather: 1, name: '' }, false]
  )

  await a.evaluate(() => shelf.remove('shell'))
  await b.evaluate(() => shelf.add('leaf'))
  assert.deepEqual(await b.evaluate(() => shelf.items), ['feather', 'leaf'])
  await a.evaluate(() => localStorage.removeItem('items'))
  await b.evaluate(() => shelf.toggle('shell'))
  assert.deepEqual(await b.evaluate(() => shelf.items), ['shell'])
  assert.equal(await b.evaluate(() => document.querySelector('button').disabled), true)

  await a.evaluate(() => {
    slot.data.name = 'Moon'
    slot.save()
  })
  assert.deepEqual(
    await b.evaluate(() => {
      slot.data.name = 'Sky'
      return [slot.save(), slot.status, slot.data.name]
    }),
    [false, 'conflict', 'Sky']
  )
  await b.evaluate(() => slot.refresh())
  await a.evaluate(() => slot.reset())
  assert.equal(
    await b.evaluate(() => {
      slot.data.shell++
      return slot.save()
    }),
    false
  )
  assert.equal(await a.evaluate(() => localStorage.getItem('notes')), null)

  await Promise.all([a.reload(), b.reload()])
  assert.ok(await a.evaluate(() => navigator.locks?.request !== undefined))
  // Both tabs start with the same baseline. Queue competing saves and additions.
  const commits = await Promise.all(
    [a, b].map((page, i) =>
      page.evaluate(async (i) => {
        slot.data[i ? 'feather' : 'shell']++
        return Promise.all([slot.saveAsync(), shelf.addAsync(i ? 'feather' : 'leaf')])
      }, i)
    )
  )
  assert.deepEqual(commits, [
    [true, true],
    [true, true],
  ])
  await a.reload()
  assert.deepEqual(await a.evaluate(() => [slot.data, shelf.items.sort()]), [
    { shell: 1, feather: 1, name: '' },
    ['feather', 'leaf', 'shell'],
  ])
  assert.deepEqual(
    await a.evaluate(() =>
      Playroom.catalog([{ stars: 2 }, { stars: 3 }], {
        filters: { stars: document.querySelector('select') },
      }).update()
    ),
    [{ stars: 2 }]
  )
  console.log(
    engine.name(),
    'two tabs, save conflicts, concurrent edits, rewards and numeric filters passed'
  )
} finally {
  await browser.close()
}
