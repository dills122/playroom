// Only the guide's own examples go into a template. User-pasted HTML stays text.
const toolsForGuide = (() => {
  const data = kit.catalog
  const get = (id) => document.getElementById(id)
  const glossary = [
    ...Object.entries(data.classes).map(([name, c]) => ['.' + name, c.style, c.guide]),
    ...Object.entries(data.elements).map(([name, c]) => [
      '<' + name + '>',
      c.style + ' · elements.js' + (c.native ? ' · wrap ' + c.native : ''),
      c.guide,
    ]),
    ...data.presets.map((p) => [p, 'Palette · data-playroom']),
    ...data.tones.map((t) => [t, 'Tone · data-tone']),
    ...data.tokens.map((t) => [t, 'Theme token · tokens.css']),
    ...Object.entries(data.overrides).map(([k, v]) => [k, 'Local property · ' + v.join(', ')]),
    ...data.utilities.map((u) => [u, 'Prebuilt utility · playroom.css']),
  ]
  let count = 20
  function show() {
    const query = get('lookup').value.trim().toLowerCase()
    const rows = glossary.filter(([name, file, id]) =>
      [name, file, id, data.guides[id]?.description].join(' ').toLowerCase().includes(query)
    )
    get('matchCount').textContent = 'Showing ' + Math.min(count, rows.length) + ' of ' + rows.length
    get('lookupList').replaceChildren(
      ...rows.slice(0, count).map(([name, file, id]) => {
        const li = document.createElement('li')
        const label = document.createElement(id ? 'a' : 'code')
        label.textContent = name
        if (id) label.href = '#' + id
        li.append(label, ' · ' + file)
        return li
      })
    )
    get('showMore').hidden = rows.length <= count
  }
  get('lookup').oninput = () => {
    count = 20
    show()
  }
  get('showMore').onclick = () => {
    count += 40
    show()
  }
  show()
  function modules(files, body) {
    const names = files.filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3))
    const lines = []
    const api = []
    for (const name of names) {
      if (name === 'elements')
        lines.push("import { definePlayroom } from 'playroom-theme/elements'")
      else {
        lines.push('import * as ' + name + " from 'playroom-theme/" + name + "'")
        api.push(name)
      }
    }
    if (names.includes('elements')) lines.push('definePlayroom()')
    if (api.length) lines.push('const Playroom = { ...' + api.join(', ...') + ' }')
    if (body) lines.push('\n;(' + body + ')()')
    return lines.join('\n')
  }
  function element({ id, html, entry, files, palette }, base) {
    // Preserve native semantics and no-script styles. Complex examples retain their
    // app-specific initializer and use manual to avoid binding it a second time.
    const template = document.createElement('template')
    template.innerHTML = html
    const doc = template.content
    const tag = 'pr-' + (id === 'get-started' ? 'select' : id)
    const spec = data.elements[tag]
    if (!spec) return ''
    const target =
      doc.querySelector('.' + (spec.class || tag)) ||
      (spec.native && doc.querySelector(spec.native))
    if (!target && !doc.querySelector(tag)) return ''
    let deps = [...files]
    if (target) {
      const el = document.createElement(tag)
      target.before(el)
      el.append(target)
      if (['tabs', 'scene', 'arch', 'pages', 'split', 'favorite'].includes(id)) {
        doc.querySelector('script')?.remove()
        deps = deps.filter((f) => !f.endsWith('.js'))
      } else if (entry.bind && spec.binding) el.setAttribute('manual', '')
    }
    const includes = [...new Set([...deps, 'elements.js'])].map((f) =>
      f.endsWith('.css')
        ? '<link rel="stylesheet" href="' + base + f + '">'
        : '<script ' + (f === 'elements.js' ? 'defer ' : '') + 'src="' + base + f + '"></script>'
    )
    return (
      includes.join('\n') +
      '\n<section data-playroom="' +
      palette +
      '">\n' +
      template.innerHTML +
      '\n</section>'
    )
  }
  return { modules, element }
})()
