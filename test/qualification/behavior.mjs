// Replay with PLAYROOM_QA_SEED=<integer> node test/qualification/behavior.mjs.
// Each property gets a fresh page, including every shrink of a failing example.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import fc from 'fast-check'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from '../worlds/server.mjs'

const seed = Number(process.env.PLAYROOM_QA_SEED ?? 18017)
assert.ok(Number.isSafeInteger(seed) && seed === (seed | 0), 'Use a signed 32-bit PLAYROOM_QA_SEED')
const engines = [chromium, firefox, webkit]
const theme = process.env.PLAYROOM_QA_THEME
const { server, base } = await exampleServer(theme && pathToFileURL(resolve(theme) + sep))

async function withPage(browser, site, run, mutate) {
  const page = await browser.newPage()
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.url())
  })
  try {
    const path = 'examples/' + site + '/index.html'
    if (mutate) {
      // Only the example's response is changed. Never alter the on-disk package.
      const original = await readFile(new URL('../../' + path, import.meta.url), 'utf8')
      const body = mutate(original)
      assert.notEqual(body, original, 'The test no longer injects the intended fault')
      await page.route(base + path, (route) => route.fulfill({ contentType: 'text/html', body }))
    }
    await page.addInitScript(() =>
      document.addEventListener('pr-error', (event) => {
        throw event.detail.error
      })
    )
    await page.goto(base + path)
    await page.evaluate(() => document.fonts.ready)
    await run(page)
  } finally {
    await page.close()
    assert.deepEqual(errors, [], site + ' browser errors: ' + errors.join(', '))
  }
}

const pictures = ['Harbor', 'Moonlit hill', 'Balloon ride', 'Woodland']
const keys = ['harbor', 'moon', 'balloon', 'woods']
const files = ['tug.webp', 'rabbit.webp', 'balloon.webp', 'fox.webp']
const message = fc
  .array(fc.constantFrom('a', 'é', '🐳', ' ', 'א', '\n', '<hello>', '&'), {
    maxLength: 21,
    size: 'max',
  })
  .map((parts) => parts.join(''))
const commands = fc.array(
  fc.oneof(
    fc.constantFrom('Next', 'Previous', 'Back', 'Forward'),
    fc.record({ pick: fc.integer({ min: 0, max: 3 }) }),
    fc.record({ text: message }),
    fc.record({ width: fc.integer({ min: 320, max: 1200 }) })
  ),
  { minLength: 1, maxLength: 22, size: 'max' }
)

// Track the expected illustrations independently of the picker and pager. A
// broken page can keep all its controls in sync on the wrong illustration.
async function postcard(page, steps) {
  const visited = [0]
  let cursor = 0
  let text = ''
  let actions = 0
  for (const step of steps) {
    const current = visited[cursor]
    if (step === 'Back' || step === 'Forward') {
      const target = cursor + (step === 'Back' ? -1 : 1)
      if (target < 0 || target >= visited.length) continue
      if (step === 'Back') await page.goBack()
      else await page.goForward()
      cursor = target
      // Native traversal returns before the hashchange listener in some engines.
      await page.waitForFunction(
        (alt) => document.querySelector('#front').alt === alt,
        pictures[visited[cursor]]
      )
    } else if (step === 'Next' || step === 'Previous') {
      const button = page.getByRole('button', { name: step + ' picture' })
      if (actions % 2) await button.press('Enter')
      else await button.click()
      visited.splice(++cursor, Infinity, (current + (step === 'Next' ? 1 : 3)) % 4)
    } else if ('pick' in step) {
      // A repeat press is valid and must leave the history branch intact.
      if (cursor === 0 && current === step.pick) continue
      await page.getByRole('button', { name: pictures[step.pick], exact: true }).click()
      if (current !== step.pick) visited.splice(++cursor, Infinity, step.pick)
    } else if ('width' in step) {
      await page.setViewportSize({ width: step.width, height: 800 })
    } else {
      text = step.text
      await page.getByLabel('Your message').fill(text)
    }
    actions++
    const index = visited[cursor]
    const state = await page.evaluate(() => {
      const find = (selector) => document.querySelector(selector)
      return {
        selected: Array.from(
          document.querySelectorAll('#scenes [aria-pressed=true]'),
          (b) => b.dataset.key
        ),
        image: find('#front').src.split('/').pop(),
        alt: find('#front').alt,
        position: find('#position').textContent,
        address: location.search + location.hash,
        message: find('#message').value,
        preview: find('#copy').textContent,
        fits: document.documentElement.scrollWidth <= innerWidth + 1,
      }
    })
    assert.equal(state.alt, pictures[index], 'Unexpected illustration')
    assert.deepEqual(state, {
      selected: [keys[index]],
      image: files[index],
      alt: pictures[index],
      position: index + 1 + ' / 4',
      address: cursor ? '#picture/' + keys[index] : '',
      message: text,
      preview: text.trim() || 'Today I saw a tiny tugboat…',
      fits: true,
    })
  }
  return actions
}

