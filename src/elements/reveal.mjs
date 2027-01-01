// Returns the page it brought into view. Other edits must leave a scrolled menu alone.
// A menu that is not on screen yet has nothing to scroll, so try again on its next edit.
export function revealCurrent(nav, last) {
  const current =
    nav.clientWidth &&
    nav.dataset.layout === 'scroll' &&
    nav.querySelector(':scope > [aria-current]:not([aria-current="false"])')
  if (!current) return
  const href = current.getAttribute('href')
  const page = { nav, current, href }
  // Drawing the whole menu again replaces its links without changing the page.
  if (
    last?.nav === nav &&
    (last.current === current || (!nav.contains(last.current) && last.href === href))
  )
    return page
  const link = current.getBoundingClientRect(),
    box = nav.getBoundingClientRect()
  const start = box.left + nav.clientLeft
  nav.scrollLeft +=
    link.left < start ? link.left - start : Math.max(0, link.right - start - nav.clientWidth)
  return page
}
