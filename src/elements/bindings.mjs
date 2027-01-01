// Keep instance state in the existing public helpers. Each binding returns its cleanup handle.
import * as controls from 'playroom-theme/playroom'
import { ownedButtons } from '../owned-buttons.mjs'
import * as lists from 'playroom-theme/collection'
import * as progress from 'playroom-theme/progress'
import { tabs as bindTabs, toastQueue } from '../showtime/studio.mjs'
import { picture as loadPicture } from './picture.mjs'
import {
  match as bindMatch,
  directory as bindDirectory,
  actions as bindActions,
} from '../showtime/world.mjs'
import { atlas as bindAtlas } from '../showtime/atlas.mjs'
import { sequence as bindSequence } from '../showtime/sequence.mjs'
import { connected as bindConnected } from '../showtime/connected.mjs'
import { movable as bindMovable } from '../showtime/direction.mjs'
export { composition } from '../showtime/composition.mjs'
export { direction, fitScreen } from '../showtime/direction.mjs'
export { commands, splitPane } from '../showtime/studio.mjs'
export { archedTitle, sceneDial, turnPage, thread } from '../showtime/art.mjs'
export { connect, place, route, pattern, storyboard } from '../showtime/world.mjs'
export { activity } from '../showtime/activity.mjs'
export { viewport } from '../showtime/viewport.mjs'
export { viewer } from '../showtime/viewer.mjs'
import { guide as bindGuide } from '../showtime/guide.mjs'
// Restore only attributes and children these helpers own, keeping author node identity.
function restore(nodes, names) {
  const snapshots = Array.from(nodes, (node) => [node, names.map((key) => node.getAttribute(key))])
  return () => {
    for (const [node, values] of snapshots)
      names.forEach((key, i) =>
        values[i] === null ? node.removeAttribute(key) : node.setAttribute(key, values[i])
      )
  }
}
// A selection made by code. A link follows it and reports no choice.
const told = (host, key) => host.dispatchEvent(new CustomEvent('pr-pick', { detail: { key } }))
const same = (a, b) => a.length === b.length && a.every((node, i) => node === b[i])
// Replaced nodes need a new binding. The element asks after each redraw.
function watch(binding, list, was = list()) {
  binding.was = was
  binding.stale = () => !same(list(), was)
  return binding
}
function cleanup(binding, undo) {
  const destroy = binding.destroy?.bind(binding)
  binding.destroy = () => {
    destroy?.()
    undo()
  }
  return binding
}
export function guide(node, options) {
  const output =
    node.querySelector('[data-feedback],.pr-feedback,output') || (!node.children.length && node)
  if (!output) throw new TypeError('Add an output for the guide')
  const undo = restore([output], ['data-feedback', 'role'])
  const contents = [...output.childNodes]
  return cleanup(bindGuide(output, options), () => {
    undo()
    output.replaceChildren(...contents)
  })
}

export const scene = (node) => controls.scene(node)
// The page may hold a picker's controller. A redraw replaces what it calls,
// never the function itself. The selected button, or its key, stays selected.
export function picker(node, o, host, emit, old) {
  // kept is the last choice seen, or null once it was cleared with select(-1).
  let buttons, bound, dead, shown, kept
  const start = o.active ?? 0
  function bind(initial) {
    buttons = ownedButtons(node)
    bound = controls.picker(node, initial, o.change)
    shown = bound.index
  }
  bind(old ? old.carry(ownedButtons(node)) : start)
  // After a redraw the page's own function takes the new binding, and events name it.
  const control = old || ((index) => control.select(index))
  Object.defineProperty(control, 'index', { get: () => bound.index, configurable: true })
  control.select = (index) => {
    bound(index)
    if (!dead) told(host, buttons[bound.index]?.dataset.key)
  }
  // dispatchEvent answers true here, so this returns what selectKey did.
  control.selectKey = (key) => bound.selectKey(key) && told(host, key)
  // Where the choice is among replacement buttons.
  control.carry = (next) => {
    const chosen = buttons[bound.index]
    if (chosen || shown >= 0) kept = chosen || null
    // The choice survives an empty or loading stage. Without one, use active.
    // A cleared picker matches nothing here and stays at -1.
    const key = kept?.dataset.key
    const index = next.findIndex((el) => el === kept || (key && el.dataset.key === key))
    return index < 0 && kept !== null ? start : index
  }
  control.rebind = () => {
    const next = ownedButtons(node)
    if (dead || same(next, buttons)) return
    const index = control.carry(next)
    bound.destroy()
    bind(index)
    emit('pr-redraw', { control: node, controller: control })
  }
  // Only the identity of the buttons matters. A new label or a nested picker
  // leaves this one alone.
  const observer = new MutationObserver(() => {
    if (host.contains(node)) control.rebind()
  })
  observer.observe(node, {
    childList: true, subtree: true, attributeFilter: ['data-pr-scope', 'data-pr-command', 'data-key'],
  })
  control.destroy = () => {
    dead = true
    observer.disconnect()
    bound.destroy()
  }
  return control
}
export const grid = (node, o) =>
  watch(controls.grid(node, o.columns || 1), () => ownedButtons(node, 'button', true))
