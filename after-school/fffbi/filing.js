// Travel owns Escape, restoring the link inside the dossier and the handoff.
if (window.Playroom?.coverEffect) Playroom.travel?.(document, {
  selector: 'a.full-copy',
  key: 'bureau.copy', label: 'Opening file…', cancelLabel: 'Cancel',
  ...Playroom.coverEffect('classified', { text: 'TOP SECRET' })
})
