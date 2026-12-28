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
  // These synchronous staleness checks require the preceding write to be visible.
  // Do not refresh a slot here. The original in-memory baseline must stay stale.
  async function visible(from, to, key) {
    const value = await from.evaluate((key) => localStorage.getItem(key), key)
    await to.waitForFunction(([k, v]) => localStorage.getItem(k) === v, [key, value], {
      polling: 10,
      timeout: 5000,
    })
  }
  await a.evaluate(() => {
    shelf.add('shell')
    slot.data.shell++
    slot.save()
  })
  await visible(a, b, 'notes')
  await visible(a, b, 'items')
  await b.evaluate(() => {
    shelf.add('feather')
    slot.data.feather++
    slot.save()
  })
  await visible(b, a, 'notes')
  await visible(b, a, 'items')
  await a.reload()
  assert.deepEqual(
    await a.evaluate(() => [shelf.items, slot.data, document.querySelector('button').disabled]),
    [['shell', 'feather'], { shell: 1, feather: 1, name: '' }, false]
  )

  await a.evaluate(() => shelf.remove('shell'))
  await visible(a, b, 'items')
  await b.evaluate(() => shelf.add('leaf'))
  await visible(b, a, 'items')
  assert.deepEqual(await b.evaluate(() => shelf.items), ['feather', 'leaf'])
  await a.evaluate(() => localStorage.removeItem('items'))
  await visible(a, b, 'items')
  await b.evaluate(() => shelf.toggle('shell'))
  await visible(b, a, 'items')
  assert.deepEqual(await b.evaluate(() => shelf.items), ['shell'])
  assert.equal(await b.evaluate(() => document.querySelector('button').disabled), true)

  await a.evaluate(() => {
    slot.data.name = 'Moon'
    slot.save()
  })
  await visible(a, b, 'notes')
  assert.deepEqual(
    await b.evaluate(() => {
      slot.data.name = 'Sky'
      return [slot.save(), slot.status, slot.data.name]
    }),
    [false, 'conflict', 'Sky']
  )
  await b.evaluate(() => slot.refresh())
  await a.evaluate(() => slot.reset())
  await visible(a, b, 'notes')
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
  // Check from an independent tab. Both writers can report success on a stale snapshot.
  const reader = await context.newPage()
  await reader.goto('http://localhost/index.html')
  for (let n = 0; n < 20; n++) {
    const writers = [a, b]
    await Promise.all(
      writers.map((p, i) =>
        p.evaluate(
          ([n, i]) => {
            window.save = Playroom.saveSlot(
              'race' + n,
              { a: 0, b: 0, visited: [] },
              { sets: ['visited'] }
            )
            window.list = Playroom.collection([0, 1], { key: 'list' + n })
            save.data[i ? 'a' : 'b']++
            save.data.visited.push(i)
          },
          [n, i]
        )
      )
    )
    const wrote = await Promise.all(
      writers.map((p, i) => p.evaluate((i) => Promise.all([save.saveAsync(), list.addAsync(i)]), i))
    )
    assert.deepEqual(wrote, [
      [true, true],
      [true, true],
    ])
  }
  const records = await reader.evaluate(() =>
    Array.from({ length: 20 }, (_, i) => {
      const { a, b, visited } = JSON.parse(localStorage.getItem('race' + i))
      return [a, b, visited.sort(), JSON.parse(localStorage.getItem('list' + i)).sort()]
    })
  )
  for (const record of records) assert.deepEqual(record, [1, 1, [0, 1], [0, 1]])
  // A concurrent disagreement still saves both sets, with one writer alerted.
  await Promise.all(
    [a, b].map((p, i) =>
      p.evaluate((i) => {
        window.clock = Playroom.saveSlot('clock', { hour: 0, visited: [] }, { sets: ['visited'] })
        clock.data.hour = i ? 3 : 5
        clock.data.visited.push(i)
      }, i)
    )
  )
  const results = await Promise.all(
    [a, b].map((p) =>
      p.evaluate(async () => {
        const ok = await clock.saveAsync()
        return { ok, status: clock.status, held: clock.conflicts.hour }
      })
    )
  )
  const record = await reader.evaluate(() => JSON.parse(localStorage.getItem('clock')))
  assert.deepEqual(record.visited.sort(), [0, 1])
  assert.deepEqual(results.map((r) => r.status).sort(), ['partial', 'saved'])
  assert.equal(results.find((r) => !r.ok).held, record.hour)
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
