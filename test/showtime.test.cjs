const { test } = require('node:test')
const assert = require('node:assert/strict')
const { gzipSync } = require('node:zlib')
const { readFileSync } = require('node:fs')
const api = require('../dist/showtime.js')
const button = (label = '') =>
  Object.assign(new EventTarget(), {
    textContent: label,
    dataset: {},
    focus() {
      this.focused = true
    },
    click() {
      this.dispatchEvent(new Event('click'))
    },
  })

test('individual imports match the optional API and total gzip stays below 6.375 KiB', async () => {
  const files = [
    'stage.css',
    'composition.css',
    'showtime.js',
    ...['glass', 'metal', 'rubber', 'velvet'].map((v) => 'materials/' + v + '.css'),
  ]
  for (const key of ['composition', 'activity', 'guide', 'sequence', 'viewport']) {
    assert.equal(typeof api[key], 'function')
    assert.equal(typeof (await import('playroom-theme/' + key))[key], 'function')
  }
  assert.ok(files.reduce((n, f) => n + gzipSync(readFileSync('dist/' + f)).length, 0) < 6.375 * 1024)
  assert.doesNotMatch(readFileSync('dist/playroom.css', 'utf8'), /\.pr-(?:composition|stage|guide)\b/)
})

test('sequences handle empty or changing lists, replay, finish and detach', () => {
  const next = button('Next'),
    previous = button(),
    position = button(),
    caption = button()
  const items = []
  const s = api.sequence({ items: () => items, next, previous, position, caption, end: 'replay' })
  assert.equal(next.disabled, true)
  assert.equal(position.textContent, '0 / 0')
  items.push('A', 'B')
  s.reset()
  assert.equal(previous.disabled, true)
  next.click()
  assert.equal(caption.textContent, 'B')
  assert.equal(next.textContent, 'Replay')
  next.click()
  assert.equal(s.index, 0)
  s.select(-1)
  assert.equal(s.index, 0)
  s.destroy()
  next.click()
  assert.equal(s.index, 0)
  let finished = 0
  const f = api.sequence({ items, next, initial: 1, last: 'Finish', end: () => finished++ })
  assert.equal(next.textContent, 'Finish')
  next.click()
  assert.equal(finished, 1)
  f.destroy()
})
test('guides retain the instruction across hints and feedback', () => {
  const output = Object.assign(button('Find a bird'), {
    hasAttribute() {
      return false
    },
    setAttribute(k, v) {
      this[k] = v
    },
  })
  const hint = button(),
    repeat = button(),
    portrait = {}
  const g = api.guide(output, {
    hints: ['Up', 'Tree'],
    hint,
    repeat,
    portrait,
    poses: { complete: 'happy' },
  })
  hint.click()
  assert.equal(output.textContent, 'Up')
  repeat.click()
  assert.equal(output.textContent, 'Find a bird')
  hint.click()
  hint.click()
  assert.equal(output.textContent, 'Tree')
  g.celebrate('Success')
  assert.equal(portrait.src, 'happy')
  assert.equal(output.role, 'status')
  g.say('Next')
  hint.click()
  assert.equal(output.textContent, 'Up')
  g.destroy()
  repeat.click()
  assert.equal(output.textContent, 'Up')
})
test('activity suspends timers, resets focus and cancels pending callbacks', async () => {
  const start = button('Go'),
    focus = button(),
    result = button()
  result.dataset.stateView = 'success complete'
  let count = 0
  const game = api.activity({ dataset: {}, querySelectorAll: () => [result] }, { start, focus })
  const sleep = () => new Promise((resolve) => setTimeout(resolve, 20))
  start.click()
  assert.ok(focus.focused)
  game.delay(() => count++, 1)
  game.pause()
  await sleep()
  assert.equal(count, 0)
  game.resume()
  await sleep()
  assert.equal(count, 1)
  game.delay(() => count++, 1)
  game.finish(20)
  assert.ok(!result.hidden && start.focused)
  assert.equal(start.textContent, 'Play again')
  game.reset()
  assert.ok(result.hidden)
  game.start()
  game.delay(() => count++, 1)
  game.destroy()
  await sleep()
  assert.equal(count, 1)
})
