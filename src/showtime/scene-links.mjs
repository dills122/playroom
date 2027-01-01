import { sceneInteractions } from './scene-actions.mjs'

const bindings = new WeakMap()

// A map owns the drawing. The surrounding site still owns its destinations and history.
export function bindScene(map, {
  project, world, root = map?.closest('[data-pr-scope]') || map?.getRootNode(),
  signal, onError, onDiscover, onSelect, ...options
} = {}) {
  if (map?.localName !== 'pr-connected' || !map.id || !project?.wide)
    throw new TypeError('bindScene needs a named pr-connected and a project')
  if (signal?.aborted) throw signal.reason
  for (const frame of [project.wide, project.tall]) {
    const explicit = new Set()
    for (const layer of frame?.layers || []) {
      if (layer.hidden || !layer.discovery) continue
      if (explicit.has(layer.discovery)) throw new TypeError('Duplicate discovery: ' + layer.discovery)
      explicit.add(layer.discovery)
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
      // Ownership can change synchronously, before the mutation observer runs.
      if (!root.contains(el) || !matches(el, 'data-pr-progress')) continue
      if (!previous.has(el)) previous.set(el, el.textContent)
      const suffix = el.dataset.prUnit || 'visited'
      const text = state.count + ' of ' + state.total + ' ' + suffix
      if (el.textContent !== text) el.textContent = text
    }
  }
  const interactions = sceneInteractions(project, {
    root: scope && root.contains(scope) ? scope : root, world, onSelect, onError,
    onDiscover(key, state) {
      progress(state)
      onDiscover?.(key, state)
    },
  })
  const seen = interactions.discoveries
  const parameter = el => el.matches?.('input[type=range]') && matches(el, 'data-pr-parameter')
  function sync(value) {
    for (const slider of sliders)
      if (slider.valueAsNumber !== value && root.contains(slider) && parameter(slider))
        slider.valueAsNumber = value
  }
  function refresh() {
    if (dead) return
    sliders = [...root.querySelectorAll('input[type=range][data-pr-parameter]')]
      .filter(el => matches(el, 'data-pr-parameter'))
    outputs = [...root.querySelectorAll('output[data-pr-progress]')]
      .filter(el => matches(el, 'data-pr-progress'))
    for (const [el, text] of previous) if (!outputs.includes(el)) {
      if (!el.isConnected || matches(el, 'data-pr-progress')) el.textContent = text
      previous.delete(el)
    }
    sync(map.controller?.report.value ?? project.value)
    seen.refresh()
    progress(seen)
  }
  // Only authored parameters and outputs matter. Ignore the map's own redraws
  // and text mutations from the progress display itself.
  const selector = 'input[data-pr-parameter],output[data-pr-progress]'
  const observer = new MutationObserver(records => {
    if (records.some(record => record.type === 'attributes'
      ? record.attributeName !== 'type' || record.target.matches('input[data-pr-parameter]')
      : [...record.addedNodes, ...record.removedNodes].some(node =>
        node.nodeType === 1 && (node.matches(selector) || node.querySelector(selector)))))
      refresh()
  })
  function input(event) {
    const el = event.target
    if (parameter(el))
      map.controller?.set(el.valueAsNumber)
  }
  function change(event) {
    const report = event.detail?.value
    if (event.target === map && Number.isFinite(report?.value)) sync(report.value)
  }
  function activate(event) {
    if (event.target !== map || dead) return
    const opener = event.detail.context?.opener ?? map.querySelector('button[aria-pressed="true"]')
    if (world) opener?.focus({ preventScroll: true })
    interactions.activate(event.detail.layer, opener)
  }
  function destroy() {
    if (dead) return
    dead = true
    observer.disconnect()
    bindings.delete(map)
    if (!wasBound) map.removeAttribute('data-pr-scene-bound')
    signal?.removeEventListener('abort', destroy)
    root.removeEventListener('input', input)
    map.removeEventListener('pr-update', change)
    map.removeEventListener('pr-activate', activate)
    map.removeEventListener('pr-ready', refresh)
    interactions.destroy()
    for (const [node, value] of previous)
      if (!node.isConnected || matches(node, 'data-pr-progress')) node.textContent = value
    previous.clear()
  }
  const api = { discoveries: seen, refresh, destroy }
  bindings.set(map, api)
  map.setAttribute('data-pr-scene-bound', '')
  refresh()
  observer.observe(root, { subtree: true, childList: true,
    attributeFilter: ['data-pr-parameter', 'data-pr-progress', 'data-pr-unit', 'data-pr-scope', 'type'] })
  root.addEventListener('input', input)
  map.addEventListener('pr-update', change)
  map.addEventListener('pr-activate', activate)
  map.addEventListener('pr-ready', refresh)
  signal?.addEventListener('abort', destroy, { once: true })
  map.options = { project, ...options }
  return api
}
