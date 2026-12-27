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
  change: (r) => console.log(r.fallback),
})
board.select(resolveConnected(p.wide, 0).controls[0].key)
board.set(20)
board.destroy()
