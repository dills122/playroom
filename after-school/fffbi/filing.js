// Travel owns Escape, restoring the link inside the dossier and the handoff.
(() => {
  const stamp = document.createElement('b')
  stamp.className = 'classified'
  stamp.setAttribute('aria-hidden', 'true')
  stamp.textContent = 'TOP SECRET'
  window.Playroom?.travel?.(document, {
    selector: 'a.full-copy',
    key: 'bureau.copy', label: 'Opening file…', cancelLabel: 'Cancel',
    cover: stamp,
    leave: () => stamp.getAnimations?.()[0]?.finished,
    arrive: () => stamp.getAnimations?.()[0]?.finished
  })
})()
