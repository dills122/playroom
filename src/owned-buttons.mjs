// Picker, tabs and linking must agree about each index, including before upgrade.
// Stop at the supplied root so a child never inherits the outer control's constraints.
export function ownedButtons(root, selector = 'button', grid = false) {
  const boundary = (grid ? 'pr-grid' : 'pr-picker') +
    ',pr-tabs,pr-connected,pr-sequence,pr-catalog,pr-favorite,dialog,[data-pr-scope],[data-pr-command]'
  return Array.from(root.querySelectorAll(selector)).filter(button => {
    for (let node = button; node && node !== root; node = node.parentElement)
      if (node.matches?.(boundary)) return false
    return true
  })
}
