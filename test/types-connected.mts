import { connected, resolveConnected, type ConnectedProject } from 'playroom-theme/connected'
import bundle from 'playroom-theme/connected.js'
const p: ConnectedProject = {
  format: 'playroom-connected',
  version: 1,
  title: 'Bloom',
  parameter: 'Grow',
  value: 50,
  wide: {
    width: 1000,
    height: 580,
    layers: [
      { key: 'a', type: 'control', label: 'Petal', shape: 'circle', bind: { y: [200, 300] } },
    ],
  },
}
const board = connected(document.body, bundle.validateConnected(p), {
  tallWhen: '(orientation: portrait)',
  debug: (message, detail) => console.log(message, detail.variant, detail.keys),
  activate: (key, layer, { opener, variant, source, method }) => {
    opener.focus()
    console.log(key, layer.label, variant, source, method)
  },
  change: (r) => console.log(r.fallback),
})
board.select(resolveConnected(p.wide, 0).controls[0].key)
board.set(20)
board.destroy()

const range = bundle.inspectRange(p.wide, {
  obstacles: (frame, v) => [{ key: 'face', x: frame.width / 2, y: v + 50 }],
})
const shift = bundle.findFreeSpace(range.samples, 'a')
if (shift) bundle.moveLayer(p.wide.layers[0], range.samples[0].controls[0], shift.dx, shift.dy)
bundle.screenToScene(document.body, p.wide, 10, 10)
bundle.compareFrames(p).shared.map((k) => k.toUpperCase())
connected(document.body, p, {
  activate: (_, layer) => console.log(layer.destination),
  decorate: (button, layer) => (button.title = layer.description ?? layer.label),
}).destroy()
