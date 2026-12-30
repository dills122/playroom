'use strict'
const sceneCdn = 'https://cdn.jsdelivr.net/npm/playroom-theme@0.20.1/dist/'

// Replace only our own resource tags. Destination links and user-supplied
// text stay intact. Use replacement callbacks so "$&" and "$'" in library
// code remain ordinary text even when used in a replacement.
function offlineScene(html) {
  const decoder = new TextDecoder()
  const decode = (file) =>
    decoder.decode(Uint8Array.from(atob(LabBundle[file]), (ch) => ch.charCodeAt(0)))
  const notices = []
  for (const file of Object.keys(LabBundle)) {
    if (file === 'LICENSE' || file.endsWith('.txt')) notices.push(file + '\n' + decode(file))
    if (!file.startsWith('dist/')) continue
    const url = sceneCdn + file.slice(5)
    if (file.endsWith('.css')) {
      const css = decode(file).replace(
        /url\(["']?\.\.\/(fonts\/[\w.-]+\.woff2)["']?\)/g,
        (_, font) => {
          if (!LabBundle[font]) throw Error('Missing embedded font')
          return 'url(data:font/woff2;base64,' + LabBundle[font] + ')'
        }
      )
      html = html.replace(
        '<link rel="stylesheet" href="' + url + '">',
        () => '<style>' + css + '</style>'
      )
    } else if (file.endsWith('.js')) {
      const code = decode(file).replace(/<\/script/gi, '<\\/script')
      html = html.replace(
        '<script src="' + url + '"></script>',
        () => '<script>' + code + '</script>'
      )
    }
  }
  if (
    html.includes('<script src="' + sceneCdn) ||
    html.includes('<link rel="stylesheet" href="' + sceneCdn)
  )
    throw Error('Missing bundled asset')
  const licenses = notices.join('\n\n').replace(/<\/script/gi, '<\\/script')
  return html.replace(
    '</head>',
    () => '<script type="text/plain" id="licenses">' + licenses + '</script></head>'
  )
}

// Store-only ZIP, UTF-8 text and original binary fonts. No server or third-party script.
function downloadScene(html, project, tailwind) {
  const encoder = new TextEncoder()
  const files = {
    'index.html': encoder.encode(html.replaceAll(sceneCdn, 'dist/')),
    'playroom.scene.json': encoder.encode(project),
    'tailwind.css': encoder.encode(tailwind),
  }
  for (const [name, data] of Object.entries(LabBundle))
    if (!name.startsWith('dist/connected.')) files[name] = Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0))
  downloadZip(files, 'playroom-scene.zip')
}

// Import geometry only. The original XML, styles and attributes never enter the page.
function readRoutes(source) {
  if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw Error()
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml')
  if (doc.querySelector('parsererror') || doc.documentElement.localName !== 'svg') throw Error()
  const routes = Array.from(doc.querySelectorAll('path[d]'))
  if (!routes.length || routes.length > 128) throw Error()
  return routes.map((node, index) => ({
    name: index + 1 + ' · ' + (node.getAttribute('id')?.slice(0, 64) || 'Path'),
    sample() {
      const data = node.getAttribute('d').trim()
      if (data.length > 60000 || !/^[Mm][MmCcAaLlTtSsQqHhVvZz0-9Ee.,\s+\-]+$/.test(data))
        throw Error()
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      path.setAttribute('d', data)
      const length = path.getTotalLength()
      if (!Number.isFinite(length) || !length) throw Error()
      let matrix = new DOMMatrix()
      for (let cursor = node; cursor; cursor = cursor.parentElement) {
        const spec = cursor.getAttribute('transform')?.trim()
        if (!spec) continue
        if (
          spec.length > 1024 ||
          !/^(?:(?:matrix|translate|rotate|scale|skewX|skewY)\s*\([0-9Ee.,\s+\-]+\)[\s,]*)+$/.test(
            spec
          )
        )
          throw Error()
        // Parse numeric transforms in an unattached SVG element.
        path.setAttribute('transform', spec)
        const value = path.transform.baseVal.consolidate()
        if (!value) throw Error()
        matrix.preMultiplySelf(value.matrix)
      }
      path.removeAttribute('transform')
      const points = Array.from({ length: 64 }, (_, i) =>
        matrix.transformPoint(path.getPointAtLength((i * length) / 63))
      )
      const [x, y] = ['x', 'y'].map((k) => Math.min(...points.map((p) => p[k])))
      const w = Math.max(...points.map((p) => p.x)) - x,
        h = Math.max(...points.map((p) => p.y)) - y
      const scale = 76 / Math.max(w, h)
      if (!Number.isFinite(scale) || !scale) throw Error()
      const closed = /[zZ]\s*$/.test(data)
      if (closed) points.pop()
      return {
        nodes: points.map((p) => [50 + (p.x - x - w / 2) * scale, 50 + (p.y - y - h / 2) * scale]),
        closed,
      }
    },
  }))
}

