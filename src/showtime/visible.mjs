// Walk the same parent and follow links as the renderer without needing a DOM.
export function visibleSigns(frame) {
  const byKey = new Map(frame.layers.map(layer => [layer.key, layer]))
  return frame.layers.filter(layer => {
    if (layer.type !== 'control' && !(layer.type === 'art' && layer.interactive)) return false
    if (byKey.get(layer.follow)?.hidden) return false
    let depth = 0
    for (let node = layer; node; node = byKey.get(node.parent))
      if (node.hidden || ++depth > 13) return false
    return true
  })
}
