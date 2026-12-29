// Measure the example pages themselves so changes to their art or controls show up here.
const byId = (id) => document.getElementById(id)
const sites = {
  'sector-v': {
    captions: ['Exterior', 'Cutaway'],
    selector: '#pins [data-key]',
    presets: [320, 390, 768, 1024],
    guide:
      'The flaps move. The six room targets stay in place. Increase extra space to see which neighbors would touch first.',
    second(doc) {
      // Show the final pose without playing sounds or changing a visitor’s preferences.
      doc.querySelectorAll('.door').forEach((el) => el.classList.add('open'))
      doc
        .querySelectorAll('[data-view]')
        .forEach((el) => el.setAttribute('aria-pressed', el.dataset.view === 'inside'))
    },
  },
  barbie: {
    captions: ['Bedroom', 'Hints'],
    selector: '#map [data-key]',
    presets: [313, 314, 390, 1024],
    guide:
      'Compare 314 and 313 pixels. When targets get too small, the same eight destinations are available by name below the picture.',
    second(doc) {
      doc.querySelector('#hints').click()
    },
  },
  'kids-wb': {
    captions: ['On air', 'TV guide'],
    selector: '#faces [data-show]',
    presets: [320, 390, 700, 701, 1024],
    guide:
      'Compare 700 and 701 pixels. The five channel buttons stay above the TV as the schedule moves. A tilted button can extend past its painted edge.',
    second(doc) {
      doc.querySelector('[data-mode=guide]').click()
    },
  },
}
const width = byId('width')
const pad = byId('pad')
const views = byId('views')
const statusLine = byId('status')
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))
let current,
  frames = [],
  generation = 0,
  tick = 0
const height = 768
function element(tag, parent, text) {
  const node = document.createElement(tag)
  if (text != null) node.textContent = text
  parent.append(node)
  return node
}

async function createView(index, site, url) {
  const figure = element('figure', views)
  const caption = element('figcaption', figure, site.captions[index])
  const screen = element('div', figure)
  screen.className = 'screen'
  const frame = document.createElement('iframe')
  frame.title = caption.textContent
  frame.inert = true
  frame.tabIndex = -1
  frame.width = width.value
  frame.height = height
  const loaded = new Promise((resolve) => (frame.onload = resolve))
  frame.src = url
  screen.append(frame)
  const overlay = element('div', screen)
  overlay.className = 'overlay'
  overlay.setAttribute('aria-hidden', 'true')
  await loaded
  const doc = frame.contentDocument
  if (!doc) throw new Error('Local server required')
  element(
    'style',
    doc.head,
    'html{scrollbar-width:none} ::-webkit-scrollbar{display:none} *,*::before,*::after{transition:none!important;animation:none!important}'
  )
  await doc.fonts.ready
  await nextFrame()
  if (!frame.isConnected) return
  if (index) site.second(doc)
  // The host can enter directory mode after its own ResizeObserver runs.
  const board = doc.querySelector('pr-connected')
  if (board) {
    new MutationObserver(resize).observe(board, {
      attributes: true,
      attributeFilter: ['class', 'data-directory'],
    })
    board.addEventListener('pr-change', resize)
  }
  return { figure, screen, frame, overlay, doc, caption, index }
}

function inspect(view, margin) {
  const { doc, screen, frame, figure, overlay, caption, index } = view
  const w = frame.contentWindow.innerWidth
  const useList = !!doc.querySelector('#map.menu-only')
  const list = useList || !!doc.querySelector('#pins[data-directory]')
  const nodes = [
    ...doc.querySelectorAll(useList ? 'nav [data-page],nav [data-pr-open]' : current.selector),
  ]
  const boxes = nodes.map((node) => {
    const { left: x, top: y, width, height } = node.getBoundingClientRect()
    const key = node.dataset.key ?? node.dataset.page ?? node.dataset.prOpen ?? node.dataset.show
    const name = node.getAttribute('aria-label') || node.textContent.trim() || key
    return { key, name, x, y, width, height, right: x + width, bottom: y + height }
  })
  const issues = new Set()
  const marked = new Set()
  const warn = (box, message) => {
    issues.add(message)
    marked.add(box.key)
  }
  const scale = Math.min(1, figure.clientWidth / w, 510 / height)
  frame.style.transform = 'scale(' + scale + ')'
  screen.style.width = w * scale + 'px'
  screen.style.height = height * scale + 'px'
  caption.textContent = current.captions[index] + (list ? ' · Text list' : ' · Picture')
  // A scrollable page can have a perfectly valid target below the first screen.
  const pageHeight = Math.max(height, doc.documentElement.scrollHeight)
  for (const [i, a] of boxes.entries()) {
    if (Math.min(a.width, a.height) < 24) warn(a, a.name + ' is smaller than 24 px')
    for (const [edge, gap] of Object.entries({
      left: a.x,
      right: w - a.right,
      top: a.y,
      bottom: pageHeight - a.bottom,
    })) {
      if (gap < margin - 0.01)
        warn(a, a.name + ' crosses the ' + edge + ' edge by ' + Math.ceil(margin - gap) + ' px')
    }
    for (const b of boxes.slice(i + 1)) {
      const dx = Math.min(a.right, b.right) - Math.max(a.x, b.x) + margin * 2
      const dy = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y) + margin * 2
      if (dx > 0.01 && dy > 0.01) {
        warn(
          a,
          a.name + ' and ' + b.name + ' overlap by ' + Math.ceil(dx) + ' × ' + Math.ceil(dy) + ' px'
        )
        marked.add(b.key)
      }
    }
  }
  overlay.hidden = !byId('boxes').checked
  overlay.replaceChildren()
  for (const a of boxes) {
    const span = element('span', overlay)
    if (marked.has(a.key)) span.className = 'warn'
    Object.assign(span.style, {
      left: (a.x - margin) * scale + 'px',
      top: (a.y - margin) * scale + 'px',
      width: (a.width + margin * 2) * scale + 'px',
      height: (a.height + margin * 2) * scale + 'px',
    })
  }
  return { boxes, issues, list }
}

