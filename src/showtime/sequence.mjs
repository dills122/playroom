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
}) {
  const list = () => (typeof items === 'function' ? items() : items)
  // Illustrated buttons opt into relabeling with a text-only child.
  const labelTarget = () => next?.querySelector?.('[data-pr-label]') ?? next
  const target = labelTarget()
  const label = target?.textContent
  let written
  let index = -1
  function select(i = 0, options) {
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
    if (n && !options?.silent) change?.(data[index], index)
  }
  function forward() {
    if (index < 0) return
    if (index + 1 < list().length) select(index + 1)
    else if (typeof end === 'function') end()
    else if (end) select()
  }
  function back() {
    if (index > 0) select(index - 1)
    else if (end === 'wrap' && index === 0) select(list().length - 1)
  }
  previous?.addEventListener('click', back)
  next?.addEventListener('click', forward)
  if (initial !== false) select(initial)
  return {
    get index() {
      return index
    },
    select,
    reset: () => select(),
    previous: back,
    next: forward,
    destroy() {
      previous?.removeEventListener('click', back)
      next?.removeEventListener('click', forward)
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
