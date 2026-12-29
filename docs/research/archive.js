// Only the two long collections need a shortcut back to their controls.
;(() => {
  const search = document.getElementById('search')
  const cards = document.getElementById('cards') || document.getElementById('grid')
  const group = document.querySelector('#filters, aside .tools')
  if (!search || !cards || !group) return
  const shortcuts = document.createElement('div')
  shortcuts.className = 'field-return'
  shortcuts.setAttribute('role', 'group')
  shortcuts.setAttribute('aria-label', 'Collection shortcuts')
  const jump = document.createElement('button')
  const resume = document.createElement('button')
  jump.textContent = '↑ Filters'
  resume.textContent = 'Back to results'
  shortcuts.append(jump, resume)
  document.body.append(shortcuts)
  let last
  function sync() {
    const stuck = cards.getBoundingClientRect().top < -160
    if (stuck && group.getBoundingClientRect().bottom < 0) last = null
    shortcuts.hidden = (!stuck && !last) || document.querySelector('dialog[open]') !== null
    jump.hidden = !stuck || !!last
    resume.hidden = !last
  }
  jump.onclick = () => {
    const target = Array.from(cards.children).find(c => c.getBoundingClientRect().bottom > innerHeight / 2) || cards
    last = { target, top: target.getBoundingClientRect().top }
    const top = group.getBoundingClientRect().top + scrollY
    window.scrollTo({ top: Math.min(top, cards.getBoundingClientRect().top + scrollY) - 30, behavior: 'instant' })
    search.focus({ preventScroll: true })
    sync()
  }
  resume.onclick = () => {
    const { target, top } = last.target.isConnected ? last : { target: cards, top: 0 }
    last = null
    window.scrollBy({ top: target.getBoundingClientRect().top - top, behavior: 'instant' })
    const actions = Array.from(target.querySelectorAll('a,button'))
    const next = actions.find(el => {
      const box = el.getBoundingClientRect()
      return box.top > 0 && box.bottom < innerHeight
    }) || target
    if (next === target) next.tabIndex = -1
    next.focus({ preventScroll: true })
    sync()
  }
  group.addEventListener('input', () => {
    last = null
    requestAnimationFrame(sync)
  })
  addEventListener('scroll', sync, {passive:true})
  addEventListener('resize', sync)
  new MutationObserver(sync).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] })
  sync()
})()
