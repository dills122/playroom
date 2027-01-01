// Optional, side-effect free on import. Pass DOM nodes, no global selectors.
;(function (root) {
  'use strict'
  const { ownedButtons } = require('./owned-buttons.mjs')
  function scene(container) {
    const image = container.querySelector(':scope > img')
    // A server that knows the picture's size can mark the scene ready before it loads.
    const served = container.hasAttribute('data-ready')
    function refresh() {
      if (image && !image.complete) return
      container.toggleAttribute('data-ready', Boolean(image?.naturalWidth))
    }
    image?.addEventListener('load', refresh)
    image?.addEventListener('error', refresh)
    refresh()
    return () => {
      image?.removeEventListener('load', refresh)
      image?.removeEventListener('error', refresh)
      if (!served) container.removeAttribute('data-ready')
    }
  }
  function needsContainment(node) {
    const view = node.ownerDocument.defaultView
    if (!view) return true
    // Include a shadow host or slot when a feedback message lives in a component.
    let parent = node
    while ((parent = parent.assignedSlot || parent.parentElement || parent.getRootNode().host)) {
      const style = view.getComputedStyle(parent)
      if (style.overflowX !== 'visible' || style.overflowY !== 'visible') return true
    }
    const box = node.getBoundingClientRect()
    const extra = Math.max(8, .35 * (box.width + box.height))
    return Math.min(box.left, box.top, view.innerWidth - box.right, view.innerHeight - box.bottom) < extra
  }
  function react(node, name, { contain = false } = {}) {
    node.removeAttribute('data-reaction')
    node.toggleAttribute('data-pr-contained', contain === true || (contain === 'auto' && needsContainment(node)))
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
  // Keep authored state when a framework unmounts and reconnects the same DOM.
  function binding(nodes, attribute) {
    const original = nodes.map((b) => b.getAttribute(attribute))
    const life = new AbortController()
    function destroy() {
      if (life.signal.aborted) return
      life.abort()
      nodes.forEach((b, i) => {
        if (original[i] === null) b.removeAttribute(attribute)
        else b.setAttribute(attribute, original[i])
      })
    }
    return { signal: life.signal, destroy }
  }
  // Native grouped buttons with one pressed item. Calling select() only updates the view.
  function picker(root, initial, change) {
    const choices = ownedButtons(root)
    const life = binding(choices, 'aria-pressed')
    let current = -1
    function select(index) {
      if (life.signal.aborted) return
      current = Number.isInteger(index) && choices[index] ? index : -1
      choices.forEach((b, i) => b.setAttribute('aria-pressed', i === current))
    }
    choices.forEach((button, i) =>
      button.addEventListener(
        'click',
        (event) => {
          select(i)
          change?.(i, button, event)
        },
        life
      )
    )
    select(initial)
    Object.defineProperty(select, 'index', { get: () => current })
    select.select = select
    select.selectKey = (key) => {
      if (life.signal.aborted || typeof key !== 'string') return false
      const index = choices.findIndex((button) => button.getAttribute('data-key') === key)
      if (index < 0) return false
      select(index)
      return true
    }
    select.destroy = life.destroy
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
    const cells = ownedButtons(root, 'button', true)
    const life = binding(cells, 'tabindex')
    // Rebinding a focused grid won't fire a new focus event.
    const entry = Math.max(0, cells.indexOf(root.getRootNode?.().activeElement))
    cells.forEach((cell, i) => {
      cell.tabIndex = i === entry ? 0 : -1
      cell.addEventListener(
        'focus',
        () => {
          for (const other of cells) other.tabIndex = other === cell ? 0 : -1
        },
        life
      )
      cell.addEventListener(
        'keydown',
        (event) => {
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
        },
        life
      )
    })
    return { destroy: life.destroy }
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
  // Node discovers the named exports from the literal assignment.
  if (typeof module === 'object' && module.exports)
    module.exports = { scene, react, on, picker, buttons, grid, stamps }
  else
    root.Playroom = Object.assign(root.Playroom || {}, {
      scene,
      react,
      on,
      picker,
      buttons,
      grid,
      stamps,
    })
})(globalThis)