function measure() {
  if (!frames.length) return
  const [a, b] = frames.map((view) => inspect(view, Number(pad.value)))
  const issues = byId('issues')
  const table = document.querySelector('tbody')
  table.replaceChildren()
  issues.replaceChildren()
  const all = new Set([...a.issues, ...b.issues])
  for (const issue of all) {
    const label =
      a.issues.has(issue) && b.issues.has(issue)
        ? 'Both'
        : current.captions[Number(b.issues.has(issue))]
    element('li', issues, label + ' — ' + issue)
  }
  const find = (boxes, key) => boxes.find((box) => box.key === key)
  const keys = new Set([...a.boxes, ...b.boxes].map((box) => box.key))
  for (const key of keys) {
    const row = element('tr', table)
    const first = find(a.boxes, key),
      second = find(b.boxes, key)
    const name = (first || second).name
    element('th', row, name).scope = 'row'
    for (const box of [first, second]) {
      element('td', row, box ? Math.round(box.width) + ' × ' + Math.round(box.height) : 'Missing')
    }
    if (!first || !second) element('li', issues, name + ' is missing from one view.')
    else if (['x', 'y', 'width', 'height'].some((prop) => Math.abs(first[prop] - second[prop]) > 1))
      element('li', issues, name + ' changes position or size between views.')
  }
  const count = issues.childElementCount
  statusLine.textContent = keys.size
    ? (a.list ? 'Text list' : 'Picture') +
      ' · ' +
      keys.size +
      ' targets · ' +
      (count ? count + ' checks to review below' : 'No box conflicts') +
      (Number(pad.value) ? ' with simulated spacing.' : ' at actual size.')
    : 'Waiting for targets…'
}

function resize() {
  byId('size').textContent = width.value + ' px'
  byId('padding').textContent = pad.value + ' px'
  for (const button of byId('presets').children)
    button.setAttribute('aria-pressed', String(button.value === width.value))
  for (const { frame } of frames) if (frame.width !== width.value) frame.width = width.value
  cancelAnimationFrame(tick)
  tick = requestAnimationFrame(() => {
    tick = requestAnimationFrame(measure)
  })
}
async function load() {
  const token = ++generation
  const id = byId('site').value
  const site = (current = sites[id])
  const url = '../../../after-school/' + id + '/index.html'
  frames = []
  views.replaceChildren()
  byId('presets').replaceChildren()
  byId('issues').replaceChildren()
  document.querySelector('tbody').replaceChildren()
  byId('visit').href = url
  byId('guide').textContent = site.guide
  byId('left').textContent = site.captions[0]
  byId('right').textContent = site.captions[1]
  statusLine.textContent = 'Loading both pages…'
  for (const n of site.presets) {
    const button = element('button', byId('presets'), n + ' px')
    button.value = n
    button.onclick = () => {
      width.value = n
      resize()
    }
  }
  resize()
  try {
    const pair = await Promise.all([0, 1].map((index) => createView(index, site, url)))
    if (token !== generation) return
    frames = pair
    resize()
  } catch {
    if (token === generation)
      statusLine.textContent =
        'Unable to measure these pages. Open Layout Lab through a local web server or GitHub Pages.'
  }
}
byId('site').onchange = load
for (const control of [width, pad, byId('boxes')]) control.oninput = resize
new ResizeObserver(resize).observe(views)
load()

// Package the same files used by the live example, without fetching on page load.
byId('download').onclick = async (event) => {
  const button = event.currentTarget
  const message = byId('message')
  button.disabled = true
  message.textContent = 'Gathering the two pages…'
  try {
    const files = [
      'LICENSE',
      'ASSETS.md',
      ...['playroom.css', 'elements.css', 'elements.js', 'worlds.js', 'collection.js'].map(
        (name) => 'dist/' + name
      ),
      ...[
        'fredoka-700.woff2',
        'fredoka-OFL.txt',
        'nunito-400.woff2',
        'nunito-700.woff2',
        'nunito-OFL.txt',
        'pixelify-sans-700.woff2',
        'pixelify-sans-OFL.txt',
      ].map((name) => 'fonts/' + name),
      ...[
        'index.html',
        'room.html',
        'doors.js',
        'letter.js',
        'site.css',
        'door.svg',
        'README.md',
      ].map((name) => 'starters/doorway/' + name),
    ]
    const entries = await Promise.all(
      files.map(async (path) => {
        const response = await fetch('../../../' + path)
        if (!response.ok) throw new Error(path)
        return [path, new Uint8Array(await response.arrayBuffer())]
      })
    )
    const start =
      'Extract the ZIP, then open starters/doorway/index.html. Keep dist and fonts in place. Read starters/doorway/README.md for the walkthrough and ASSETS.md for artwork terms.'
    downloadZip(
      { 'START.txt': new TextEncoder().encode(start), ...Object.fromEntries(entries) },
      'moonlight-post.zip'
    )
    message.textContent = 'Extract the ZIP and open starters/doorway/index.html.'
  } catch {
    message.textContent =
      'The ZIP needs the full site. Open this page through a local server or GitHub Pages and try again.'
  } finally {
    button.disabled = false
  }
}
