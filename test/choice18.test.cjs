const { test } = require('node:test')
const assert = require('node:assert/strict')
const { picker, grid } = require('../src/playroom.js')

function button(key) {
  const attrs = new Map()
  if (key) attrs.set('data-key', key)
  return Object.assign(new EventTarget(), {
    getAttribute: (name) => attrs.get(name) ?? null,
    setAttribute: (name, value) => attrs.set(name, String(value)),
    removeAttribute: (name) => attrs.delete(name),
    focus() {
      this.dispatchEvent(new Event('focus'))
    },
  })
}

test('picker mirrors repeated activations silently and passes the original click', () => {
  const choices = [button('pond'), button('house')]
  const mirror = picker({ querySelectorAll: () => [button('house'), button('pond')] }, 1, assert.fail)
  const root = { querySelectorAll: () => choices }
  const calls = []
  const pick = picker(root, 0, (index, target, event) => {
    calls.push({ index, target, event, selected: pick.index })
    mirror.selectKey(target.getAttribute('data-key'))
  })
  const arrows = grid(root, 2)
  choices[0].dispatchEvent(Object.assign(new Event('keydown'), { key: 'ArrowRight' }))
  assert.equal(choices[1].tabIndex, 0)
  assert.equal(pick.index, 0)
  assert.equal(calls.length, 0)
  for (const detail of [0, 1]) {
    const event = Object.assign(new Event('click'), { detail })
    choices[1].dispatchEvent(event)
    assert.equal(calls.length, 1)
    const call = calls.pop()
    assert.equal(call.index, 1)
    assert.equal(call.selected, 1)
    assert.equal(call.target, choices[1])
    assert.equal(call.event, event)
    assert.equal(mirror.index, 0)
  }
  arrows.destroy()
  pick.destroy()
  mirror.destroy()
})

test('picker reads current keys, supports silent selection and restores authored state', () => {
  const choices = [button(), button('sky'), button('sky')]
  const pressed = () => choices.map((b) => b.getAttribute('aria-pressed'))
  choices[0].setAttribute('aria-pressed', 'true')
  const pick = picker({ querySelectorAll: () => choices }, 0, assert.fail)
  assert.equal(pick.select, pick)
  assert.equal(pick.selectKey('sky'), true)
  assert.equal(pick.index, 1)
  choices[1].setAttribute('data-key', 'cloud')
  assert.equal(pick.selectKey('sky'), true)
  assert.equal(pick.selectKey('missing'), false)
  assert.equal(pick.index, 2)
  assert.deepEqual(pressed(), ['false', 'false', 'true'])
  pick.select(-1)
  assert.equal(pick.index, -1)
  assert.deepEqual(pressed(), ['false', 'false', 'false'])
  pick(1)
  assert.equal(pick.index, 1)
  pick.destroy()
  pick.select(0)
  assert.equal(pick.selectKey('sky'), false)
  choices[2].dispatchEvent(new Event('click'))
  assert.deepEqual(pressed(), ['true', null, null])
})

test('silent sequence restoration redraws labels and controls without saving', async () => {
  const { sequence } = await import('playroom-theme/sequence')
  const previous = button(), next = button(), position = {}, caption = {}
  next.textContent = 'Next'
  const saves = []
  const reel = sequence({
    items: ['First', 'Second', 'Third'],
    previous, next, position, caption,
    last: 'Finish',
    change: (item, index) => saves.push([item, index]),
  })
  assert.deepEqual(saves, [['First', 0]])
  reel.select(2, { silent: true })
  assert.equal(reel.index, 2)
  assert.equal(position.textContent, '3 / 3')
  assert.equal(caption.textContent, 'Third')
  assert.equal(next.textContent, 'Finish')
  assert.equal(next.disabled, true)
  assert.equal(previous.disabled, false)
  reel.select(0, { silent: true })
  assert.equal(next.textContent, 'Next')
  assert.equal(previous.disabled, true)
  assert.equal(next.disabled, false)
  assert.equal(saves.length, 1)
  next.dispatchEvent(new Event('click'))
  reel.select(1)
  reel.select(2, { silent: false })
  assert.deepEqual(saves.slice(1), [['Second', 1], ['Second', 1], ['Third', 2]])
  reel.destroy()
})
