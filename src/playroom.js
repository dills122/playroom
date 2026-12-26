// Optional, side-effect free on import. Pass DOM nodes, no global selectors.
;(function (root) {
  'use strict'
  function scene(container) {
    const image = container.querySelector(':scope > img')
    function refresh() {
      container.toggleAttribute('data-ready', Boolean(image?.complete && image.naturalWidth))
    }
    image?.addEventListener('load', refresh)
    image?.addEventListener('error', refresh)
    refresh()
    return () => {
      image?.removeEventListener('load', refresh)
      image?.removeEventListener('error', refresh)
      container.removeAttribute('data-ready')
    }
  }
  function react(node, name) {
    node.removeAttribute('data-reaction')
    void node.offsetWidth
    node.dataset.reaction = name
  }
  function on(root, key, activate) {
    const attr = 'data-' + key
    function listener(event) {
      const button = event.target.closest('[' + attr + ']')
      if (button && root.contains(button)) activate(button.getAttribute(attr), button)
    }
    root.addEventListener('click', listener)
    return () => root.removeEventListener('click', listener)
  }
  // Native grouped buttons with one pressed item. Calling select() only updates the view.
  function picker(root, initial, change) {
    const choices = Array.from(root.querySelectorAll('button'))
    function select(index) {
      choices.forEach((b, i) => b.setAttribute('aria-pressed', i === index))
    }
    choices.forEach((button, i) =>
      button.addEventListener('click', () => {
        select(i)
        change(i, button)
      })
    )
    select(initial)
    return select
  }
  function buttons(root, labels, activate, classes = 'pr-button') {
    return Array.from(labels, (label, i) => {
      const b = root.ownerDocument.createElement('button')
      b.type = 'button'
      b.className = classes
      b.textContent = label ?? ''
      if (activate) b.addEventListener('click', () => activate(i, b))
      root.append(b)
      return b
    })
  }
  // Fixed rectangular groups of enabled buttons, with native Enter and Space handling.
  function grid(root, columns) {
    const cells = Array.from(root.querySelectorAll('button'))
    cells.forEach((cell, i) => {
      cell.tabIndex = i === 0 ? 0 : -1
      cell.addEventListener('focus', () => {
        for (const other of cells) other.tabIndex = other === cell ? 0 : -1
      })
      cell.addEventListener('keydown', (event) => {
        const step = {
          ArrowLeft: i % columns ? -1 : 0,
          ArrowRight: i % columns < columns - 1 ? 1 : 0,
          ArrowUp: -columns,
          ArrowDown: columns,
        }[event.key]
        if (step !== undefined) {
          event.preventDefault()
          cells[i + step]?.focus()
        }
      })
    })
  }
  function stamps(root, labels, earned) {
    root.replaceChildren(
      ...labels.map((name, i) => {
        const mark = root.ownerDocument.createElement('b')
        const done = earned.includes(i)
        mark.className = 'pr-stamp'
        mark.toggleAttribute('data-earned', done)
        mark.textContent = done ? '★' : i + 1
        mark.setAttribute('role', 'img')
        mark.title = name + (done ? ' — collected' : ' — open')
        mark.setAttribute('aria-label', mark.title)
        return mark
      })
    )
  }
  const api = { scene, react, on, picker, buttons, grid, stamps }
  if (typeof module === 'object' && module.exports) module.exports = api
  else root.Playroom = Object.assign(root.Playroom || {}, api)
})(globalThis)