// Use known words in the actual stories, not the catalog's own matcher.
const books = [
  ['breakfast', 'One Last Toot', 'Tug'],
  ['telescope', 'Moon for Two', 'Mina'],
  ['shadow', 'A Red Dot', 'Nell'],
  ['bakery', 'A Letter for Pip', 'Pip'],
]
const visit = fc.record({
  book: fc.integer({ min: 0, max: 3 }),
  turns: fc.integer({ min: 0, max: 2 }),
  upper: fc.boolean(),
})

async function library(page, visits) {
  const search = page.getByRole('searchbox')
  const dialog = page.getByRole('dialog')
  for (const { book, turns, upper } of visits) {
    const [word, title, character] = books[book]
    await search.fill(upper ? word.toUpperCase() : word)
    assert.deepEqual(
      await page.locator('article h2').allTextContents(),
      [title],
      'Unexpected matches'
    )
    const opener = page.getByRole('button', { name: 'Read ' + title })
    await opener.press('Enter')
    assert.equal(await dialog.getByRole('heading').innerText(), title)
    assert.ok((await dialog.locator('#story').innerText()).includes(character))
    assert.equal(await dialog.locator('#number').innerText(), '1 / 3')
    // Returning to page one disables Back. Keep the keyboard inside the reader.
    await dialog.locator('#turn').press('Space')
    await dialog.locator('#back').press('Enter')
    assert.equal(await dialog.locator('#number').innerText(), '1 / 3')
    assert.equal(await page.evaluate(() => document.activeElement.id), 'turn')
    for (let i = 0; i < turns; i++)
      await dialog.getByRole('button', { name: 'Next' }).press('Space')
    assert.equal(await dialog.locator('#number').innerText(), turns + 1 + ' / 3')
    if (turns === 2) await dialog.getByRole('button', { name: 'Finish' }).press('Enter')
    else await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    assert.ok(
      await opener.evaluate((element) => document.activeElement === element),
      'Return focus to the filtered book'
    )
    await search.fill(word + '-no-match')
    assert.equal(await page.locator('article').count(), 0)
    assert.ok(await page.locator('#empty').isVisible())
    await page.getByRole('button', { name: 'Show all' }).press('Enter')
    await page.locator('article').nth(3).waitFor()
    assert.equal(await search.inputValue(), '')
    assert.deepEqual(
      await page.locator('article h2').allTextContents(),
      books.map(([, title]) => title)
    )
  }
}

// A faulty setup must fail for the expected reason. Browser crashes, import
// failures or unrelated assertions do not count as detecting the mutation.
async function faults(browser) {
  await assert.rejects(
    withPage(
      browser,
      'post',
      (page) => postcard(page, ['Next']),
      (source) =>
        source
          .replace("previous: $('prev')", "previous: $('next')")
          .replace("next: $('next')", "next: $('prev')")
    ),
    (error) =>
      error.code === 'ERR_ASSERTION' &&
      error.actual === 'Woodland' &&
      error.expected === 'Moonlit hill'
  )
  await assert.rejects(
    withPage(
      browser,
      'library',
      (page) => library(page, [{ book: 0, turns: 0, upper: false }]),
      (source) => source.replace("['title', 'setting', 'text']", "['title', 'setting']")
    ),
    (error) =>
      error.code === 'ERR_ASSERTION' &&
      error.actual?.length === 0 &&
      error.expected?.[0] === 'One Last Toot'
  )
}

