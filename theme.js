/* Optional browser helper. Load after the stylesheet or require from a bundler. */
;(function () {
  'use strict'
  const colors = Object.freeze(
    'navy blue gold brown cream canvas paper ink muted edge mint rose sky focus'.split(' ')
  )
  const dimensions = Object.freeze(['radius', 'depth', 'stroke', 'button-radius'])
  const roles = Object.freeze(
    'primary on-primary secondary on-secondary accent surface surface-raised surface-inset border text text-muted success warning danger on-bright counter-ink focus-gap shade-color on-danger link-ink'.split(
      ' '
    )
  )
  const presets = Object.freeze(['shelf', 'arcade', 'garden', 'bubblegum', 'electric', 'cosmic', 'midnight'])
  const axes = Object.freeze({
    density: Object.freeze(['comfortable', 'compact', 'spacious']),
    shape: Object.freeze(['pill', 'square', 'soft', 'rounded']),
    surface: Object.freeze(['plastic', 'paper', 'glossy', 'beveled', 'metallic']),
    typography: Object.freeze(['playful', 'classic-web', 'pixel']),
    depth: Object.freeze(['raised', 'flat', 'chunky']),
  })
  const names = [...colors, ...roles, ...dimensions]
  // Validate the entire patch before changing the element. Omitted axes stay put.
  function configure(root, settings) {
    for (const [key, value] of Object.entries(settings)) {
      if (!Object.hasOwn(axes, key) || !axes[key].includes(value)) {
        throw new TypeError('Unsupported theme setting for ' + key)
      }
    }
    Object.assign(root.dataset, settings)
    return root
  }
  function validateName(name) {
    if (typeof name !== 'string' || !/^[a-z][a-z0-9-]*$/.test(name)) {
      throw new TypeError('Use a lowercase palette name')
    }
  }
  function attributes(root) {
    const preset = root.dataset.playroom
    validateName(preset)
    const result = ['data-playroom="' + preset + '"']
    for (const [key, values] of Object.entries(axes)) {
      const value = root.dataset[key]
      if (values.includes(value) && value !== values[0]) result.push('data-' + key + '="' + value + '"')
    }
    return result.join(' ')
  }
  function apply(root, preset, overrides = {}) {
    validateName(preset)
    for (const [key, val] of Object.entries(overrides)) {
      const valid =
        colors.includes(key) || roles.includes(key)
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
    validateName(name)
    const rules = Object.entries(read(root)).map(([key, value]) => '  --pr-' + key + ': ' + value + ';')
    return '[data-playroom="' + name + '"] {\n' + rules.join('\n') + '\n}'
  }
  const api = Object.freeze({
    colors,
    dimensions,
    roles,
    presets,
    axes,
    configure,
    attributes,
    apply,
    read,
    css,
  })
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else globalThis.PlayroomTheme = api
})()
