// Pair an authored directory with the picture. Keys are data, never selectors.
// Only author-provided anchors are link destinations. Projects cannot supply URLs.
export function partners(root, { directory, hints, attachments = [] }, nodes, press) {
  const menu = directory?.root
  const commands = directory?.mode === 'commands'
  const events = new AbortController()
  const { signal } = events
  const labels = new Map()
  const saved = new Map()
  let items = new Map()
  let focused, hovered
  function mark(el, name, value) {
    if (!el) return
    if (!saved.has(el)) saved.set(el, new Map())
    const attrs = saved.get(el)
    if (!attrs.has(name)) attrs.set(name, el.getAttribute(name))
    if (value === null) el.removeAttribute(name)
    else el.setAttribute(name, value)
  }
  function restore(el) {
    for (const [name, value] of saved.get(el)) {
      if (value === null) el.removeAttribute(name)
      else el.setAttribute(name, value)
    }
    saved.delete(el)
  }
  function highlight(key) {
    if (!key) return
    const on = focused === key || hovered === key
    nodes.get(key)?.toggleAttribute('data-partner', on)
    labels.get(key)?.toggleAttribute('data-partner', on)
    mark(items.get(key), 'data-partner', on ? '' : null)
  }
  for (const container of [root, menu]) {
    if (!container) continue
    for (const name of ['focusin', 'focusout', 'pointerover', 'pointerout']) {
      container.addEventListener(name, (event) => {
        const button = event.target.closest?.('[data-key]')
        if (!button || !container.contains(button) || (event.relatedTarget?.nodeType && button.contains(event.relatedTarget))) return
        const focus = name.startsWith('focus')
        const last = focus ? focused : hovered
        const key = name.endsWith('out') ? null : button.dataset.key
        if (focus) focused = key
        else hovered = key
        highlight(last)
        highlight(key)
      }, { signal })
    }
  }
  if (!commands) menu?.addEventListener('click', (event) => {
    const button = event.target.closest?.('button[data-key]')
    if (button && menu.contains(button) && !event.defaultPrevented) press(button.dataset.key, button, event)
  }, { signal })

  const positions = attachments.map(({ element }) => ({
    element, x: element.style.getPropertyValue('--pr-x'), y: element.style.getPropertyValue('--pr-y'),
    detached: element.hasAttribute('data-pr-detached'),
  }))
  const percent = (n, size) => Math.max(0, Math.min(100, 100 * n / size)) + '%'
  return {
    prepare(report) {
      items = new Map()
      for (const item of menu?.querySelectorAll('button[data-key],a[data-key][href]') || []) {
        const key = item.dataset.key
        items.set(key, item)
        if (!commands && item.matches('button')) mark(item, 'aria-pressed', String(report.selected === key))
      }
      for (const el of saved.keys()) if (items.get(el.dataset.key) !== el) restore(el)
    },
    handoff(key) {
      const item = items.get(key)
      if (!item) return false
      item.focus()
      return document.activeElement === item
    },
    command(key) {
      if (commands) return items.get(key)
    },
    place(report, overlaps) {
      const { width, height, controls, selected, fallback } = report
      const byKey = new Map(controls.map((c) => [c.key, c]))
      if (hints) {
        for (const [key, el] of labels) {
          if (byKey.has(key)) continue
          el.remove()
          labels.delete(key)
        }
        for (const { key, center, box, label } of controls) {
          if (!labels.has(key)) {
            const el = document.createElement('span')
            el.dataset.spot = key
            el.setAttribute('aria-hidden', 'true')
            labels.set(key, el)
            hints.append(el)
          }
          const el = labels.get(key)
          el.hidden = fallback
          el.textContent = label
          el.style.left = percent(center.x, width)
          el.style.top = percent(center.y + 0.78 * (box.bottom - center.y), height)
        }
      }
      for (const entry of attachments) {
        const { element, key, offsetX = 0, offsetY = 0, placement } = entry
        if (placement) {
          placement(entry, root, report, signal, items, overlaps)
          continue
        }
        const layer = byKey.get(key ?? selected)
        element.toggleAttribute('data-pr-detached', !layer || fallback)
        if (!layer || fallback) continue
        const { center, box } = layer
        element.style.setProperty('--pr-x', percent(center.x + offsetX * (box.right - box.left), width))
        element.style.setProperty('--pr-y', percent(center.y + offsetY * (box.bottom - box.top), height))
      }
      highlight(focused)
      highlight(hovered)
    },
    destroy() {
      events.abort()
      for (const el of labels.values()) el.remove()
      for (const el of saved.keys()) restore(el)
      for (const { element, x, y, detached } of positions) {
        element.style.setProperty('--pr-x', x)
        element.style.setProperty('--pr-y', y)
        element.toggleAttribute('data-pr-detached', detached)
      }
    },
  }
}