export function path(node, options) {
  const contents = options.labels && [...node.childNodes]
  const undo = restore(node.querySelectorAll('button'), [
    'title',
    'aria-label',
    'aria-current',
    'disabled',
    'data-earned',
  ])
  return cleanup(progress.path(node, options), () => {
    if (contents) node.replaceChildren(...contents)
    undo()
  })
}
export const routes = (node, o) => progress.pages(node, o)
export function inspector(node, options) {
  const undo = restore(node.querySelectorAll('button'), ['aria-pressed'])
  return cleanup(lists.inspector(node.querySelector('select') || node, options), undo)
}
export const atlas = (node, o) => bindAtlas(node, o.key || 'key', o.change)
export const directory = (node, o) => bindDirectory(o.board, node, o.toggle)
export const actions = (node, o) => bindActions(node, o.commands, o)
export const movable = (node, o) => bindMovable(node, o.handle)
export function connected(node, o, host) {
  const map = bindConnected(node, o.project, o)
  // A press on the map does not come through here. It reports as activate.
  const { select } = map
  map.select = (key) => {
    select(key)
    told(host, key)
  }
  return map
}
export const sequence = (_, o) => bindSequence(o)
export function match(node, options) {
  const pairs = node.querySelectorAll('[data-pair]')
  return bindMatch(node, {
    items: pairs.length ? pairs : undefined,
    reset: node.querySelector('[data-reset]'),
    test: (a, b) => a.dataset.pair != null && a.dataset.pair === b.dataset.pair,
    ...options,
  })
}
export function catalog(node, { items, ...options }) {
  if (!items) throw new TypeError('Set options.items to an array before mounting the catalog')
  const target = node.querySelector(':scope > ul, :scope > ol') || node
  const root = options.list || target
  const contents = [...root.childNodes]
  const list = cleanup(lists.catalog(items, { list: target, ...options }), () => {
    if (options.render || options.template) root.replaceChildren(...contents)
  })
  try {
    list.update()
    // A redraw can replace the list this catalog draws into.
    list.stale = () => !node.contains(target)
    return list
  } catch (error) {
    // A failed initial draw never hands the runtime a controller to release.
    list.destroy()
    throw error
  }
}
export function tabs(node, { active, change }, _host, _emit, old) {
  const list = () => ownedButtons(node, '[role="tab"]')
  const buttons = list()
  // A redraw keeps the selected tab, found by its panel.
  const chosen = old?.was.find((tab) => tab.getAttribute('aria-selected') === 'true')
  const panel = chosen?.getAttribute('aria-controls')
  const index = buttons.findIndex((tab) => panel && tab.getAttribute('aria-controls') === panel)
  const binding = bindTabs(node, { active: index < 0 ? active : index, change })
  return watch(binding, list, buttons)
}
export function toast(node, options) {
  const contents = [...node.childNodes]
  return cleanup(toastQueue(node, options), () => node.replaceChildren(...contents))
}
export function dialog(node) {
  if (node.localName !== 'dialog') return
  return {
    open: () => node.showModal(),
    close: () => node.close(),
    destroy: () => {
      if (node.open) node.close()
    },
  }
}
export function picture(node, _, host) {
  let preview
  if (host.getAttribute('preview') && !node.querySelector('img[data-preview]')) {
    preview = node.ownerDocument.createElement('img')
    preview.alt = ''
    preview.dataset.preview = ''
    preview.src = host.getAttribute('preview')
    node.prepend(preview)
  }
  const handle = loadPicture(node)
  return {
    refresh: () => handle?.refresh(),
    destroy() {
      handle?.destroy()
      preview?.remove()
    },
  }
}
import { question as ask } from '../showtime/question.mjs'
export function question(node, options) {
  return {
    open: () => ask(node, options),
    destroy: () => {
      if (node.open) node.close()
    },
  }
}
export function favorite(node, options) {
  const life = new AbortController()
  const original = node.getAttribute('aria-pressed')
  if (original == null) node.setAttribute('aria-pressed', 'false')
  function toggle() {
    const pressed = node.getAttribute('aria-pressed') !== 'true'
    node.setAttribute('aria-pressed', String(pressed))
    options.change(pressed, node)
  }
  node.addEventListener('click', toggle, life)
  return {
    toggle,
    destroy() {
      life.abort()
      // Moving the element also lands here. The state belongs to the visitor, so keep it.
      if (original == null && node.getAttribute('aria-pressed') === 'false')
        node.removeAttribute('aria-pressed')
    },
  }
}
import { drawer as bindDrawer } from '../showtime/direction.mjs'
export function drawer(node) {
  if (node.localName !== 'dialog') return
  const handle = dialog(node)
  return { ...handle, show: bindDrawer(node) }
}
export { sortable } from '../showtime/table.mjs'
