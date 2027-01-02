import { ownedButtons } from './owned-buttons.mjs'

// Keep ownership when a button moves between mounted grids, including a grid
// registered by a separately loaded copy of the Web Component bundle.
const owner = Symbol.for('playroom.grid.cell')
const marker = 'data-pr-grid-root'

export function grid(root, columns, options = {}) {
  const width = Math.max(1, Math.floor(columns) || 1)
  const mark = !root.matches?.('pr-grid,[' + marker + ']')
  if (mark) root.setAttribute?.(marker, '')
  let cells = [], entry, stopped = false
  const available = cell => !cell.matches?.(':disabled') && !cell.closest?.('[hidden],[inert]') &&
    (!cell.isConnected || cell.checkVisibility?.({ visibilityProperty: true }) !== false)

  function enter(button) {
    entry = button
    for (const cell of cells) {
      const index = cell === entry ? 0 : -1
      // WebKit needs an explicit 0 on buttons even when tabIndex reads 0.
      if (cell.getAttribute('tabindex') !== String(index)) cell.tabIndex = index
    }
  }
  function focus(event) {
    enter(event.currentTarget)
  }
  function move(event) {
    const { key } = event
    const horizontal = key === 'ArrowLeft' || key === 'ArrowRight'
    const step = key === 'ArrowDown' ? width : key === 'ArrowUp' ? -width : key === 'ArrowLeft' ? -1 : 1
    if (!horizontal && key !== 'ArrowUp' && key !== 'ArrowDown') return
    const start = cells.indexOf(event.currentTarget)
    event.preventDefault()
    for (let i = start + step; cells[i]; i += step) {
      if (horizontal && Math.floor(i / width) !== Math.floor(start / width)) return
      if (available(cells[i])) return cells[i].focus()
      if (!options.skipUnavailable) return
    }
  }

  function release(cell) {
    cell.removeEventListener('focus', focus)
    cell.removeEventListener('keydown', move)
    if (cell[owner]?.grid !== refresh) return
    const { original } = cell[owner]
    delete cell[owner]
    if (original === null) cell.removeAttribute('tabindex')
    else cell.setAttribute('tabindex', original)
  }
  function refresh() {
    if (stopped) return
    const next = ownedButtons(root, 'button', true)
    const kept = new Set(next)
    for (const cell of cells) if (!kept.has(cell)) release(cell)
    cells = next
    for (const cell of cells) {
      if (cell[owner]?.grid === refresh) continue
      const original = cell[owner] ? cell[owner].original : cell.getAttribute('tabindex')
      cell[owner] = { grid: refresh, original }
      cell.addEventListener('focus', focus)
      cell.addEventListener('keydown', move)
    }
    // Recovery sets the next Tab entry. Only a keyboard gesture moves focus.
    const active = root.getRootNode?.().activeElement
    enter(kept.has(active) && available(active) ? active :
      kept.has(entry) && available(entry) ? entry : cells.find(available))
  }
  const observer = typeof MutationObserver === 'function' && new MutationObserver(refresh)
  if (observer) {
    observer.observe(root, { childList: true, subtree: true,
      attributeFilter: ['disabled', 'hidden', 'inert', 'style', 'class', 'data-pr-scope', 'data-pr-command', marker] })
    for (let node = root.parentElement; node; node = node.parentElement)
      observer.observe(node, { attributeFilter: ['disabled', 'hidden', 'inert', 'style', 'class'] })
  }
  refresh()
  function destroy() {
    if (stopped) return
    stopped = true
    if (observer) observer.disconnect()
    cells.forEach(release)
    if (mark) root.removeAttribute?.(marker)
  }
  return { refresh, destroy }
}
