// One changing region, one persistent announcement and one active picture.
;(() => {
  const byId = id => document.getElementById(id)
  const beach = byId('beach')
  const poster = beach.querySelector('pr-picture')
  const source = poster.querySelector('img:not([data-preview])')
  const status = byId('status')
  const retry = byId('retry')
  let current = poster
  let timer

  function report(state) {
    const waiting = state === 'loading'
    beach.setAttribute('aria-busy', String(waiting))
    byId('placeholder').hidden = !waiting || !!current
    if (retry === document.activeElement && state !== 'error') byId('slow').focus()
    retry.hidden = state !== 'error'
    status.textContent = {
      loading: 'Drawing the beach… You can still use the checklist.',
      error: 'The picture could not load. Read the clues or try again.',
      ready: 'Beach ready. Can you spot all three treasures?'
    }[state]
  }
  beach.addEventListener('pr-image', event => {
    if (event.target === current) report(event.detail.state)
  })
  if (window.Playroom && customElements.get('pr-picture')) {
    // A cached image may have finished before this script ran.
    report(poster.dataset.image || (source.complete ? (source.naturalWidth ? 'ready' : 'error') : 'loading'))
    byId('experiments').hidden = byId('instructions').hidden = false
  }

  function request(mode) {
    clearTimeout(timer)
    current?.remove()
    current = null
    report('loading')
    timer = setTimeout(() => {
      current = document.createElement('pr-picture')
      current.setAttribute('preview', 'preview.svg')
      const image = source.cloneNode()
      // Invalid image bytes exercise the real error event without a bad network request.
      if (mode === 'fail') image.src = 'data:image/png;base64,AA=='
      current.append(image)
      beach.prepend(current)
      byId('placeholder').hidden = true
    }, mode === 'slow' ? 2400 : 0)
  }
  for (const mode of ['slow', 'fail', 'retry']) byId(mode).onclick = () => request(mode)

  // Persist only the findings. Derive the count and next clue on every render.
  if (!window.Playroom?.saveSlot) return
  const clues = {
    crab: 'Find the red crab waving on the rocks at left.',
    shell: 'Look below the lighthouse for a pink shell.',
    star: 'Check the rock at right for a golden sea star.'
  }
  const boxes = [...document.querySelectorAll('#finds input')]
  const slot = Playroom.saveSlot('tidepool.discoveries.1', { found: [] }, {
    sets: ['found'],
    validate: data => Array.isArray(data.found) && data.found.every(id => Object.hasOwn(clues, id)),
    notice: byId('storage')
  })
  const progress = document.querySelector('progress')
  const count = byId('count')
  progress.hidden = count.hidden = false
  let unsaved = false
  function paint() {
    for (const box of boxes) box.checked = slot.data.found.includes(box.value)
    const next = boxes.find(box => !box.checked)
    progress.value = boxes.filter(box => box.checked).length
    count.textContent = progress.value + ' of ' + boxes.length
    byId('hint').textContent = next ? clues[next.value] : 'You found all three! Untick a treasure to look again.'
  }
  byId('finds').addEventListener('change', () => {
    const found = boxes.filter(box => box.checked).map(box => box.value)
    slot.data.found.splice(0, slot.data.found.length, ...found)
    unsaved = !slot.save()
    paint()
  })
  function restore() {
    if (!unsaved) slot.refresh()
    paint()
  }
  addEventListener('pageshow', restore)
  addEventListener('storage', event => {
    if (event.key === 'tidepool.discoveries.1' || event.key === null) restore()
  })
  paint()
})()
