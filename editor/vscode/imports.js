// Shared by the local guide and VS Code. All output paths come from the catalog.
const PlayroomImports = (() => {
  function css(files) {
    const paths = new Set(['playroom-theme'])
    for (const f of files) {
      if (f.endsWith('.css') && f !== 'playroom.css') paths.add('playroom-theme/' + f)
    }
    return [...paths].map((path) => '@import "' + path + '";').join('\n')
  }
  // Call with tags matched against the installed catalog, never arbitrary pasted source.
  function registration(tags, ready = false) {
    if (!tags.length) return ''
    const calls = tags.map(tag => 'define' + tag.slice(3).split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(''))
    const names = ready ? [...calls, 'whenReady'] : calls
    return [
      "import { " + names.join(', ') + " } from 'playroom-theme/elements'",
      ...calls.map(fn => fn + '()'),
    ].join('\n')
  }
  function inspect(text, catalog) {
    const token = text.trim()
    const known = new Set(),
      unknown = new Set(),
      styles = new Set()
    // Match whole class tokens. Ignore custom properties, Tailwind tokens like
    // bg-pr-primary, and data attributes. Never parse markup as a live document.
    for (const match of text.matchAll(/(?:^|[\s'"`.\[({,])((?:pr-)[a-z0-9_-]+)(?![\w-])/g)) {
      const name = match[1]
      // A copied snippet may include its setup script. Event names and tag selectors
      // aren't classes. Still report a typo in class="pr-picker" or '.pr-picker'.
      const before = text.slice(Math.max(0, match.index - 50), match.index)
      if (/(?:add|remove)EventListener\s*\(\s*$/.test(before)) continue
      if (catalog.elements?.[name] && /(?:querySelector(?:All)?|closest|matches)\s*\(\s*$/.test(before) && match[0][0] !== '.') continue
      const entry = catalog.classes[name]
      if (!entry) {
        if (catalog.elements?.[name] && name === token) continue
        unknown.add(name)
        continue
      }
      known.add(name)
      styles.add(entry.style)
    }
    const elements = new Set()
    // Bare tag names are common when copying from the reference. Keep class names distinct.
    const markup = catalog.elements?.[token] && !catalog.classes[token] ? '<' + token + '>' : text
    for (const [, tag] of markup.matchAll(/<(pr-[\w-]+)(?=[\s/>]|$)/g)) {
      const entry = catalog.elements?.[tag]
      if (!entry) {
        unknown.add(tag)
        continue
      }
      elements.add(tag)
      if (catalog.styles?.includes('elements.css')) styles.add('elements.css')
      known.add(tag)
      styles.add(entry.style)
    }
    if (styles.has('world.css')) styles.delete('activities.css')
    return {
      classes: [...known],
      elements: [...elements],
      styles: known.size ? [...new Set(['playroom.css', ...styles])] : [],
      unknown: [...unknown],
      imports: known.size ? css([...styles]) : '',
    }
  }
  return { css, inspect, registration }
})()
if (typeof module === 'object') module.exports = PlayroomImports
