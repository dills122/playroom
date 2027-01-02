// Picker, tabs and linking must agree about each index, including before upgrade.
// Stop at the supplied root so a child never inherits the outer control's constraints.
export function ownedButtons(root, selector = 'button', grid = false) {
  const boundary = (grid ? 'pr-grid,[data-pr-grid-root]' : 'pr-picker') +
    ',pr-tabs,pr-connected,pr-sequence,pr-command,pr-toast,pr-actions,pr-inspector,pr-path,[data-pr-scope],[data-pr-command]'
  const inside = (node, list) => {
    for (; node && node !== root; node = node.parentElement)
      if (node.matches?.(list)) return true
  }
  const all = Array.from(root.querySelectorAll(selector)).filter(button => !inside(button, boundary))
  // A button without data-key in a dialog, catalog or favorite helps with something else,
  // unless there is nothing besides those to choose. A grid counts every cell.
  const own = all.filter(button =>
    grid || button.matches?.('[data-key],[role=tab]') || !inside(button, 'dialog,pr-catalog,pr-favorite'))
  return own.length ? own : all
}
