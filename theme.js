/* Optional browser helper. Load after the stylesheet or require from a bundler. */
;(function () {
  'use strict'
  const colors = Object.freeze(
    'navy blue gold brown cream canvas paper ink muted edge mint rose sky focus'.split(' ')
  )
  const dimensions = Object.freeze(['radius', 'depth', 'stroke', 'button-radius'])
  const names = [...colors, ...dimensions]
  function apply(root, preset, overrides = {}) {
    if (!/^[a-z][a-z0-9-]*$/.test(preset)) throw new TypeError('Use a lowercase palette name')
    for (const [key, val] of Object.entries(overrides)) {
      const valid = colors.includes(key)
        ? /^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(val)
        : dimensions.includes(key) && /^\d+(?:\.\d+)?(?:px|rem|em)$/.test(val)
      if (!valid) throw new TypeError('Unsupported token or value for ' + key)
    }
    root.dataset.playroom = preset
    for (const key of names) {
      const property = '--pr-' + key
      if (Object.hasOwn(overrides, key)) root.style.setProperty(property, overrides[key])
      else root.style.removeProperty(property)
    }
    return root
  }
  function read(root) {
    const style = getComputedStyle(root)
    return Object.fromEntries(names.map((key) => [key, style.getPropertyValue('--pr-' + key).trim()]))
  }
  function css(root, name = root.dataset.playroom) {
    if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new TypeError('Use a lowercase palette name')
    const rules = Object.entries(read(root)).map(([key, value]) => '  --pr-' + key + ': ' + value + ';')
    return '[data-playroom="' + name + '"] {\n' + rules.join('\n') + '\n}'
  }
  const api = Object.freeze({ colors, dimensions, apply, read, css })
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else globalThis.PlayroomTheme = api
})()
