// Pass an array or a getter for a playlist that changes with a filter.
export function sequence({
  items,
  previous,
  next,
  position,
  caption,
  change,
  end,
  initial = 0,
  last,
  format = (n, total) => n + ' / ' + total,
  [Symbol.for('playroom.pick')]: pick,
}) {
  const list = () => (typeof items === 'function' ? items() : items)
  // Illustrated buttons opt into relabeling with a text-only child.
  const labelTarget = () => next?.querySelector?.('[data-pr-label]') ?? next
  const target = labelTarget()
  const label = target?.textContent
  let written
  let index = -1
  function show(i = 0, options) {
    const data = list(),
      n = data.length
    if (n && (!Number.isInteger(i) || i < 0 || i >= n)) return
    index = n ? i : -1
    const final = index === n - 1
    if (previous) previous.disabled = n < 2 || (!i && end !== 'wrap')
    if (next) {
      next.disabled = !n || (!end && final) || (end === 'wrap' && n < 2)
      const value = final && n ? last ?? (end === 'replay' ? 'Replay' : label) : label
      if (!target.childElementCount && target.textContent !== value) {
        target.textContent = value
        written = value === label ? undefined : value
      }
    }
    if (position) position.textContent = format(index + 1, n)
    if (caption) caption.textContent = data[index]?.textContent?.trim() ?? data[index] ?? ''
    if (!n) return
    if (!options?.silent) change?.(data[index], index)
    return true
  }
  const report = (kind) => pick?.(kind, list()[index], index)
  function select(i, options) {
    if (show(i, options)) report('code')
  }
  function forward() {
    if (index < 0) return
    if (index + 1 < list().length) return show(index + 1)
    if (typeof end === 'function') end()
    else if (end) return show()
  }
  function back() {
    if (index > 0) return show(index - 1)
    if (end === 'wrap' && index === 0) return show(list().length - 1)
  }
  // The buttons are the visitor. The methods are code.
  const advance = (move, button, other) => () => {
    const from = index
    const focused = button?.matches?.(':focus')
    if (!move()) return
    report(button ? index === from ? 'again' : 'new' : 'code')
    // At either end, disabling the pressed button can drop keyboard focus
    // onto the body. Respect a destination chosen by a page callback.
    if (focused && button.disabled && button.isConnected &&
        (button.matches(':focus') || button.ownerDocument.activeElement === button.ownerDocument.body))
      other?.focus()
  }
  const onBack = advance(back, previous, next), onNext = advance(forward, next, previous)
  previous?.addEventListener('click', onBack)
  next?.addEventListener('click', onNext)
  if (initial !== false) show(initial)
  return {
    get index() {
      return index
    },
    select,
    reset: () => select(),
    previous: advance(back),
    next: advance(forward),
    destroy() {
      previous?.removeEventListener('click', onBack)
      next?.removeEventListener('click', onNext)
      // A new binding reads its ordinary label from the DOM. Leave author edits intact.
      if (
        written !== undefined &&
        target === labelTarget() &&
        !target.childElementCount &&
        target.textContent === written
      ) target.textContent = label
      written = undefined
    },
  }
}
