// Compile only. Use the public package paths to verify the consumer's resolution.
import {
  direction,
  drawer,
  fitScreen,
  movable,
  type DirectionDiagnostic,
  type DirectionOptions,
  type Layout,
} from 'playroom-theme/direction'
import bundle from 'playroom-theme/direction.js'
import {
  artwork,
  attach,
  box,
  clamp,
  fitMode,
  inspect,
  obstacles,
  plot,
  settle,
  type Point,
  type Placement,
} from 'playroom-theme/geometry'

const board = document.createElement('nav')
const wide = {
  kind: 'drawn',
  spacing: 'labels',
  nodes: [
    [20, 40],
    [50, 80],
    [75, 25],
  ],
  zones: [
    {
      points: [
        [5, 5],
        [18, 5],
        [6, 18],
      ],
    },
  ],
  links: {
    map: { pin: [20, 40] },
    moon: { relative: { to: 'map', side: 'right', gap: 12 } },
    stars: [75, 25, -5],
  },
} as const satisfies Layout
const options: DirectionOptions = {
  wide,
  phone: { kind: 'free', links: [[40, 20], [40, 50], { free: [70, 75] }] },
  fluid: { from: 400, to: 900 },
  fit: { host: document.body, mode: 'adaptive', smart: true, flexible: true, minTarget: 44 },
  variants: [{ name: 'landscape', maxHeight: 390, layout: { ratio: 185 } }],
  debug(message, issue) {
    const detail: DirectionDiagnostic = issue
    console.log(message, detail.code, detail.width, detail.variant, detail.inset?.toFixed())
  },
  change(report) {
    if (report.fluid !== null) console.log(report.fluid.toFixed(2))
    for (const { code, key } of report.diagnostics) console.log(code, key)
  },
}
const instance = direction(board, options)
instance.screen?.set(true)
instance.refresh()?.locations.map((p) => p.key)
instance.destroy()
bundle.direction(board, { wide, fluid: true, fit: true }).destroy()
bundle.direction(board, { debug: (message: string) => console.warn(message) }).destroy()
const screen = fitScreen(document.body, {
  canvas: board,
  change(state) {
    state.minTarget?.toFixed()
  },
})
screen.state?.scale.toFixed(3)
screen.destroy()
movable(board).reset()
drawer(document.createElement('dialog'))('Readout', 'Ready')
const boxes = [box('art', 10, 20, 40, 30), ...obstacles(wide.zones, 400, 300)]
inspect(boxes, 400, 300)
const fit = settle(boxes, 400, 300, 8, 24)
fitMode(clamp(fit.moves[0], 0, 30), 520, false)
const positions: Point[] = [{ x: 30, y: 45 }]
const links: Placement[] = [wide.links.map]
const sizes = [{ width: 40, height: 60 }]
attach(positions, links, sizes)
plot(
  { ...wide, links },
  400,
  300,
  document.createElementNS('http://www.w3.org/2000/svg', 'path'),
  sizes
)
// @ts-expect-error Relation sides use a small set of public names.
direction(board, { wide: { links: [{ relative: { to: 'a', side: 'up' } }] } })
// @ts-expect-error The blend needs both endpoints.
direction(board, { fluid: { from: 300 } })
// @ts-expect-error Unknown fitting modes should fail in the editor.
fitScreen(document.body, { mode: 'panorama' })

import { directory } from 'playroom-theme/world'
const radio = {
  kind: 'orbit',
  reserve: [5, 45],
  panels: [{ kind: 'row', x: 5, y: 80, width: 90, height: 18 }],
  crop: { height: 52, safe: [10, 20, 90, 80], focus: [50, 50] },
  links: [{ socket: [28, 63] }, { panel: 1 }],
} as const satisfies Layout
const projected = artwork(radio, 800, 520, 600 / 390)
plot(
  radio,
  800,
  520,
  document.createElementNS('http://www.w3.org/2000/svg', 'path'),
  [],
  6,
  [],
  projected
)
const menu = directory(board, document.createElement('nav'), document.createElement('button'))
menu.show(true)
menu.select('am')
menu.destroy()
