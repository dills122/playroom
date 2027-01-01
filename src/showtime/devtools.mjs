// Development only. This module installs nothing until inspect() is called.
// A shadow tree keeps the inspector out of the application's styles and selectors.
import catalog from './inspector-meta.mjs'

const pages = ['Components', 'Connections', 'Layout', 'Motion', 'Imports', 'Theme']
const name = el => el.localName + (el.id ? '#' + el.id : '')
const box = el => {
  const { width, height } = el.getBoundingClientRect()
  return Math.round(width) + ' × ' + Math.round(height) + ' px'
}

export function inspect(root = document, { links, mount, signal, open = true, tab = 'Components' } = {}) {
  const doc = root.ownerDocument || root
  const win = doc.defaultView
  if (!win || !root.querySelectorAll || !doc.body) throw Error('Call inspect after the page has a body.')
  const host = doc.createElement('div')
  host.setAttribute('data-pr-inspector', '')
  const shadow = host.attachShadow({ mode: 'open' })
  const life = new win.AbortController()
  const errors = new WeakMap()
  const cues = []
  let view = pages.includes(tab) ? tab : pages[0]
  let frame, timer, last = '', pinned, target
  function listen(el, event, fn, capture = false) {
    el.addEventListener(event, fn, { capture, signal: life.signal })
  }
  function make(tag, label) {
    const node = doc.createElement(tag)
    if (label != null) node.textContent = label
    return node
  }
  function button(text, handler) {
    const node = make('button', text)
    node.type = 'button'
    node.onclick = handler
    return node
  }
  const style = make('style', `
    :host{all:initial;display:block;position:${mount ? 'relative' : 'fixed;right:10px;bottom:12px;z-index:2147483646'};
      color:#142a46;font:600 15px/1.42 var(--pr-body,system-ui);max-width:calc(100vw - 20px)}
    *{box-sizing:border-box} [hidden]{display:none!important}
    aside{width:${mount ? '100%' : 'min(380px,calc(100vw - 20px))'};max-height:80dvh;display:flex;flex-direction:column;
      border:3px solid #142a46;background:#fff7db;border-radius:16px;overflow:hidden;box-shadow:0 5px #142a46}
    header{background:radial-gradient(ellipse at 45% 0,#3584cb,#124486);color:white;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 11px}
    strong{font:700 20px/1.2 var(--pr-display,system-ui);color:#ffdb54;text-shadow:1px 2px #142a46}
    nav{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;background:#e6d1a1;padding:8px;border-bottom:2px solid #142a46}
    button{color:#142a46;font:inherit;font-size:13px;cursor:pointer;padding:5px 3px;border:2px solid #142a46;
      border-radius:9px;background:#fffbf0;box-shadow:0 2px #142a46;min-height:35px}
    header button, :host>button{padding-inline:10px}
    button[aria-pressed=true],:host>button{background:#ffcf45}
    button:hover{background:#ffed97}button:focus-visible{outline:3px solid #bd224a;outline-offset:1px}
    section{overflow:auto;overscroll-behavior:contain;padding:4px 13px 12px;max-height:48vh}
    p{margin:0;padding:9px 0;border-bottom:1px dashed #b8a985;overflow-wrap:anywhere;font-weight:500}
    b{display:block}p button{float:right;min-height:29px;padding:3px 8px;margin:1px 2px 2px 6px}
    .warn{color:#92283c}.marker{position:fixed;pointer-events:none;outline:3px dashed #e32857;
      background:#ffdc4540;border:2px solid white;z-index:2147483647}
    @media(max-width:390px){nav button{font-size:12px}nav{gap:3px;padding:5px}}
    @media(max-height:450px){aside{max-height:94dvh}}
  `)
  const panel = make('aside')
  panel.setAttribute('aria-label', 'Playroom inspector')
  const marker = make('div')
  marker.className = 'marker'
  marker.hidden = true
  const header = make('header')
  const nav = make('nav')
  nav.setAttribute('aria-label', 'Inspect')
  const body = make('section')
  body.tabIndex = 0
  const launcher = button('Inspect Playroom', () => { show(view); close.focus() })
  const close = button('Hide', () => { hide(); launcher.focus() })
  header.append(make('strong','Playroom inspector'), close)
  const tabs = pages.map(page => button(page, () => show(page)))
  nav.append(...tabs)
  panel.append(header, nav, body)
  shadow.append(style, launcher, panel, marker)

  function snapshot() {
    const result = Object.fromEntries(pages.map(page => [page, []]))
    if (life.signal.aborted) return result
    const add = (page, title, detail, el, warning = false) =>
      result[page].push({ title, detail, element: el, warning })
    const seen = new Set()
    const required = new Map()
    const all = selector => [...root.querySelectorAll(selector)]
    const nodes = root.nodeType === 1 ? [root, ...all('*')] : all('*')
    const ids = new Map()
    for (const node of nodes) if (node.id) {
      if (!ids.has(node.id)) ids.set(node.id, [])
      ids.get(node.id).push(node)
    }
    for (const el of nodes) {
      const tag = el.localName
      const info = Object.hasOwn(catalog.elements, tag) && catalog.elements[tag]
      if (info) {
        const [sheet, binding, native] = info
        seen.add(tag)
        if (sheet) required.set(sheet, tag)
        const bad = errors.get(el)
        const waiting = !win.customElements.get(tag) ? 'Unregistered · call define' +
          tag.slice(3).replace(/(^|-)([a-z])/g, (_, dash, ch) => ch.toUpperCase()) + '()' :
          el.hasAttribute('manual') ? 'Manual' : bad || (!el.control ? 'Waiting for upgrade' :
          binding && !el.controller ? 'Check options and required children' : '')
        add('Components', name(el), waiting || (binding ? 'Ready' : native ? 'Native control' : 'Visual style'),
          el, !!waiting && waiting !== 'Manual')
        if (tag === 'pr-connected') {
          const r = el.controller?.report
          if (r) {
            add('Layout', name(el), (r.fallback ? 'Directory fallback' : 'Picture') + ' · ' + box(el.control || el), el)
            for (const layer of [...r.controls, ...r.obstacles])
              add('Layout', layer.key, (r.controls.includes(layer) ? 'Target' : 'Protected') + ' · ' +
                [layer.box.left, layer.box.top, layer.box.right, layer.box.bottom].map(Math.round).join(', '),
                [...el.querySelectorAll('[data-key]')].find(n => n.dataset.key === layer.key))
            for (const issue of r.issues) add('Layout', issue.code, issue.keys.join(', '), el, true)
          }
        }
      }
      for (const attr of ['data-pr-open', 'data-pr-parameter', 'data-pr-progress']) {
        if (!el.hasAttribute(attr)) continue
        const id = el.getAttribute(attr)
        const scope = el.closest('[data-pr-scope]')
        const dialog = attr === 'data-pr-open'
        const targets = ids.get(id) || []
        // Worlds owns native destinations independently of the component scope.
        const local = targets.filter(node => (dialog && node.matches('dialog,[data-pr-room]')) ||
          node.closest('[data-pr-scope]') === scope)
        const [match] = local
        let problem = ''
        if (attr === 'data-pr-parameter' && !el.matches('input[type=range]')) problem = 'Use a range input'
        else if (attr === 'data-pr-progress' && !el.matches('output')) problem = 'Use an output'
        else if (!targets.length) problem = 'Missing target'
        else if (!match) problem = 'Target in another scope'
        else if (local.length > 1) problem = 'Duplicate target'
        else if (dialog && !match.matches('pr-dialog,dialog,[data-pr-room]')) problem = 'Expected a dialog or room'
        else if (!dialog && !match.matches('pr-connected')) problem = 'Expected pr-connected'
        else if (!dialog && !match.hasAttribute('data-pr-scene-bound')) problem = 'Call bindScene'
        add('Connections', attr + ' → ' + id, problem || name(match), el, !!problem)
      }
      if (el.hasAttribute('data-pr-placement')) add('Layout', name(el), 'Placement · ' + el.dataset.prPlacement, el)
      for (const cls of el.classList) if (Object.hasOwn(catalog.styles, cls)) {
        const style = catalog.styles[cls]
        if (style) required.set(style, cls)
      }
    }
    if (links) for (const g of links.groups) {
      const scope = g.scope
      const where = scope?.nodeType === 1 ? name(scope) : 'root'
      const description = g.message || g.value + ' · ' + g.controls.map(name).join(' ↔ ')
      add('Connections', g.name + ' · ' + g.status, description + ' · scope ' + where,
        g.controls[0] || (scope?.nodeType === 1 ? scope : undefined), g.status !== 'ready')
    }
    else for (const el of all('[data-pr-link]'))
      add('Connections', el.dataset.prLink, name(el) + ' · pass { links } to inspect live state', el)
    for (const a of root.getAnimations?.({subtree:true}) || []) {
      const el = a.effect?.target
      if (el?.nodeType === 1 && el.getRootNode() !== shadow)
        add('Motion', a.animationName || a.transitionProperty || name(el), a.playState + ' · ' + Math.round(a.currentTime || 0) + ' ms', el)
    }
    for (const [title, detail] of cues) add('Motion', title, detail)
    const files = new Set([...doc.styleSheets].filter(s => s.href && !s.disabled)
      .map(s => new URL(s.href).pathname.split('/').pop()))
    for (const [file, example] of required) {
      const present = files.has(file) || (file === 'playroom.css' && files.has('native.css'))
      add('Imports', file, example + (present ? ' · linked' : ' · check bundle or add stylesheet'), undefined, !present)
    }
    if ([...doc.scripts].some(s => s.src && new URL(s.src).pathname.endsWith('/elements.js')))
      add('Imports', 'Full registry loaded', seen.size + ' distinct tags in this view. Try playroom registrations across all routes.')
    const scope = target && root.contains(target) ? target : root.nodeType === 1 ? root : doc.querySelector('[data-playroom]') || doc.body
    const css = win.getComputedStyle(scope)
    add('Theme', name(scope), 'Focus a control to inspect its resolved theme.', scope)
    for (const key of catalog.tokens) {
      const value = css.getPropertyValue(key).trim()
      if (value) add('Theme', key, value + (scope.style?.getPropertyValue(key) ? ' · inline override' : ''))
    }
    return result
  }

  function mark(el) {
    if (!el?.isConnected) { marker.hidden = true; return }
    const rect = el.getBoundingClientRect()
    marker.hidden = false
    for (const prop of ['left','top','width','height']) marker.style[prop] = rect[prop] + 'px'
  }
  function refresh() {
    if (life.signal.aborted || panel.hidden) return
    const rows = snapshot()[view]
    const key = JSON.stringify(rows.map(r => [r.title, r.detail, r.warning]))
    if (key === last && pinned?.every((el,i) => el === rows[i].element)) return
    last = key
    pinned = rows.map(r => r.element)
    const next = make('div')
    if (!rows.length) next.append(make('p', 'No ' + view.toLowerCase() + ' to show in this scope.'))
    for (const { title, detail, element, warning } of rows) {
      const line = make('p')
      if (warning) line.className = 'warn'
      if (element) {
        const find = button('Find', () => {
          element.scrollIntoView({ block:'nearest', inline:'nearest' })
          mark(element)
          win.clearTimeout(timer)
          timer = win.setTimeout(() => mark(), 1600)
        })
        find.setAttribute('aria-label', 'Find ' + title)
        line.append(find)
      }
      line.append(make('b', title), doc.createTextNode(detail))
      next.append(line)
    }
    const focus = [...body.querySelectorAll('button')].indexOf(shadow.activeElement)
    body.replaceChildren(next)
    if (focus >= 0) body.querySelectorAll('button')[focus]?.focus({preventScroll:true})
  }
  function schedule() {
    if (frame == null && !panel.hidden && !life.signal.aborted)
      frame = win.requestAnimationFrame(() => { frame = null; refresh() })
  }
  const observer = new win.MutationObserver(schedule)
  function show(page = view) {
    if (life.signal.aborted) return
    if (!pages.includes(page)) throw new Error('Unknown inspector page ' + page)
    view = page
    panel.hidden = false
    launcher.hidden = true
    tabs.forEach(btn => btn.setAttribute('aria-pressed', String(btn.textContent === view)))
    body.setAttribute('aria-label', view)
    observer.observe(root, {childList:true,subtree:true,attributes:true})
    last = ''
    refresh()
    body.scrollTop = 0
  }
  function hide() {
    panel.hidden = true
    launcher.hidden = false
    observer.disconnect()
    pinned = null
    body.replaceChildren()
    mark()
  }
  function trace(title, detail) {
    if (life.signal.aborted) return
    cues.unshift([String(title), String(detail)])
    cues.length = Math.min(cues.length, 24)
    schedule()
  }
  function destroy() {
    if (life.signal.aborted) return
    life.abort()
    observer.disconnect()
    win.cancelAnimationFrame(frame)
    win.clearTimeout(timer)
    host.remove()
    signal?.removeEventListener('abort', destroy)
    pinned = target = null
    body.replaceChildren()
  }
  if (!signal?.aborted) {
    ;(mount || doc.body).append(host)
    signal?.addEventListener('abort', destroy, {once:true})
    for (const event of ['pr-error','pr-ready','pr-link-change','pr-link-error','change','focusin','animationstart','animationend','transitionrun','transitionend','transitioncancel'])
      listen(root, event, e => {
        if (e.target === host) return
        if (event === 'pr-error') errors.set(e.target, e.detail?.error?.message || 'Component error')
        if (event === 'pr-ready') errors.delete(e.target)
        if (event === 'focusin') target = e.target
        schedule()
      }, true)
    listen(root, 'pr-travel-state', e => trace('Travel', e.detail), true)
    listen(root, 'pr-motion-state', e => trace('Motion', e.detail), true)
    listen(win, 'resize', schedule)
    if (open) show()
    else hide()
  } else destroy()
  return { snapshot, refresh, show, hide, trace, destroy }
}
