// Run from the repository root. Include untracked source so local reviews and CI agree.
const { execFileSync } = require('node:child_process')
const { existsSync, readFileSync } = require('node:fs')
const { dirname, resolve } = require('node:path')
const gallery = require(resolve('gallery/catalog.js'))
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 8e6 })
const base = 'v0.26.0'
const totals = () => ({ js: 0, css: 0, markup: 0, jsLines: 0, cssLines: 0 })
const row = () => ({ before: totals(), after: totals(), changed: [] })
const groups = {}, sites = {}, all = row()
const shared = { adventures: 'Adventure', worlds: 'Worlds', web: 'Web ring', capsule: 'Time capsule', examples: 'Activity' }

function owner(file) {
  if (!/\.(?:html|astro|vue|css|js|mjs|tsx?|jsx)$/.test(file)) return
  if (file === 'adventures/lady-international/app.js') return
  for (const entry of gallery) {
    const dir = dirname(entry.path)
    if (entry.collection === 'Complete sites') {
      const project = 'test/sites/' + entry.id + '/'
      if (!file.startsWith(project)) continue
      const local = file.slice(project.length)
      const source = entry.id === 'sprung-floor'
        ? local.startsWith('site/') && !local.startsWith('site/playroom/')
        : local.startsWith('src/') || !local.includes('/') && local.endsWith('.html')
      if (source) return entry
    } else if (file === entry.path || (dir !== '.' && dir !== 'web' && file.startsWith(dir + '/'))) return entry
  }
  const group = shared[dirname(file)]
  if (group && !file.endsWith('.html')) return { collection: group, id: dirname(file) + '/shared' }
}

function size(source, path) {
  const n = totals()
  const add = (kind, body) => {
    n[kind] += Buffer.byteLength(body)
    if (kind !== 'markup') n[kind + 'Lines'] += body.split('\n').filter(s => s.trim()).length
  }
  if (/\.(?:html|vue|astro)$/.test(path)) {
    // Count code bodies, leaving the tags and JSON data in the markup column.
    if (path.endsWith('.astro')) source = source.replace(/^---\r?\n([\s\S]*?)\r?\n---/, (_, body) => {
      add('js', body)
      return '---\n\n---'
    })
    const markup = source.replace(/(<(script|style)\b[^>]*>)([\s\S]*?)(<\/\2>)/gi, (whole, tag, kind, body, end) => {
      if (/type\s*=\s*['"](?:application\/(?:ld\+)?json|importmap|text\/template)/i.test(tag)) return whole
      add(kind === 'style' ? 'css' : 'js', body)
      return tag + end
    })
    add('markup', markup)
  } else add(path.endsWith('.css') ? 'css' : 'js', source)
  return n
}

const oldFiles = new Set(git('ls-tree', '-r', '--name-only', base).trim().split('\n'))
const current = new Set(git('ls-files', '-c', '-o', '--exclude-standard').trim().split('\n'))
const modified = new Set(git('diff', '--no-renames', '--name-only', base).trim().split('\n'))
for (const path of new Set([...oldFiles, ...current])) {
  const entry = owner(path)
  if (!entry) continue
  const { id, collection } = entry
  const after = current.has(path) && existsSync(path) ? readFileSync(path, 'utf8') : ''
  const before = !oldFiles.has(path) ? '' : modified.has(path) ? git('show', base + ':' + path) : after
  const source = { before, after }
  const rows = [all, groups[collection] ??= row(), sites[id] ??= row()]
  if (source.before !== source.after) for (const r of rows) r.changed.push(path)
  for (const [key, data] of Object.entries(source)) {
    const scores = size(data, path)
    for (const r of rows) for (const [field, number] of Object.entries(scores)) r[key][field] += number
  }
}

const missing = gallery.filter(({ id }) => !sites[id])
if (missing.length) throw Error('Unmeasured sites: ' + missing.map(s => s.id).join(', '))
if (process.argv.includes('--json')) console.log(JSON.stringify({ base, all, groups, sites }, null, 2))
else {
  const changes = ({ before: a, after: b }) => ({
    'JS/TS saved': a.js - b.js, 'CSS saved': a.css - b.css,
    'Markup saved': a.markup - b.markup,
    'JS/TS lines saved': a.jsLines - b.jsLines, 'CSS lines saved': a.cssLines - b.cssLines,
  })
  console.table(Object.fromEntries(Object.entries({ ...groups, Total: all }).map(([key, r]) => [key, changes(r)])))
  console.table({ Before: all.before, After: all.after })
  console.log(gallery.length, 'sites,', all.changed.length, 'changed source files')
}