function tracePad({ layout, last, remember, sync, render, message, select, protect }) {
  const $ = (id) => document.getElementById(id)
  const ink = $('ink')
  let mode = '',
    draft = [],
    held = -1,
    drag = false
  const point = (e) => {
    const r = ink.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map((x) =>
      Math.max(0, Math.min(100, Math.round(x * 1000) / 10))
    )
  }
  function paint() {
    ink.toggleAttribute('hidden', !mode)
    if (!mode) return
    const pts = mode === 'trace' ? layout().nodes || [] : draft
    ink.replaceChildren()
    function add(tag, attrs) {
      const el = document.createElementNS(ink.namespaceURI, tag)
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
      ink.append(el)
    }
    if (pts.length) {
      const [a, b] = pts
      if (mode === 'boxPick' && b)
        add('rect', {
          x: Math.min(a[0], b[0]),
          y: Math.min(a[1], b[1]),
          width: Math.abs(a[0] - b[0]),
          height: Math.abs(a[1] - b[1]),
          fill: '#79fcd550',
          stroke: '#fff',
          'stroke-width': 0.4,
        })
      else {
        add('polyline', {
          points: pts.join(' '),
          stroke: '#ffe854',
          'stroke-width': 0.5,
          fill: 'none',
        })
        if (mode === 'polygon' || mode === 'pen' || mode === 'trace')
          pts.forEach(([cx, cy], i) =>
            add('circle', {
              cx,
              cy,
              r: 1.05,
              fill: i % 3 ? '#ffbf61' : 'white',
              stroke: '#341444',
              'stroke-width': 0.3,
              'data-i': i,
            })
          )
      }
    }
  }
  function tool(next = '') {
    if (next === 'trace' && !layout().nodes?.length)
      return message('Draw or import a path first.', true)
    $('finishZone').hidden = next !== 'polygon'
    if (next === 'polygon')
      message(
        'Click at least three corners on the canvas, then choose Close polygon. Press Escape to cancel.'
      )
    else if (mode === 'polygon') message()
    mode = next
    if (mode) $('easel').scrollIntoView({ block: 'nearest' })
    draft = []
    drag = false
    held = -1
    for (const k of ['trace', 'sketch', 'pen', 'boxPick', 'polygon'])
      $(k).setAttribute('aria-pressed', String(mode === k))
    paint()
  }
  function commit(nodes, pen = false, closed = false) {
    if (nodes.length < 2) return message('Place at least two points.', true)
    remember()
    const s = layout()
    delete s.reserve
    Object.assign(s, { kind: 'drawn', nodes: structuredClone(nodes), pen, closed, offset: 0 })
    for (const b of s.links)
      if (!b.pin && !b.locked && !b.socket && !b.panel) {
        b.group = 0
        b.dx = b.dy = 0
      }
    tool()
    sync()
  }
  for (const id of ['trace', 'sketch', 'pen', 'boxPick', 'polygon'])
    $(id).onclick = () => tool(mode === id ? '' : id)
  $('finishZone').onclick = () => {
    if (mode !== 'polygon') return
    if (draft.length < 3) return message('Choose at least three corners first.', true)
    const points = draft
    tool()
    protect(points)
  }
  $('endPath').onclick = () => (mode === 'pen' ? commit(draft, true) : tool())
  $('undoPoint').onclick = () => {
    if (mode === 'pen' || mode === 'polygon') {
      draft.pop()
      paint()
    } else if (layout().nodes?.length > 2) {
      remember()
      layout().nodes.pop()
      paint()
      render()
    }
  }
  for (const [key, k] of [
    ['grow', 1.08],
    ['shrink', 0.92],
  ])
    $(key).onclick = () => {
      if (!layout().nodes) return
      remember()
      layout().nodes = layout().nodes.map((v) =>
        v.map((x) => Math.max(0, Math.min(100, (x - 50) * k + 50)))
      )
      render()
      paint()
    }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mode) tool()
  })
  ink.onpointerdown = (e) => {
    e.preventDefault()
    ink.setPointerCapture(e.pointerId)
    drag = true
    const p = point(e)
    if (mode === 'trace') {
      held = Number(e.target.dataset.i ?? -1)
      if (held >= 0) remember()
    } else if (mode === 'pen' || mode === 'polygon') {
      if (draft.length < 128) draft.push(p)
    } else draft = [p]
    paint()
  }
  ink.onpointermove = (e) => {
    if (!drag) return
    const p = point(e)
    if (mode === 'trace' && held >= 0) {
      layout().nodes[held] = p
      render()
    }
    if (mode === 'boxPick') draft[1] = p
    if (mode === 'sketch') {
      const prev = draft.at(-1)
      if (Math.hypot(prev[0] - p[0], prev[1] - p[1]) > 1) {
        if (draft.length >= 127) draft = draft.filter((_, i) => i % 2 === 0)
        draft.push(p)
      }
    }
    paint()
  }
  ink.onpointercancel = () => tool()
  ink.onpointerup = (e) => {
    if (!drag) return
    drag = false
    if (mode === 'sketch') commit(draft)
    if (mode === 'boxPick') {
      const a = draft[0],
        b = point(e),
        { plot, w, h } = last()
      select(
        plot.positions
          .map((p, i) =>
            [(100 * p.x) / w, (100 * p.y) / h].every((v, k) => (v - a[k]) * (v - b[k]) <= 0)
              ? i
              : -1
          )
          .filter((i) => i >= 0)
      )
      tool()
      sync()
    }
  }
  let paths = [],
    sampled
  function preview() {
    sampled = null
    try {
      sampled = paths[$('svgRoute').selectedIndex].sample()
      $('routeThumb').firstElementChild.setAttribute('points', sampled.nodes.join(' '))
      $('importRoute').disabled = false
      message()
    } catch {
      $('routeThumb').firstElementChild.removeAttribute('points')
      $('importRoute').disabled = true
      message('That path is empty or unsupported. Choose another path.', true)
    }
  }
  $('svgRoute').onchange = preview
  $('importRoute').onclick = () => {
    if (sampled) commit(sampled.nodes, false, sampled.closed)
  }
  $('pathFile').onchange = async (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    $('svgPicker').hidden = true
    try {
      if (f.size > 1000000) throw Error()
      paths = readRoutes(await f.text())
      $('svgRoute').replaceChildren(...paths.map((p, i) => new Option(p.name, i)))
      preview()
      if (paths.length === 1) $('importRoute').click()
      else $('svgPicker').hidden = false
    } catch {
      message('Choose an SVG up to 1 MB with 1 to 128 drawable paths.', true)
    }
  }
  return { tool }
}

