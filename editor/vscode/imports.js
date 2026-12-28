// Shared by the local guide and VS Code. All output paths come from the catalog.
const PlayroomImports = (() => {
  function css(files) {
    const paths = new Set(['playroom-theme'])
    for (const f of files) {
      if (f.endsWith('.css') && f !== 'playroom.css') paths.add('playroom-theme/' + f)
    }
    return [...paths].map((path) => '@import "' + path + '";').join('\n')
  }
  function inspect(text, catalog) {
    const known = new Set(),
      unknown = new Set(),
      styles = new Set()
    // Match whole class tokens. Ignore custom properties, Tailwind tokens like
    // bg-pr-primary, and data attributes. Never parse markup as a live document.
    for (const match of text.matchAll(/(?:^|[\s'"`.\[({,])((?:pr-)[a-z0-9_-]+)(?![\w-])/g)) {
      const name = match[1]
      const entry = catalog.classes[name]
      if (!entry) {
        unknown.add(name)
        continue
      }
      known.add(name)
      styles.add(entry.style)
    }
    const elements = new Set()
    for (const [, tag] of text.matchAll(/<(pr-[\w-]+)(?=[\s/>]|$)/g)) {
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
  return { css, inspect }
})()
if (typeof module === 'object') module.exports = PlayroomImports
