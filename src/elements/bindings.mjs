// Keep instance state in the existing public helpers. Each binding returns its cleanup handle.
import controls from '../playroom.js'
import lists from '../collection.js'
import progress from '../progress.js'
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
export function guide(node, options) {
  const output =
    node.querySelector('[data-feedback],.pr-feedback,output') || (!node.children.length && node)
  if (output) return bindGuide(output, options)
}

export const scene = (node) => controls.scene(node)
export const picker = (node, o) => controls.picker(node, o.active ?? 0, o.change)
export const grid = (node, o) => controls.grid(node, o.columns || 1)
export const path = (node, o) => progress.path(node, o)
export const routes = (node, o) => progress.pages(node, o)
export const inspector = (node, o) => lists.inspector(node.querySelector('select') || node, o)
export const atlas = (node, o) => bindAtlas(node, o.key || 'key', o.change)
export const directory = (node, o) => bindDirectory(o.board, node, o.toggle)
export const actions = (node, o) => bindActions(node, o.commands, o)
export const movable = (node, o) => bindMovable(node, o.handle)
export const connected = (node, o) => bindConnected(node, o.project, o)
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
  if (!items) return
  const list = lists.catalog(items, { list: node, ...options })
  list.update()
  return list
}
export function tabs(node, { active, change }) {
  const handle = bindTabs(node, { change })
  if (active != null) handle.select(active)
  return handle
}
export function toast(node, options) {
  return toastQueue(node, options)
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
      if (original == null) node.removeAttribute('aria-pressed')
      else node.setAttribute('aria-pressed', original)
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