// Changing menu order must never change the day a reading belongs to.
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
async function weather(page, order, temperature) {
  const menu = page.getByRole('combobox', { name: 'Day', exact: true })
  await menu.evaluate((select, keys) => {
    const options = new Map(Array.from(select.options, (o) => [o.value, o]))
    const value = select.value
    select.replaceChildren(...keys.map((k) => options.get(k)))
    select.value = value
  }, order)
  const day = order[0] === 'Sat' ? order[1] : order[0]
  await menu.selectOption(day)
  const pressed = page.locator('#chart [aria-pressed=true]')
  assert.equal(await pressed.getAttribute('data-key'), day)
  await page.locator('#temp').fill(String(temperature))
  await page.getByRole('button', { name: 'Log day' }).click()
  await page.getByRole('button', { name: 'Clear sample' }).click()
  assert.match(await page.locator('#summary').textContent(), /^1 of 7/)
  for (const key of order.slice().reverse()) {
    await page.locator('#chart [data-key=' + key + ']').press('Space')
    assert.equal(await menu.inputValue(), key)
    assert.equal(await page.locator('#temp').inputValue(), key === day ? String(temperature) : '')
    assert.equal(await page.locator('#clear').isEnabled(), key === day)
  }
}

const fixed = [
  'Next',
  'Back',
  'Forward',
  { text: ' A <b>🌎</b>\n' },
  { pick: 3 },
  'Next',
  'Previous',
  { pick: 3 },
  'Back',
  { pick: 2 },
  { width: 320 },
  { text: 'Ω'.repeat(160) },
  'Next',
]
let actions = 0
let visits = 0
try {
  for (const engine of engines) {
    console.log('Checking interactions in', engine.name(), 'with seed', seed)
    const browser = await engine.launch()
    try {
      await fc.assert(
        fc.asyncProperty(commands, (steps) =>
          withPage(browser, 'post', async (page) => {
            actions += await postcard(page, steps)
          })
        ),
        { seed, numRuns: 7, examples: [[fixed]] }
      )
      await fc.assert(
        fc.asyncProperty(fc.array(visit, { minLength: 1, maxLength: 3 }), (steps) =>
          withPage(browser, 'library', async (page) => {
            await library(page, steps)
            visits += steps.length
          })
        ),
        {
          seed,
          numRuns: 3,
          examples: [[books.map((_, book) => ({ book, turns: book % 3, upper: book % 2 === 1 }))]],
        }
      )
      await fc.assert(
        fc.asyncProperty(
          fc.shuffledSubarray(days, { minLength: 7, maxLength: 7 }),
          fc.integer({ min: -50, max: 60 }),
          (order, temperature) =>
            withPage(browser, 'weather', (page) => weather(page, order, temperature))
        ),
        { seed, numRuns: 4, examples: [[[...days].reverse(), -3]] }
      )
      if (engine === chromium) await faults(browser)
    } finally {
      await browser.close()
    }
  }
} finally {
  server.close()
}
const names = engines.map((engine) => engine.name())
const results = [
  {
    title: 'Postcard history and private drafts',
    components: ['pr-picker', 'pr-sequence'],
    detail:
      actions +
      ' actions across three engines, seed ' +
      seed +
      '. Checked thumbnail identity, paging, browser history, viewport and draft text after each step.',
    engines: names,
  },
  {
    title: 'Search, read and return',
    components: ['pr-catalog', 'pr-sequence', 'pr-dialog'],
    detail:
      visits +
      ' book visits across three engines, seed ' +
      seed +
      '. Checked the result list, first page, page turns, focus after Escape or Finish, empty matches and reset.',
    engines: names,
  },
  {
    title: 'Cloud Diary · menu order',
    components: ['pr-picker', 'pr-input'],
    detail:
      'Reordered the seven days, entered a temperature, cleared only sample readings and revisited every day from the keyboard.',
    engines: names,
  },
  {
    title: 'Deliberate faults detected',
    components: ['pr-sequence', 'pr-catalog'],
    detail:
      'Both disposable copies failed as expected. Swapped paging buttons selected the wrong picture. Omitting story text from search lost a valid match.',
    engines: ['chromium'],
  },
]
for (const row of results) console.log(row.title, row.detail)
const out = process.env.PLAYROOM_QA_OUT
if (out) {
  await mkdir(out, { recursive: true })
  await writeFile(join(out, 'behavior.json'), JSON.stringify(results, null, 2) + '\n')
}
