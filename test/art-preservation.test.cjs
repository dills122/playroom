const { test } = require('node:test')
const assert = require('node:assert/strict')

// A write to the button would replace its SVG and its authored label.
function illustrated(label) {
  return Object.defineProperties(new EventTarget(), {
    textContent: { get: () => label?.textContent || '' },
    childElementCount: { value: label ? 2 : 1 },
    querySelector: { value: (selector) => selector === '[data-pr-label]' ? label : null },
  })
}

test('sequence leaves illustrated controls intact and updates only a designated label', async () => {
  const { sequence } = await import('../src/showtime/sequence.mjs')
  const items = ['A', 'B']
  for (const last of [undefined, 'Again']) {
    const label = { textContent: 'Continue' }
    const story = sequence({ items, next: illustrated(label), last, end: 'replay' })
    story.next()
    assert.equal(label.textContent, last ?? 'Replay')
    story.next()
    assert.equal(label.textContent, 'Continue')
    story.destroy()
  }
  const gallery = sequence({ items, next: illustrated(), initial: false, end: 'wrap' })
  gallery.select(1)
  gallery.next()
  assert.equal(gallery.index, 0)
  gallery.destroy()
})
