// A single set of illustrations serves both the link shelf and the two arranged scenes.
(() => {
  if (!window.Playroom?.worlds || !Playroom.connected || !Playroom.sceneInteractions) return
  const root = document.getElementById('museum')
  const layout = document.getElementById('layout')
  const pieces = new Map([...root.querySelectorAll('[data-piece]')].map(el => [el.dataset.piece, el]))
  const voice = root.querySelector('.whisper')
  const reactions = {
    cat: ['Prrrrr! That’s Marmalade.', 'Shhh… Marmalade’s asleep.'],
    plant: ['One drop of water and four new flowers!', 'Seeds for next spring.'],
    trick: ['Ribbit! You found the sock thief!', 'Who, me? I never touched it.'],
  }
  const active = new Set()
  function frame(width, height, size) {
    const layers = []
    for (const [key, piece] of pieces) {
      const [left, top, width, height] = piece.dataset[size].split(' ').map(Number)
      const destination = piece.hash?.slice(1)
      layers.push({
        key, label: piece.getAttribute('aria-label'), destination, type: 'control',
        x: left + width / 2, y: top + height / 2, width, height, bare: true, caption: '',
        shape: ['cat', 'plant'].includes(key) ? 'ellipse' : 'box',
      })
    }
    return { width, height, layers }
  }
  const world = Playroom.worlds(root, { id: 'curious-cabinet' })
  const portrait = matchMedia('(orientation: portrait)')
  const variant = () => portrait.matches ? 'tall' : 'wide'
  const project = {
    format: 'playroom-connected', version: 1, title: document.title,
    destinations: [], value: 0, parameter: 'Light', wide: frame(1000, 646, 'wide'), tall: frame(576, 910, 'tall'),
  }
  // Worlds owns the rooms. Unlinked objects only react inside this cabinet.
  const actions = Playroom.sceneInteractions(project, {
    root, world,
    onSelect({ key }) {
      if (active.has(key)) active.delete(key)
      else active.add(key)
      voice.textContent = reactions[key][active.has(key) ? 0 : 1]
      cabinet.refresh()
    },
  })
  const cabinet = Playroom.connected(layout, project, {
    variant: variant(),
    decorate(button, { key, destination }) {
      const layer = button.parentElement
      if (!layer.querySelector('.painting')) {
        const art = pieces.get(key).firstElementChild.cloneNode(true)
        art.classList.add('painting')
        art.setAttribute('aria-hidden', 'true')
        // The engine retains its first SVG for the focus ring.
        layer.insertBefore(art, button)
      }
      if (destination) button.removeAttribute('aria-pressed')
      else {
        button.setAttribute('aria-pressed', String(active.has(key)))
        layer.classList.toggle('on', active.has(key))
      }
    },
    activate(key, layer) {
      actions.activate(layer, layout.querySelector('[data-key="' + key + '"]'))
    },
  })
  portrait.addEventListener('change', () => cabinet.update(project, variant()))
  root.querySelector('.pieces').hidden = true
  root.addEventListener('pr:room', ({ detail }) => {
    if (detail.id === 'cabinet') cabinet.refresh()
  })
})()
