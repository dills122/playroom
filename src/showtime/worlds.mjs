import { activation } from './activation.mjs'
import { claimHash } from './hash-owner.mjs'

const owner = Symbol.for('playroom.world.owner')

// An opt-in navigator for real sections, dialogs and connected drawings.
// Without this module, hand-authored sections and fragment links still work.
const valid = (id) => typeof id === 'string' && /^[a-z][\w-]{0,79}$/i.test(id)
function check(condition, reason) {
  if (!condition) throw new TypeError('Invalid world: ' + reason)
}
export function validateDestinations(entries, existing = []) {
  check(Array.isArray(entries) && entries.length <= 250, 'destinations')
  const ids = new Set(existing)
  for (const entry of entries) {
    const { id, kind, title, text, href, next } = entry || {}
    check(valid(id) && !ids.has(id), 'duplicate or invalid id ' + id)
    check(['room', 'dialog', 'link', 'activity'].includes(kind), id + ' kind')
    check(typeof title === 'string' && title.trim() && title.length <= 200, id + ' title')
    check(text == null || (typeof text === 'string' && text.length <= 10000), id + ' text')
    if (kind === 'link') {
      check(
        typeof href === 'string' &&
          href.trim() &&
          href.length <= 2048 &&
          !/[\u0000-\u001f\\]/.test(href) &&
          /^https?:$/.test(new URL(href, 'https://example.org/').protocol),
        id + ' link'
      )
    }
    if (next != null) check(kind === 'room' && valid(next), id + ' next')
    ids.add(id)
  }
  for (const entry of entries) if (entry.next) check(ids.has(entry.next), 'missing ' + entry.next)
  return entries
}

