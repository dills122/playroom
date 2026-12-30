import { water, sub, port } from './art.js'

function frame(width, height, spots) {
  const hub = {
    type: 'art', key: 'sub', label: 'Captain Pip',
    x: width / 2, y: height / 2,
    width: 320, height: 260,
    svg: sub,
    bind: { angle: [-7, 7] }
  }

  const buttons = spots.map(([key, x, y], i) => ({
    type: 'control', key, label: key,
    shape: 'circle', width: 164, height: 164,
    x, y, fontSize: 32,
    bare: true, svg: port(key), caption: key, captionY: 122,
    bind: { dy: i % 2 ? [22, -22] : [-22, 22] }
  }))

  const cables = buttons.map(button => ({
    type: 'connector', kind: 'cable',
    key: 'hose-' + button.key, label: 'Air hose',
    from: 'sub', to: button.key, sag: 84, stroke: 10
  }))

  const sea = {
    type: 'art', key: 'water', label: 'Water',
    x: width / 2, y: height / 2,
    width, height, svg: water(width, height), locked: true
  }
  return { width, height, layers: [sea, ...cables, hub, ...buttons] }
}

export const project = {
  format: 'playroom-connected', version: 1,
  title: 'Bubble Bay', parameter: 'Current', value: 50,
  wide: frame(800, 520, [
    ['Reef', 168, 128], ['Cave', 672, 146],
    ['Wreck', 123, 361], ['Lab', 626, 390]
  ]),
  tall: frame(480, 728, [
    ['Reef', 113, 119], ['Cave', 357, 142],
    ['Wreck', 116, 577], ['Lab', 363, 603]
  ])
}
