function frame(width, height, spots) {
  const hub = {
    type: 'art', key: 'sub', label: 'Captain Pip',
    x: width / 2, y: height / 2,
    width: 320, height: 260,
    svg: '<circle cx="160" cy="130" r="108" fill="#ffc64a"/>'
  }

  const buttons = spots.map(([key, x, y]) => ({
    type: 'control', key, label: key,
    shape: 'circle', width: 164, height: 164,
    x, y, fontSize: 32
  }))

  const cables = buttons.map(button => ({
    type: 'connector', kind: 'cable',
    key: 'hose-' + button.key, label: 'Air hose',
    from: 'sub', to: button.key, sag: 84, stroke: 10
  }))

  return { width, height, layers: [...cables, hub, ...buttons] }
}

export const project = {
  format: 'playroom-connected', version: 1,
  title: 'Bubble Bay', parameter: 'Current', value: 50,
  wide: frame(800, 520, [
    ['Reef', 168, 128], ['Cave', 672, 146],
    ['Wreck', 123, 361], ['Lab', 626, 390]
  ])
}
