// Runs inside a Chromium page. Count actual layout changes, independent of tag names,
// custom element registration and any purely decorative change in the theme.
export function layoutImpact() {
  const styles = Array.from(document.styleSheets).filter(
    (sheet) => !sheet.disabled && sheet.href && new URL(sheet.href).pathname.includes('/dist/')
  )
  // A button row or a decorative stack alone is insufficient evidence.
  const layouts = ['world', 'sidebar', 'workspace']
  const candidates = []
  for (const layout of layouts) {
    for (const node of document.querySelectorAll('.pr-' + layout)) {
      if (!node.offsetWidth || !node.offsetHeight || node.closest('footer,nav')) continue
      const children = Array.from(node.children).filter((child) => child.getClientRects().length)
      if (children.length < 2) continue
      const value = getComputedStyle(node).display
      if (value === 'grid' || value === 'flex') candidates.push({ node, layout, value })
    }
  }
  const changed = []
  try {
    for (const sheet of styles) sheet.disabled = true
    for (const { node, layout, value } of candidates) {
      const without = getComputedStyle(node).display
      if (value !== without) changed.push({ layout, value, without })
    }
  } finally {
    for (const sheet of styles) sheet.disabled = false
  }
  return changed
}
