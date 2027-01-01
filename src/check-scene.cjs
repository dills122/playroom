const fs = require('node:fs')

// check.cjs has already blanked scripts, styles and comments without changing
// offsets. Only inspect literal references belonging to this static HTML page.
const voidTags = new Set('area base br col embed hr img input link meta param source track wbr script style'.split(' '))
const markers = ['data-pr-open', 'data-pr-parameter', 'data-pr-progress']
// These find their element by id anywhere in the document.
const idRefs = ['aria-controls', 'aria-describedby', 'aria-labelledby', 'for', 'form', 'list']
const dynamic = value => /[{}]|\[\[|<%|&(?:#\w+|\w+);/.test(value)

exports.bindings = function bindings(source, report) {
  const ids = new Map()
  const stack = []
  const links = []
  const referenced = new Set()
  const controls = []
  const views = []
  const tags = /<(textarea|title|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>|<(\/?)([a-z][\w:-]*)\b((?:[^<>"']|"[^"]*"|'[^']*')*)>/gi
  for (const match of source.matchAll(tags)) {
    if (match[1]) continue
    const tag = match[3].toLowerCase()
    if (match[2]) {
      const i = stack.findLastIndex(item => item.tag === tag)
      if (i >= 0) stack.length = i
      continue
    }
    const attrs = new Map()
    for (const attr of match[4].matchAll(/\s+([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
      const value = attr[2] ?? attr[3] ?? attr[4] ?? ''
      const pos = match.index + 1 + tag.length + attr.index + attr[0].indexOf(attr[1])
      attrs.set(attr[1].toLowerCase(), { value, pos })
    }
    const scope = attrs.has('data-pr-scope') ? match.index : stack.at(-1)?.scope
    const item = { tag, scope, attrs }
    if (!voidTags.has(tag) && !match[4].endsWith('/')) stack.push(item)
    const link = attrs.get('data-pr-link')
    if (link) controls.push({ name: link.value.trim(), scope })
    const view = attrs.get('data-pr-panel') || attrs.get('data-pr-output')
    if (view && attrs.has('data-pr-scope') && !dynamic(view.value))
      views.push({ name: view.value.trim(), scope, pos: attrs.get('data-pr-scope').pos })
    for (const name of idRefs)
      for (const value of attrs.get(name)?.value.split(/\s+/) || []) referenced.add(value)
    const id = attrs.get('id')?.value
    if (id) {
      item.idPos = attrs.get('id').pos
      if (!ids.has(id)) ids.set(id, [])
      ids.get(id).push(item)
    }
    for (const name of markers) {
      const attr = attrs.get(name)
      if (attr && !dynamic(attr.value)) links.push({ ...attr, name, item })
    }
  }
  // Scoped data-pr targets may repeat an id in another data-pr-scope. Nothing else can.
  const targeted = new Set(links.map(link => link.value))
  for (const [id, items] of ids) {
    const global = referenced.has(id)
    if (dynamic(id) || !(global || targeted.has(id) || items.some(item => item.tag.startsWith('pr-')))) continue
    const seen = new Set()
    for (const { scope, idPos } of items) {
      const key = global ? '' : scope
      if (seen.has(key))
        report(idPos, 'PR-W1', 'Duplicate id ' + JSON.stringify(id) + '. A connection by id reaches only one of them.')
      seen.add(key)
    }
  }
  for (const { name, scope, pos } of views) {
    const named = controls.filter(control => control.name === name)
    if (named.length && !named.some(control => control.scope === scope))
      report(pos, 'PR-W3', 'data-pr-scope cuts this display off from "' + name +
        '" outside it. Move data-pr-scope inside the panel or output.')
  }
  for (const { name, value, pos, item } of links) {
    const open = name === 'data-pr-open'
    const type = item.attrs.get('type')?.value || ''
    if (name === 'data-pr-parameter' && (item.tag !== 'input' || (!dynamic(type) && type.toLowerCase() !== 'range'))) {
      report(pos, name, 'Use <input type="range"> for a scene parameter.')
      continue
    }
    if (name === 'data-pr-progress' && item.tag !== 'output') {
      report(pos, name, 'Use <output> for scene progress.')
      continue
    }
    const expected = open ? '<pr-dialog> or a native Worlds dialog' : '<pr-connected>'
    const targets = ids.get(value) || []
    if (!targets.length) {
      report(pos, name, 'Missing target ' + JSON.stringify(value) + '. Use the ID of ' + expected + '.')
      continue
    }
    // Worlds binds native destinations to a room root independently of data-pr-scope.
    if (open && targets.some(t => t.tag === 'dialog' || t.attrs.has('data-pr-room'))) continue
    const typed = targets.filter(t => t.tag === (open ? 'pr-dialog' : 'pr-connected'))
    if (!typed.length) {
      report(pos, name, '#' + value + ' is <' + targets[0].tag + '>. Expected ' + expected + '.')
      continue
    }
    const matching = typed.filter(t => t.scope === item.scope)
    if (!matching.length) report(pos, name, '#' + value + ' is in a different data-pr-scope.')
    if (matching.length > 1) report(pos, name, 'Multiple targets for #' + value + ' in this scope.')
  }
}

// Only load Playroom's own packaged validators. A project is always JSON data.
exports.scene = function scene(file) {
  if (!/\.json$/i.test(file) || !fs.lstatSync(file).isFile())
    throw Error('Choose a regular Layout Lab .json file.')
  const text = fs.readFileSync(file, 'utf8')
  const { auditFrames } = require('../dist/connected.js')
  const { validateDestinations } = require('../dist/worlds.js')
  function report(message) {
    console.error(file + ' · ' + message)
    process.exitCode = 1
  }
  let project, audit
  try {
    project = JSON.parse(text)
    const destinations = validateDestinations(
      project?.destinations === undefined ? [] : project.destinations, ['home'])
    // auditFrames validates the project shape before comparing the visible controls.
    audit = auditFrames(project, { destinations: ['home', ...destinations.map(d => d.id)] })
  } catch (error) {
    report(error.message)
    return
  }
  for (const frame of ['wide', 'tall']) {
    if (!project[frame]) continue
    const found = new Map()
    for (const { key, discovery } of project[frame].layers) {
      if (!discovery) continue
      if (found.has(discovery))
        report(frame + ' · Duplicate discovery "' + discovery + '" on ' + found.get(discovery) + ' and ' + key + '.')
      else found.set(discovery, key)
    }
    for (const key of audit[frame + 'Only'])
      report(frame + ' · Control "' + key + '" is missing from the other frame.')
  }
  for (const { variant, key, destination } of audit.missing)
    report(variant + ' · ' + key + ' · Missing destination ' + JSON.stringify(destination) + '.')
  for (const { key, fields } of audit.changes) {
    for (const name of fields) {
      if (name !== 'destination' && name !== 'discovery') continue
      const values = ['wide', 'tall'].map(frame =>
        JSON.stringify(project[frame].layers.find(layer => layer.key === key)[name] || ''))
      report(key + ' · Different ' + name + ' in wide ' + values[0] + ' and tall ' + values[1] + '.')
    }
  }
}
