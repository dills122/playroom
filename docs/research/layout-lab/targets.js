// Measure the example pages themselves so changes to their art or controls show up here.
const byId = (id) => document.getElementById(id)
const sites = {
  'sector-v': {
    captions: ['Exterior', 'Cutaway'],
    board: '#pins',
    selector: '#pins .pr-hit[data-key]',
    art: '.paper',
    attachment: '.enter-pin',
    secondURL: '?room=base&cutaway=1',
    presets: [320, 390, 768, 1024, 1280],
    guide:
      'Try Attachment at 1280 px and change rooms. At 320 px Enter moves to the lawn to keep the rooms clear. Increase extra space to see which rooms would touch first.',
  },
  barbie: {
    captions: ['Bedroom', 'Hints'],
    board: '#map',
    selector: '#map .pr-hit[data-key]',
    menu: 'nav [data-page],nav [data-pr-open],nav [data-key]',
    art: '.scene',
    attachment: '[data-spot]',
    presets: [313, 314, 390, 1024],
    guide:
      'Compare 314 and 313 pixels. When targets get too small, the same eight destinations are available by name below the picture.',
    second(doc) {
      doc.querySelector('#hints').click()
    },
  },
  'kids-wb': {
    captions: ['On air', 'TV guide'],
    board: '#faces',
    selector: '#faces [data-show]',
    presets: [320, 390, 700, 701, 1024],
    guide:
      'Compare 700 and 701 pixels. The five channel buttons stay above the TV as the schedule moves. A tilted button can extend past its painted edge.',
    second(doc) {
      doc.querySelector('[data-mode=guide]').click()
    },
  },
  playhouse: {
    captions: ['Day', 'Night'],
    board: 'pr-composition',
    selector: 'pr-composition [data-visit]',
    art: '.pr-scene',
    presets: [290, 320, 390, 768, 1024],
    guide:
      'Try 290 and 320 pixels. The buildings become links in a list when the valley runs out of room.',
    second(doc) {
      doc.querySelector('[data-visit="sun"]').click()
    },
  },
  fffbi: {
    captions: ['First memo', 'Second memo'],
    board: 'pr-composition',
    selector: '.switchboard .pr-anchor',
    presets: [320, 390, 680, 720, 1024],
    guide:
      'The five desks share a row. Compare the width of the switchboard with the screen width as you change memos.',
    second(doc) {
      doc.querySelector('#next').click()
    },
  },
  nick: {
    captions: ['First shows', 'Next shows'],
    board: '#faces',
    selector: '#faces a[data-id]',
    strip: true,
    presets: [320, 640, 641, 780, 781],
    guide:
      'The strip rotates by one place. Compare which links enter and leave the keyboard order at 640 and 780 pixels.',
    second(doc) {
      doc.querySelector('[data-shift="1"]').click()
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
  frame.src = url + (index ? site.secondURL || '' : '')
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
  await nextFrame()
  if (!frame.isConnected) return
  if (index) site.second?.(doc)
  // A controller can switch layouts after the parent frame has resized.
  const board = doc.querySelector(site.board)
  if (!board) throw new Error('Missing target group')
  // Offscreen frames can defer font loading. Show the pair immediately and
  // measure again with the final type, unless the visitor has switched sites.
  doc.fonts.ready.then(() => {
    if (!frame.isConnected) return
    board.controller?.refresh?.()
    resize()
  })
  if (!site.strip) {
    new MutationObserver(resize).observe(board, {
      attributes: true,
      attributeFilter: ['class', 'data-directory', 'data-fallback'],
    })
    board.addEventListener('pr-change', resize)
  }
  const art = site.art && doc.querySelector(site.art)
  if (art) new ResizeObserver(resize).observe(art)
  const facts = element('div', figure)
  facts.className = 'facts'
  return { figure, screen, frame, overlay, doc, caption, index, board, art, facts }
}

const px = (n) => Number(n.toFixed(2)) + ' px'
const dimensions = (box) => Math.round(box.width) + ' × ' + Math.round(box.height)
const position = (box) => '(' + Math.round(box.x) + ', ' + Math.round(box.y) + ')'
const visible = (node) =>
  node &&
  node.getClientRects().length &&
  node.ownerDocument.defaultView.getComputedStyle(node).visibility === 'visible'

function artwork({ art, board, frame }) {
  if (!visible(art) || (current.art === '.pr-scene' && !visible(board.querySelector('#landscape'))))
    return
  const rect = art.getBoundingClientRect()
  const style = frame.contentWindow.getComputedStyle(art)
  const inset = ['Top', 'Right', 'Bottom', 'Left'].map(
    (edge) => parseFloat(style['border' + edge + 'Width']) + parseFloat(style['padding' + edge])
  )
  const [top, right, bottom, left] = inset
  const content = {
    x: rect.x + left,
    y: rect.y + top,
    width: rect.width - left - right,
    height: rect.height - top - bottom,
  }
  return { rect, content, inset }
}

function diagnostics(board, boxes, list) {
  const report = board.controller?.report
  const reasons = report?.fallbackReasons || []
  const facts = []
  const names = new Map(boxes.map((box) => [box.key, box.name]))
  const reason = board.dataset.fallback || report?.reason
  if (current.strip) facts.push('Show strip · No layout report')
  else if (!board.controller) facts.push('Layout report unavailable')
  else if (reasons.length) {
    const messages = reasons.map(
      ({ code, keys }) =>
        keys.map((key) => names.get(key) || key).join(' + ') +
        ' · ' +
        (code === 'under-44px' ? 'below 44 px' : code)
    )
    facts.push((list ? 'Directory' : 'Presentation mode') + ' — ' + messages.join(', '))
  } else if (reason) {
    const min = board.options?.minWidth
    const why =
      reason === 'width' && min
        ? board.clientWidth + ' px wide, needs ' + min + ' px'
        : {
            edge: 'a target crosses the safe edge',
            overlap: 'targets overlap',
            image: 'waiting for artwork',
          }[reason] || reason
    facts.push('In flow — ' + why)
    if (report?.conflicts?.length) {
      facts.push(
        report.conflicts
          .map((pair) => pair.map((i) => names.get(report.keys[i]) || i).join(' + '))
          .join(', ')
      )
    }
  } else
    facts.push(
      list ? 'Directory · No reason reported' : 'Arranged · ' + board.clientWidth + ' px wide'
    )
  // Connected tests the projected picture even when only the text menu is visible.
  const controls = report?.controls
  if (controls?.length) {
    const limit = controls.reduce((a, b) => (a.targetSize <= b.targetSize ? a : b))
    const size = (limit.targetSize * board.clientWidth) / report.width
    facts.push('Limiting picture target · ' + limit.label + ' · ' + px(size) + ' (44 px minimum)')
  }
  if (boxes.length && (!controls || list)) {
    const side = (box) => Math.min(box.width, box.height)
    const smallest = boxes.reduce((a, b) => (side(a) <= side(b) ? a : b))
    facts.push('Smallest visible box · ' + smallest.name + ' · ' + dimensions(smallest) + ' px')
  }
  return facts
}

function inspect(view, margin) {
  const { doc, screen, frame, figure, overlay, caption, index, board, facts } = view
  const w = frame.contentWindow.innerWidth
  const list = board.matches('.menu-only,[data-directory],[data-fallback]')
  const nodes = [...doc.querySelectorAll((list && current.menu) || current.selector)].filter(
    (el) => visible(el) && el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert]')
  )
  const boxes = nodes.map((node) => {
    const { left: x, top: y, width, height } = node.getBoundingClientRect()
    const key =
      node.dataset.key ??
      node.dataset.page ??
      node.dataset.prOpen ??
      node.dataset.visit ??
      node.dataset.id ??
      node.getAttribute('href') ??
      node.dataset.show
    const name = node.getAttribute('aria-label') || node.textContent.trim() || key
    return { key, name, x, y, width, height, right: x + width, bottom: y + height }
  })
  const issues = new Set()
  const marked = new Set()
  const warn = (box, message) => {
    issues.add(message)
    marked.add(box.key)
  }
  const art = artwork(view)
  const lines = diagnostics(board, boxes, list)
  const follow = byId('target').value
  const attachment =
    index &&
    current.attachment &&
    !list &&
    [...doc.querySelectorAll(current.attachment)].find(
      (el) => visible(el) && (el.dataset.spot || board.controller?.report?.selected) === follow
    )
  const active = !list && art && board.getBoundingClientRect()
  const mismatch =
    active &&
    ['x', 'y', 'width', 'height'].some((prop) => Math.abs(active[prop] - art.content[prop]) > 1)
  const scale = Math.min(1, figure.clientWidth / w, 510 / height)
  frame.style.transform = 'scale(' + scale + ')'
  screen.style.width = w * scale + 'px'
  screen.style.height = height * scale + 'px'
  const fallback = current.menu || current.art ? 'Text list' : 'In flow'
  const mode = current.strip ? 'Show strip' : list ? fallback : 'Picture'
  caption.textContent = current.captions[index] + ' · ' + mode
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
  overlay.replaceChildren()
  function mark(a, style, extra = 0) {
    const span = element('span', overlay)
    span.className = style
    Object.assign(span.style, {
      left: (a.x - extra) * scale + 'px',
      top: (a.y - extra) * scale + 'px',
      width: (a.width + extra * 2) * scale + 'px',
      height: (a.height + extra * 2) * scale + 'px',
    })
    return span
  }
  if (art) {
    const inset =
      new Set(art.inset).size === 1 ? px(art.inset[0]) : art.inset.join(' / ') + ' px (T/R/B/L)'
    lines.push(
      'Art · ' + dimensions(art.content) + ' px at ' + position(art.content) + ' · Inset ' + inset
    )
    if (mismatch) {
      issues.add('The target frame differs from the art by more than 1 px.')
      lines.push('Target frame · ' + dimensions(active) + ' px at ' + position(active))
    }
    if (byId('frame').checked) {
      mark(art.rect, 'border-box')
      mark(art.content, 'art-box')
      if (mismatch) mark(active, 'active-box')
    }
  }
  for (const [i, box] of boxes.entries()) {
    if (byId('boxes').checked) mark(box, marked.has(box.key) ? 'warn' : 'hit', margin)
    if (byId('numbers').checked) mark(box, 'number').textContent = i + 1
  }
  if (attachment && byId('attachment').checked) {
    const rect = attachment.getBoundingClientRect()
    mark(rect, 'attached')
    lines.push(
      attachment.textContent.trim() + ' · ' + dimensions(rect) + ' px at ' + position(rect)
    )
  }
  facts.replaceChildren()
  for (const line of lines) element('p', facts, line)
  return { boxes, issues, mode, art, attachment, summary: list ? lines[0] : '' }
}

function measure() {
  if (!frames.length) return
  const [a, b] = frames.map((view) => inspect(view, Number(pad.value)))
  byId('frame').disabled = !a.art && !b.art
  byId('attachment').disabled = !b.attachment
  byId('pick').hidden = !b.attachment || !byId('attachment').checked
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
    for (const [box, view] of [
      [first, a],
      [second, b],
    ]) {
      const number = byId('numbers').checked ? '#' + (view.boxes.indexOf(box) + 1) + ' · ' : ''
      const cell = element(
        'td',
        row,
        box ? number + dimensions(box) : current.strip ? 'Off strip' : 'Missing'
      )
      if (box) element('small', cell, position(box))
    }
    if (current.strip) continue
    if (!first || !second) element('li', issues, name + ' is missing from one view.')
    else if (['x', 'y', 'width', 'height'].some((prop) => Math.abs(first[prop] - second[prop]) > 1))
      element('li', issues, name + ' changes position or size between views.')
  }
  const count = issues.childElementCount
  statusLine.textContent = keys.size
    ? (a.mode === b.mode ? a.mode : a.mode + ' / ' + b.mode) +
      ' · ' +
      (a.summary ? a.summary + ' · ' : '') +
      (current.strip ? a.boxes.length + ' targets per view' : keys.size + ' targets') +
      ' · ' +
      (count ? count + ' checks to review below' : 'No box conflicts') +
      (Number(pad.value) ? ' with simulated spacing.' : ' at actual size.')
    : 'No visible keyboard controls in these views.'
}

