// Keep the table, native buttons, cell contents and row listeners intact.
const bindings = new WeakMap()

export function sortable(table, { locale, numeric = true } = {}) {
  if (table?.localName !== 'table') throw TypeError('Expected a table')
  const compare = new Intl.Collator(locale || table.closest('[lang]')?.lang || undefined, {
    numeric,
    sensitivity: 'base',
  }).compare
  bindings.get(table)?.destroy()
  const life = new AbortController()
  const header = table.tHead?.rows[0] ?? table.rows[0]
  const columns = new Map()

  function sort(index, direction) {
    const column = columns.get(index)
    if (!column || life.signal.aborted) return false
    const { cell, button } = column
    if (button.disabled || button.getAttribute('aria-disabled') === 'true') return false
    direction ??= cell.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending'
    if (direction !== 'ascending' && direction !== 'descending') return false
    const number = cell.dataset.sort === 'number'
    const sign = direction === 'ascending' ? 1 : -1
    for (const body of table.tBodies) {
      const rows = [...body.rows]
        .filter((row) => row !== header)
        .map((row) => {
          const item = row.cells[index]
          const key = (item?.dataset.sortValue ?? item?.textContent ?? '').trim()
          return { row, key, empty: !key || (number && !Number.isFinite(Number(key))) }
        })
      rows.sort((a, b) => {
        if (a.empty || b.empty) return Number(a.empty) - Number(b.empty)
        return sign * (number ? Number(a.key) - Number(b.key) : compare(a.key, b.key))
      })
      const current = [...body.rows].filter((row) => row !== header)
      if (rows.some(({ row }, i) => current[i] !== row)) {
        // Moving a row drops its focus. Leaving that row in place would keep it, but then
        // browsers scroll the page to follow the row.
        const active = table.getRootNode().activeElement
        const held = body.contains(active)
        for (const { row } of rows) body.append(row)
        if (held) active.focus({ preventScroll: true })
      }
    }
    for (const th of header.cells) th.removeAttribute('aria-sort')
    cell.setAttribute('aria-sort', direction)
    return true
  }

  for (const cell of header?.cells ?? []) {
    if (cell.localName !== 'th' || cell.colSpan !== 1 || cell.rowSpan !== 1) continue
    const existing = cell.querySelector(':scope > button')
    if (!existing && !cell.hasAttribute('data-sort')) continue
    const button = existing ?? table.ownerDocument.createElement('button')
    if (!existing) {
      button.type = 'button'
      button.append(...cell.childNodes)
      cell.append(button)
    }
    columns.set(cell.cellIndex, { cell, button, existing })
    button.setAttribute('data-pr-sort', '')
    button.addEventListener(
      'click',
      (event) => {
        event.preventDefault()
        sort(cell.cellIndex)
      },
      life
    )
  }

  // Reconcile inserts, filtered rows and edits. Already ordered rows need no DOM writes.
  const watch = new MutationObserver(() => {
    for (const [index, { cell }] of columns) {
      const direction = cell.getAttribute('aria-sort')
      if (direction && !sort(index, direction)) cell.removeAttribute('aria-sort')
    }
  })
  watch.observe(table, {
    childList: true,
    subtree: true,
    characterData: true,
    attributeFilter: ['data-sort-value'],
  })
  const binding = {
    sort,
    destroy() {
      if (life.signal.aborted) return
      watch.disconnect()
      life.abort()
      bindings.delete(table)
      for (const { button, existing } of columns.values()) {
        button.removeAttribute('data-pr-sort')
        if (!existing) button.replaceWith(...button.childNodes)
      }
      // Preserve the displayed order and its aria-sort, including across remounts.
      columns.clear()
    },
  }
  bindings.set(table, binding)
  return binding
}
