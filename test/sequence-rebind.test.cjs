const { test } = require('node:test')
const assert = require('node:assert/strict')
const items = ['Finn', 'Faye', 'Izzy']

function button(illustrated = false) {
  const next = new EventTarget()
  if (!illustrated) {
    next.textContent = 'Next desk'
    return { next, label: next }
  }
  const label = { textContent: 'Next desk' }
  // Writing the entire button's text would remove its SVG sibling.
  next.childElementCount = 2
  next.querySelector = (selector) => (selector === '[data-pr-label]' ? label : null)
  Object.defineProperty(next, 'textContent', {
    get: () => label.textContent,
    set: () => assert.fail('Replaced illustrated button contents'),
  })
  return { next, label }
}

for (const illustrated of [false, true]) {
  const kind = illustrated ? 'nested data-pr-label' : 'plain text'
  test(`sequence restores ${kind} before rebind and advances once per click`, async () => {
    const { sequence } = await import('playroom-theme/sequence')
    const { next, label } = button(illustrated)
    const changes = []
    const bind = () =>
      sequence({
        items,
        next,
        initial: false,
        last: 'Final report',
        end: 'wrap',
        change: (item) => changes.push(item),
      })
    const first = bind()
    first.select(2)
    assert.equal(label.textContent, 'Final report')
    first.destroy()
    assert.equal(label.textContent, 'Next desk')
    const second = bind()
    second.select(0)
    next.dispatchEvent(new Event('click'))
    assert.deepEqual(changes, ['Izzy', 'Finn', 'Faye'])
    assert.equal(second.index, 1)
    assert.equal(label.textContent, 'Next desk')
    next.dispatchEvent(new Event('click'))
    first.destroy()
    assert.equal(label.textContent, 'Final report')
    second.destroy()
    assert.equal(label.textContent, 'Next desk')
  })

  test(`sequence preserves author changes to ${kind} on teardown`, async () => {
    const { sequence } = await import('playroom-theme/sequence')
    const { next, label } = button(illustrated)
    const first = sequence({ items, next, initial: 2, end: 'replay' })
    label.textContent = 'Continue'
    first.destroy()
    assert.equal(label.textContent, 'Continue')
    const second = sequence({ items, next, initial: 2, end: 'replay' })
    assert.equal(label.textContent, 'Replay')
    second.destroy()
    assert.equal(label.textContent, 'Continue')
  })
}

test('sequence does not own an existing ending label or replace new child elements', async () => {
  const { sequence } = await import('playroom-theme/sequence')
  const { next } = button()
  const first = sequence({ items, next, initial: false, end: 'replay' })
  next.textContent = 'Replay'
  first.select(2)
  first.destroy()
  assert.equal(next.textContent, 'Replay')
  next.textContent = 'Next'
  const second = sequence({ items, next, initial: 2, end: 'replay' })
  next.childElementCount = 1
  second.destroy()
  assert.equal(next.textContent, 'Replay')
})

test('sequence leaves a label moved out of the button alone', async () => {
  const { sequence } = await import('playroom-theme/sequence')
  const { next, label } = button(true)
  const controller = sequence({ items, next, initial: 2, end: 'replay' })
  next.querySelector = () => null
  controller.destroy()
  assert.equal(label.textContent, 'Replay')
})