function resize() {
  byId('size').textContent = width.value + ' px'
  byId('padding').textContent = pad.value + ' px'
  for (const button of byId('presets').children)
    button.setAttribute('aria-pressed', String(button.value === width.value))
  for (const { frame, board } of frames) {
    if (frame.width === width.value) continue
    frame.width = width.value
    // WebKit can suspend animation frames in an offscreen preview. Resolve this
    // width before pairing its measurements with the controller's report.
    board.controller?.refresh?.()
  }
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
  byId('frame').disabled = byId('attachment').disabled = byId('pick').hidden = true
  byId('target').replaceChildren()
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
    const report = pair[1].board.controller?.report
    if (site.attachment && report?.controls?.length) {
      for (const control of report.controls)
        element('option', byId('target'), control.label).value = control.key
      byId('target').value =
        report.selected ||
        report.controls.reduce((a, b) => (a.targetSize <= b.targetSize ? a : b)).key
    }
    resize()
  } catch {
    if (token === generation)
      statusLine.textContent =
        'Unable to measure these pages. Open Layout Lab through a local web server or GitHub Pages.'
  }
}
byId('site').onchange = load
byId('target').onchange = () => {
  const { doc, board } = frames[1]
  if (current.secondURL && board.controller.report.selected !== byId('target').value)
    doc
      .querySelector(current.selector + '[data-key="' + CSS.escape(byId('target').value) + '"]')
      ?.click()
  resize()
}
for (const control of [width, pad, ...document.querySelectorAll('.switches input')])
  control.oninput = resize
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