// Snapshots are separate from autosave so restoring an earlier draft is reversible.
function projectShelf({ project, openScene, validate, saveSoon, button }) {
  const $ = (id) => document.getElementById(id)
  const shelfPrefix = 'playroom.layout-lab.version.'
  function readShelf() {
    const list = $('versions')
    list.replaceChildren()
    try {
      const keys = Object.keys(localStorage)
        .filter((key) => key.startsWith(shelfPrefix))
        .sort()
        .reverse()
      for (const key of keys) {
        const row = document.createElement('div')
        row.className = 'row'
        let name = 'Unreadable snapshot'
        try {
          name = JSON.parse(localStorage.getItem(key)).projectName || 'Untitled'
        } catch {
          // Keep damaged entries removable without blocking the other projects.
        }
        const date = new Date(Number(key.slice(shelfPrefix.length))).toLocaleString()
        const open = button(row, name + ' · ' + date, '')
        open.onclick = async () => {
          try {
            await openScene(localStorage.getItem(key))
            $('projectShelf').close()
          } catch {
            $('projectNote').textContent = 'Unable to reopen this snapshot.'
          }
        }
        const remove = button(row, 'Remove', '')
        remove.onclick = () => {
          if (remove.textContent === 'Remove') {
            remove.textContent = 'Confirm removal'
            return
          }
          try {
            localStorage.removeItem(key)
            readShelf()
          } catch {
            $('projectNote').textContent = 'The browser blocked this change.'
          }
        }
        list.append(row)
      }
      if (!keys.length) list.textContent = 'Your first snapshot will appear here.'
    } catch {
      list.textContent = 'Browser storage is unavailable. Use Save draft instead.'
    }
  }
  $('projects').onclick = () => {
    $('projectName').value = project().projectName || $('scene').selectedOptions[0].text
    $('projectNote').textContent = ''
    readShelf()
    $('projectShelf').showModal()
  }
  $('openAuto').onclick = () => {
    $('projectShelf').close()
    $('recover').click()
  }
  $('snapshot').onclick = () => {
    const state = project()
    const projectName = $('projectName').value.trim()
    if (!projectName) {
      $('projectNote').textContent = 'Enter a name before saving.'
      return
    }
    try {
      validate(state)
    } catch {
      $('projectNote').textContent = 'Check the names and destinations of your signs first.'
      return
    }
    try {
      const copy = { ...state, projectName, format: 'playroom.scene', revision: 3 }
      localStorage.setItem(shelfPrefix + Date.now(), JSON.stringify(copy))
      state.projectName = projectName
      saveSoon()
      readShelf()
      $('projectNote').textContent =
        'Saved ' + projectName + '. Earlier versions are still available.'
    } catch {
      $('projectNote').textContent =
        'This snapshot did not fit in browser storage. Use Save draft for a file.'
    }
  }
}
