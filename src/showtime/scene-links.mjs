import { discoveries } from './discoveries.mjs'

const bindings = new WeakMap()

// A map owns the drawing. The surrounding site still owns its destinations and history.
export function bindScene(map, {
  project, world, root = map?.closest('[data-pr-scope]') || map?.getRootNode(),
  signal, onError, onDiscover, ...options
} = {}) {
  if (map?.localName !== 'pr-connected' || !map.id || !project?.wide)
    throw new TypeError('bindScene needs a named pr-connected and a project')
  if (signal?.aborted) throw signal.reason
  const keys = new Set()
  const destinations = new Set()
  const initial = new Set()
  const visits = new Set(world?.visited)
  for (const frame of [project.wide, project.tall]) {
    if (!frame) continue
    const explicit = new Set()
    for (const layer of frame.layers) {
      if (layer.hidden || !(layer.type === 'control' || (layer.type === 'art' && layer.interactive))) continue
      if (layer.discovery) {
        if (explicit.has(layer.discovery)) throw new TypeError('Duplicate discovery: ' + layer.discovery)
        explicit.add(layer.discovery)
        keys.add(layer.discovery)
      } else if (layer.destination && layer.destination !== (world?.home ?? 'home')) {
        keys.add(layer.destination)
        destinations.add(layer.destination)
        if (visits.has(layer.destination)) initial.add(layer.destination)
      }
    }
  }

  bindings.get(map)?.destroy()
  let dead = false
  const scope = map.closest('[data-pr-scope]')
  const wasBound = map.hasAttribute('data-pr-scene-bound')
  const matches = (el, name) =>
    el.getAttribute(name) === map.id && el.closest('[data-pr-scope]') === scope
  const previous = new Map()
  let sliders, outputs

  function progress(state) {
    for (const el of outputs) {
      if (!previous.has(el)) previous.set(el, el.textContent)
      const suffix = el.dataset.prUnit || 'visited'
      const text = state.count + ' of ' + state.total + ' ' + suffix
      if (el.textContent !== text) el.textContent = text
    }
  }
  const seen = discoveries(keys, { root: scope && root.contains(scope) ? scope : root, initial, onChange(key, state) {
    progress(state)
    onDiscover?.(key, state)
  } })
  function sync(value) {
    for (const slider of sliders)
      if (slider.valueAsNumber !== value) slider.valueAsNumber = value
  }
  function refresh() {
    if (dead) return
    sliders = [...root.querySelectorAll('input[type=range][data-pr-parameter]')]
      .filter(el => matches(el, 'data-pr-parameter'))
    outputs = [...root.querySelectorAll('output[data-pr-progress]')]
      .filter(el => matches(el, 'data-pr-progress'))
    sync(map.controller?.report.value ?? project.value)
    seen.refresh()
    progress(seen)
  }
  function input(event) {
    const el = event.target
    if (el.matches?.('input[type=range]') && matches(el, 'data-pr-parameter'))
      map.controller?.set(el.valueAsNumber)
  }
  function change(event) {
    const report = event.detail?.value
    if (event.target === map && Number.isFinite(report?.value)) sync(report.value)
  }
  // Track a text-directory visit, too. A shared dialog alone cannot identify a discovery.
  let visiting
  function visit({ detail }) {
    if (world && detail?.world === world && detail.id !== visiting && destinations.has(detail.id))
      seen.mark(detail.id)
  }
  function activate(event) {
    if (event.target !== map || dead) return
    const { key, layer } = event.detail
    // A sign without a link in an authored project only selects itself.
    // Hand-written maps without a destinations list can still use key-based routes.
    if (!layer.destination && Array.isArray(project.destinations)) return
    const id = layer.destination || key
    if (world) {
      // A pointer press need not focus a button. Give a native dialog its real opener.
      const active = map.getRootNode().activeElement
      if (!options.directory?.root?.contains(active))
        map.querySelector('button[aria-pressed="true"]')?.focus({ preventScroll: true })
      const previous = visiting
      visiting = id
      let accepted
      try { accepted = world.go(id) } finally { visiting = previous }
      if (!accepted) {
        const message = 'No destination "' + id + '" for ' + key
        if (onError) onError(message)
        else console.warn('Playroom: ' + message)
        return
      }
    }
    if (layer.discovery || destinations.has(id)) seen.mark(layer.discovery || id)
  }
  function destroy() {
    if (dead) return
    dead = true
    bindings.delete(map)
    if (!wasBound) map.removeAttribute('data-pr-scene-bound')
    signal?.removeEventListener('abort', destroy)
    root.removeEventListener('input', input)
    root.removeEventListener('pr:visit', visit)
    map.removeEventListener('pr-change', change)
    map.removeEventListener('pr-activate', activate)
    map.removeEventListener('pr-ready', refresh)
    seen.destroy()
    for (const [node, value] of previous) node.textContent = value
    previous.clear()
  }
  const api = { discoveries: seen, refresh, destroy }
  bindings.set(map, api)
  map.setAttribute('data-pr-scene-bound', '')
  refresh()
  root.addEventListener('input', input)
  root.addEventListener('pr:visit', visit)
  map.addEventListener('pr-change', change)
  map.addEventListener('pr-activate', activate)
  map.addEventListener('pr-ready', refresh)
  signal?.addEventListener('abort', destroy, { once: true })
  map.options = { project, ...options }
  return api
}
