import { discoveries } from './discoveries.mjs'
import { visibleSigns } from './visible.mjs'

// Resolve authored links identically in the Inspector, HTML player and Web Component.
// A project with no destinations property may still delegate routes by key to a host.
function describe(layer, project, home) {
  const { key, label } = layer
  const destination = layer.destination || (Array.isArray(project.destinations) ? null : key)
  const discovery = destination && destination !== home
    ? layer.discovery || layer.destination || null : null
  return { key, label, destination, discovery }
}

export function sceneAction(project, variant, key, home = 'home') {
  const frame = project[variant]
  const layer = frame && visibleSigns(frame).find(item => item.key === key)
  return layer ? describe(layer, project, home) : null
}

export function sceneActions(project, home = 'home') {
  const signs = frame => frame ? visibleSigns(frame).map(l => describe(l, project, home)) : []
  const wide = signs(project.wide), tall = signs(project.tall)
  const keys = [...new Set([...wide, ...tall].map(item => item.discovery).filter(Boolean))]
  return { wide, tall, keys }
}

// One activation can also cause a synchronous pr:visit. Both paths use the same
// discovery key. A directory trigger without a key can only earn a direct visit.
export function sceneInteractions(project, {
  world, root, onDiscover, onSelect, onError, signal,
} = {}) {
  const home = world?.home ?? 'home'
  const plan = sceneActions(project, home)
  const routes = new Map()
  for (const frame of [plan.wide, plan.tall]) {
    for (const { destination, discovery } of frame) {
      if (!discovery) continue
      if (!routes.has(destination)) routes.set(destination, new Set())
      routes.get(destination).add(discovery)
    }
  }
  const initial = world?.discovered ??
    (world?.visited || []).filter(id => routes.get(id)?.has(id))
  const seen = discoveries(plan.keys, { root, initial, onChange: onDiscover })
  let dead = false
  function visit({ detail }) {
    if (!world || detail?.world !== world) return
    // Back/Forward restores the room without activating a second, default sign.
    if (!detail.action && world.discovered && !world.discovered.includes(detail.id)) return
    const item = detail.action?.discovery || detail.id
    if (routes.get(detail.id)?.has(item)) seen.mark(item)
  }
  function activate(layer, opener = null) {
    if (dead) return false
    const action = describe(layer, project, home)
    const { key, destination, discovery } = action
    if (!destination) {
      onSelect?.(action)
      return true
    }
    if (world && !world.go(destination, { key, discovery: discovery || destination, opener })) {
      const message = 'No destination "' + destination + '" for ' + key
      if (onError) onError(message)
      else console.warn('Playroom: ' + message)
      return false
    }
    // Also support a host that provides only go(), without DOM visit events.
    if (discovery) seen.mark(discovery)
    return true
  }
  function destroy() {
    if (dead) return
    dead = true
    root?.removeEventListener('pr:visit', visit)
    signal?.removeEventListener('abort', destroy)
    seen.destroy()
  }
  if (signal?.aborted) destroy()
  else {
    root?.addEventListener('pr:visit', visit)
    signal?.addEventListener('abort', destroy, { once: true })
  }
  return { activate, discoveries: seen, destroy }
}
