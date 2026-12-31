// Check literal navigation in a rendered site. No project JS, network or HTML dependencies.
const fs = require('node:fs')
const path = require('node:path')
const origin = 'https://site.invalid'
const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' }
function decode(value) {
  return value.replace(/&(amp|quot|apos|lt|gt|#(?:x[\da-f]+|\d+));/gi, (whole, part) => {
    if (part[0] !== '#') return entities[part.toLowerCase()]
    const code = Number(part.slice(1).replace(/^x/i, '0x'))
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole
  })
}
function read(file) {
  const text = fs.readFileSync(file, 'utf8')
  const ids = new Set(), links = []
  let base, line = 1, last = 0
  // Keep quoted '>' in a tag and ignore examples in text-only elements.
  const tags = /<!--[\s\S]*?-->|<(script|style|textarea|title)\b[^>]*>[\s\S]*?<\/\1\s*>|<([a-z][\w:-]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi
  for (const match of text.matchAll(tags)) {
    if (!match[2]) continue
    const tag = match[2].toLowerCase()
    for (const attr of match[3].matchAll(/\s+([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
      const name = attr[1].toLowerCase()
      const value = decode(attr[2] ?? attr[3] ?? attr[4] ?? '')
      if (name === 'id' || (tag === 'a' && name === 'name')) ids.add(value)
      if (name !== 'href') continue
      if (tag === 'base') base ??= value
      if (tag !== 'a' && tag !== 'area') continue
      line += text.slice(last, match.index).split('\n').length - 1
      last = match.index
      links.push({ value, line })
    }
  }
  return { ids, links, base }
}

module.exports = function checkLinks(directory = '.', start = '.') {
  const root = path.resolve(directory)
  const cache = new Map(), files = []
  const html = /\.html?$/i
  // Check each segment before descending. A link inside the root can still
  // name a directory symlink, including one that points outside the project.
  function stat(relative) {
    let file = root, info = fs.lstatSync(root)
    for (const part of relative.split(path.sep)) {
      if (!part || part === '.') continue
      if (!info?.isDirectory() || part.startsWith('.') || part === 'node_modules') return
      file = path.join(file, part)
      info = fs.lstatSync(file, { throwIfNoEntry: false })
    }
    return info
  }
  function collect(dir) {
    for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
      const name = path.join(dir, entry.name)
      if (entry.isDirectory()) collect(name)
      if (entry.isFile() && html.test(name)) files.push(name)
    }
  }
  const scan = path.relative(root, path.resolve(root, start))
  if (!stat(scan)?.isDirectory()) throw Error('Choose a directory inside the site root.')
  // A client router may handle a literal fragment without rendering an id.
  // Declarations are data only, scoped to the exact destination and query.
  const routes = new Map(), manifest = 'playroom.routes.json'
  if (stat(manifest)?.isFile()) {
    const data = JSON.parse(fs.readFileSync(path.join(root, manifest), 'utf8'))
    if (!data || typeof data !== 'object' || Array.isArray(data))
      throw Error(manifest + ' must map HTML paths to arrays of literal fragments.')
    for (const [file, ids] of Object.entries(data)) {
      if (!html.test(file) || file.split('/').some(part => !part || part.startsWith('.')) ||
          /[\\?#*]/.test(file) || !Array.isArray(ids) ||
          ids.some(id => typeof id !== 'string' || !id || id.startsWith('#') || id.includes('*')))
        throw Error('Invalid route declaration for ' + JSON.stringify(file) + ' in ' + manifest)
      routes.set(file, new Set(ids))
    }
  }
  collect(scan)
  if (!files.length) throw Error('No static HTML pages found.')
  function page(file) {
    if (!cache.has(file)) cache.set(file, read(path.join(root, file)))
    return cache.get(file)
  }
  for (const file of files.sort()) {
    const source = page(file)
    const own = new URL('/' + file.split(path.sep).map(encodeURIComponent).join('/'), origin)
    let base = own
    if (source.base != null) {
      try { base = new URL(source.base, own) }
      catch { throw Error(file + ' has an invalid base URL') }
    }
    for (const { value, line } of source.links) {
      const report = reason => {
        console.error(file + ':' + line + ' ' + reason + ' ' + JSON.stringify(value))
        process.exitCode = 1
      }
      let url, target, id
      try {
        url = new URL(value, base)
        if (url.origin !== origin || url.protocol !== 'https:') continue
        target = decodeURIComponent(url.pathname).replace(/^\/+/, '')
        id = decodeURIComponent(url.hash.slice(1).split(':~:')[0])
      } catch { report('Invalid local URL'); continue }
      if (/[\0\\]/.test(target)) { report('Invalid path'); continue }
      if (stat(target)?.isDirectory()) target = path.join(target, 'index.html')
      if (!stat(target)?.isFile()) report('Missing local file')
      else if (id && !/^[?/]/.test(id) && html.test(target) && id.toLowerCase() !== 'top' &&
               !page(target).ids.has(id) && !routes.get(target.split(path.sep).join('/'))?.has(id))
        report('Missing fragment in ' + target + ' for')
    }
  }
}