export function worlds(root, options = {}) {
  check(root?.querySelectorAll, 'root')
  check(!root[owner], 'this root already has a world. Destroy it before mounting again.')
  if (options.signal?.aborted) throw options.signal.reason
  const doc = root.ownerDocument,
    win = doc.defaultView
  // A scope inside a room can host its own rooms. An ordinary picker scope
  // without rooms must still be able to open destinations in this world.
  const embedded = new Set()
  for (const room of root.querySelectorAll('[data-pr-room]')) {
    const scope = room.parentElement?.closest('[data-pr-scope]')
    const outer = scope?.parentElement?.closest('[data-pr-room]')
    if (scope && scope !== root && outer && root.contains(outer)) embedded.add(scope)
  }
  function owns(node) {
    for (let parent = node; parent && parent !== root; parent = parent.parentElement)
      if (parent.hasAttribute('data-pr-world') || embedded.has(parent)) return false
    return root.contains(node)
  }
  const all = (q) => [...root.querySelectorAll(q)].filter(owns)
  const rooms = new Map(),
    dialogs = new Map(),
    routes = new Map()
  const initial = [],
    added = [],
    attributes = new Map()
  const track = options.history !== false
  const storageKey = options.id && 'playroom:world:' + options.id
  const foundKey = options.id && 'playroom:discoveries:' + options.id
  const entries = options.destinations || []
  const saved = new Map()
  let current,
    modal,
    origin,
    dead = false
  function register(node, kind) {
    const id = node.id
    check(valid(id) && !routes.has(id), 'duplicate or invalid id ' + id)
    const title =
      node.getAttribute('aria-label') || node.querySelector('h1,h2,h3')?.textContent || id
    routes.set(id, { id, title, kind })
    if (kind === 'room') {
      rooms.set(id, node)
      initial.push([node, node.hidden, node.getAttribute('tabindex')])
    } else dialogs.set(id, node)
  }
  for (const node of all('[data-pr-room]')) {
    const outer = node.parentElement?.closest('[data-pr-room]')
    check(!outer || outer === root || !root.contains(outer),
      'put data-pr-world on a container around nested room ' + node.id)
    register(node, 'room')
  }
  for (const node of all('dialog[id]')) register(node, 'dialog')
  const home = rooms.keys().next().value
  check(home, 'provide a room with an id')
  validateDestinations(entries, routes.keys())
  for (const entry of entries) {
    if (entry.kind === 'activity')
      check(
        Object.hasOwn(options.activities || {}, entry.id) &&
          typeof options.activities[entry.id] === 'function',
        entry.id + ' activity'
      )
    routes.set(entry.id, entry)
  }
  const element = (tag, label) => {
    const node = doc.createElement(tag)
    if (label) node.textContent = label
    return node
  }
  function link(id) {
    const entry = routes.get(id)
    const button = ['activity', 'dialog'].includes(entry.kind)
    const el = element(button ? 'button' : 'a', entry.title)
    if (button) el.type = 'button'
    else el.setAttribute('href', entry.kind === 'link' ? entry.href : '#' + id)
    if (entry.kind !== 'link') el.dataset.prGo = id
    if (entry.kind === 'dialog') el.setAttribute('aria-haspopup', 'dialog')
    return el
  }
  const releaseHash = track && claimHash(win, 'worlds(#' + home + ')')
  root[owner] = true
  for (const { id, title, kind, text, next } of entries) {
    if (!['room', 'dialog'].includes(kind)) continue
    const node = element(kind === 'room' ? 'section' : 'dialog')
    node.id = id
    node.setAttribute('aria-label', title)
    node.dataset.prGenerated = ''
    node.append(element('h2', title))
    if (text) node.append(element('p', text))
    if (kind === 'room') {
      node.dataset.prRoom = ''
      rooms.set(id, node)
      if (next && next !== home) node.append(link(next), ' ')
      node.append(link(home))
    } else {
      dialogs.set(id, node)
      const close = element('button', 'Close')
      close.type = 'button'
      close.dataset.prClose = ''
      node.append(close)
    }
    root.append(node)
    added.push(node)
  }
  for (const nav of all('[data-pr-directory]')) {
    for (const route of routes.values()) {
      if (route.kind === 'dialog' && !entries.includes(route)) continue
      const anchor = link(route.id),
        gap = doc.createTextNode(' ')
      nav.append(anchor, gap)
      added.push(anchor, gap)
    }
  }
  let visited = new Set(), discovered = new Set()
  if (storageKey)
    try {
      const ids = JSON.parse(win.localStorage.getItem(storageKey))
      if (Array.isArray(ids)) visited = new Set(ids.filter((id) => routes.has(id)))
      const items = JSON.parse(win.localStorage.getItem(foundKey))
      // Older worlds only recorded routes. Retain their direct visits.
      discovered = new Set(Array.isArray(items) ? items.filter(valid) : visited)
    } catch {
      /* private browsing or storage disabled */
    }
  function mark(id, action) {
    const first = !visited.has(id)
    visited.add(id)
    if (action) discovered.add(action.discovery)
    else if (first && id !== home) discovered.add(id)
    if (storageKey)
      try {
        win.localStorage.setItem(storageKey, JSON.stringify([...visited]))
        win.localStorage.setItem(foundKey, JSON.stringify([...discovered]))
      } catch {}
    for (const node of all('[data-pr-go],[data-pr-open]')) {
      // A shared dialog can show many items. Only its keyed tracker knows which one opened.
      if (node.hasAttribute('data-pr-discovery')) continue
      if (!attributes.has(node))
        attributes.set(node, [
          node.getAttribute('aria-current'),
          node.getAttribute('data-pr-visited'),
        ])
      const target = node.dataset.prGo || node.dataset.prOpen
      if (target === current) node.setAttribute('aria-current', 'page')
      else node.removeAttribute('aria-current')
      node.toggleAttribute('data-pr-visited', visited.has(target))
    }
    root.dispatchEvent(new win.CustomEvent('pr:visit', {
      bubbles: true, detail: { id, first, world: api, action },
    }))
    if (action) options.onActivate?.(action)
  }
  function show(id, restore = false, action) {
    if (current === id || dead) return
    const previous = current
    if (modal?.open) modal.close()
    if (previous && rooms.get(previous).contains(doc.activeElement))
      saved.set(previous, doc.activeElement)
    current = id
    for (const [key, node] of rooms) node.hidden = key !== id
    mark(id, action)
    root.dispatchEvent(new win.CustomEvent('pr:room', { bubbles: true, detail: { id, previous } }))
    if (previous && current === id) {
      const room = rooms.get(id)
      room.tabIndex = -1
      const target = restore && saved.get(id)
      if (target && room.contains(target)) target.focus()
      if (!room.contains(doc.activeElement)) room.focus()
    }
  }
  function open(id, intent) {
    const dialog = dialogs.get(id)
    if (dead || !dialog) return false
    if (modal !== dialog && modal?.open) modal.close()
    modal = dialog
    const action = activation(id, intent)
    if (!dialog.open) {
      const opener = action.opener ?? doc.activeElement
      origin = { opener, key: action.key, map: opener?.closest('pr-connected') }
      // Safari can leave focus on a previous sign after a pointer click.
      // Give showModal the actual opener to restore when the dialog closes.
      if (opener !== doc.activeElement) opener?.focus?.({ preventScroll: true })
      dialog.showModal()
    }
    mark(id, action)
    return true
  }
  function go(id, intent) {
    const route = routes.get(id)
    if (dead || !route) return false
    if (route.kind === 'dialog') return open(id, intent)
    const action = activation(id, intent)
    if (route.kind === 'link') {
      win.location.assign(route.href)
      mark(id, action)
    }
    else if (route.kind === 'activity') {
      mark(id, action)
      options.activities[id](api)
    } else if (id !== current) {
      if (track) {
        const state = win.history.state
        const entry = { owner: home, from: current }
        try {
          win.history.pushState({ ...state, playroomWorld: entry }, '', '#' + id)
        } catch {
          win.location.hash = id
        }
      }
      show(id, id === home, action)
    } else mark(id, action)
    return true
  }
  const locationRoom = () => {
    const key = win.location.hash.slice(1)
    return rooms.has(key) ? key : home
  }
  function sync() {
    show(locationRoom(), true)
  }
  function click(e) {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    const node = e.target.closest?.('[data-pr-go],[data-pr-open],[data-pr-close]')
    if (!node || !owns(node) || node.hasAttribute('download') || node.target) return
    if (node.hasAttribute('data-pr-close')) node.closest('dialog')?.close()
    else if (!go(node.dataset.prGo || node.dataset.prOpen, { opener: node })) return
    e.preventDefault()
  }
  // Let the browser restore its opener first. A responsive layout can
  // remove that opener while the dialog is up, leaving focus on the body.
  function closed({ target }) {
    if (target !== modal || target.open) return
    modal = undefined
    const { opener, key, map } = origin || {}
    origin = undefined
    if (doc.activeElement !== doc.body && !target.contains(doc.activeElement)) return
    const buttons = map?.isConnected ? [...map.querySelectorAll('button[data-key]')] : []
    const candidates = [options.returnTarget?.(target.id), opener,
      buttons.find(el => el.dataset.key === key), buttons.find(el => el.ariaPressed === 'true'), ...buttons]
    for (const node of candidates) {
      if (!node?.isConnected) continue
      node.focus({ preventScroll: true })
      if (doc.activeElement === node) break
    }
  }
  function restore(node, name, value) {
    if (value === null) node.removeAttribute(name)
    else node.setAttribute(name, value)
  }
  const api = {
    go,
    open,
    back() {
      if (dead) return
      if (modal?.open) modal.close()
      else if (track && win.history.state?.playroomWorld?.owner === home) win.history.back()
      else go(home)
    },
    get current() {
      return current
    },
    get home() {
      return home
    },
    get visited() {
      return [...visited]
    },
    get discovered() {
      return [...discovered]
    },
    destroy() {
      if (dead) return
      dead = true
      delete root[owner]
      if (releaseHash) releaseHash()
      options.signal?.removeEventListener('abort', api.destroy)
      root.removeEventListener('click', click)
      root.removeEventListener('close', closed, true)
      win.removeEventListener('popstate', sync)
      win.removeEventListener('hashchange', sync)
      if (modal?.open) modal.close()
      for (const [node, hidden, tab] of initial) {
        node.hidden = hidden
        restore(node, 'tabindex', tab)
      }
      for (const [node, [active, visit]] of attributes) {
        restore(node, 'aria-current', active)
        restore(node, 'data-pr-visited', visit)
      }
      for (const node of added) node.remove()
    },
  }
  root.addEventListener('click', click)
  options.signal?.addEventListener('abort', api.destroy, { once: true })
  root.addEventListener('close', closed, true)
  if (track) {
    win.addEventListener('popstate', sync)
    win.addEventListener('hashchange', sync)
  }
  show(track ? locationRoom() : home)
  return api
}
