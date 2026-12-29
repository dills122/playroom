;(() => {
  const $ = (id) => document.getElementById(id)
  const T = PlayroomTheme,
    colors = [...T.colors, ...T.roles]
  const label = (n) => n.replaceAll('-', ' ').replace(/^./, (c) => c.toUpperCase())
  const looks = [
    [
      'Computer Lab',
      'electric',
      'glossy',
      'soft',
      'classic-web',
      '#112658',
      '#16619f',
      '#86f7e4',
      '#c1f3ff',
      '#f0faff',
    ],
    [
      'Storybook',
      'shelf',
      'paper',
      'rounded',
      'playful',
      '#473354',
      '#783554',
      '#fcd77d',
      '#f0c8b6',
      '#fff1db',
    ],
    [
      'Cartoon Club',
      'bubblegum',
      'plastic',
      'pill',
      'playful',
      '#301348',
      '#883172',
      '#ffcb47',
      '#ffb6cd',
      '#fff4d8',
    ],
    [
      'Science Fair',
      'shelf',
      'beveled',
      'soft',
      'classic-web',
      '#162961',
      '#16685d',
      '#ffdc71',
      '#b9efd3',
      '#f2ffec',
    ],
    [
      'Treehouse',
      'garden',
      'paper',
      'rounded',
      'playful',
      '#372f23',
      '#17563d',
      '#efc260',
      '#bbe6ae',
      '#fffadc',
    ],
    [
      'Sticker Book',
      'bubblegum',
      'glossy',
      'pill',
      'playful',
      '#38205f',
      '#753591',
      '#ffb3df',
      '#cae5ff',
      '#fff2fc',
    ],
    [
      'Space Camp',
      'cosmic',
      'metallic',
      'square',
      'pixel',
      '#151839',
      '#43277c',
      '#70f5ea',
      '#9cacf4',
      '#f2efff',
    ],
    [
      'Midnight',
      'midnight',
      'plastic',
      'rounded',
      'playful',
      '#efeaff',
      '#433881',
      '#ffdd73',
      '#afe1ff',
      '#12152b',
      '#201633',
    ],
  ]
  const dials = {
    radius: [0, 40, 'px'],
    'button-radius': [0, 999, 'px'],
    depth: [0, 10, 'px'],
    stroke: [1, 6, 'px'],
    light: [0, 80, '%'],
    shade: [0, 80, '%'],
    highlight: [0, 6, 'px'],
    shadow: [0, 8, 'px'],
    'type-size': [12, 26, 'px'],
    'button-size': [12, 26, 'px'],
    'heading-size': [18, 54, 'px'],
    gap: [0, 40, 'px'],
    pad: [0, 40, 'px'],
    'control-size': [28, 68, 'px'],
    'cluster-gap': [0, 32, 'px'],
  }
  const editable = {},
    knobs = {},
    selects = {}
  const sample = $('draft')
  let current = 0,
    overrides = {},
    custom = '',
    pinned,
    compare,
    themeName
  function preview(root) {
    root.append($('sample').content.cloneNode(true))
    const boost = root.querySelector('.charge')
    let count = 0
    boost.onclick = () => {
      count = (count + 1) % 4
      boost.textContent = count === 3 ? 'Reset' : 'Boost'
      root.querySelector('output').textContent = count === 3 ? 'Blast off!' : count + ' of 3 stars'
    }
    const lights = root.querySelector('[aria-pressed]')
    lights.onclick = () =>
      lights.setAttribute(
        'aria-pressed',
        String(root.querySelector('.scene').classList.toggle('glow'))
      )
    Playroom.archedTitle(root.querySelector('h3'), { size: 92, rise: 46 })
  }
  preview(sample)
  function complete(vars) {
    for (const key of colors)
      if (/^#[a-f0-9]{3}$/i.test(vars[key])) vars[key] = vars[key].replace(/[^#]/g, (c) => c + c)
    return vars
  }
  function luminance(hex) {
    const c = hex
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16) / 255)
      .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
  }
  function contrast(a, b) {
    const x = luminance(a),
      y = luminance(b)
    return ((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(1)
  }
  function applyPreview(root, model) {
    root.removeAttribute('style')
    T.configure(root, model.axes)
    T.apply(root, model.preset, model.tokens)
    for (const [name, val] of Object.entries(model.options))
      root.style.setProperty('--pr-' + name, val)
    const tag = root === sample ? 'Draft' : 'Pinned'
    let font = document.getElementById('font' + tag)
    if (!font) {
      font = document.createElement('style')
      font.id = 'font' + tag
      document.head.append(font)
    }
    font.textContent = ''
    if (model.font) {
      font.textContent = fontRule(model.font, tag)
      root.style.setProperty('--pr-display', 'Studio' + tag + ',sans-serif')
      root.style.setProperty('--pr-button-font', 'var(--pr-display)')
    }
    const vars = complete(T.read(root))
    root.querySelector('.scores').textContent =
      (compare ? tag + ' · ' : '') +
      'Contrast on solid colors · Text ' +
      contrast(vars.text, vars.surface) +
      '∶1 · Button ' +
      contrast(vars.primary, vars['on-primary']) +
      '∶1 · Chip ' +
      contrast(vars.primary, vars['on-bright']) +
      '∶1'
    return vars
  }
  function fontRule(font, name) {
    return (
      '@font-face {font-family: Studio' +
      name +
      ';src: url("' +
      font +
      '") format("woff2");font-display: swap;}\n'
    )
  }
  function model() {
    const axes = Object.fromEntries(Object.entries(selects).map(([axis, s]) => [axis, s.value]))
    const tokens = {},
      options = {}
    for (const [key, v] of Object.entries(overrides)) {
      if (colors.includes(key) || T.dimensions.includes(key)) tokens[key] = v
      else options[key] = v
    }
    if (options.highlight || options.shadow) {
      options.bevel =
        'inset 0 ' +
        (options.highlight || '2px') +
        ' #fff9, inset 0 -' +
        (options.shadow || '3px') +
        ' #0003'
    }
    return {
      format: 'playroom.theme',
      revision: 1,
      preset: current === -1 ? workshop.preset : looks[current][1],
      name: themeName,
      axes,
      tokens,
      options,
      font: custom,
    }
  }
  function render() {
    const m = model(),
      vars = applyPreview(sample, m)
    $('chosen').textContent = themeName
    $('sourceTheme').textContent = current === -1
      ? 'From the workshop · ' + label(m.preset) + ' palette'
      : themeName + ' · Based on the ' + label(m.preset) + ' palette'
    $('fresh').hidden = current !== -1
    $('clearFont').hidden = !custom
    for (const [k, input] of Object.entries(editable)) {
      input.value = vars[k]
      input.parentNode.lastChild.textContent = vars[k]
    }
    for (const [k, input] of Object.entries(knobs)) {
      const value =
        overrides[k] ||
        getComputedStyle(sample)
          .getPropertyValue('--pr-' + k)
          .trim() ||
        { highlight: '2px', shadow: '3px' }[k]
      if (value.endsWith('rem')) input.value = parseFloat(value) * 16
      else if (value.startsWith('clamp'))
        input.value = parseFloat(getComputedStyle(sample.querySelector('.pr-heading')).fontSize)
      else input.value = parseFloat(value)
      input.previousElementSibling.textContent = input.value + dials[k][2]
    }
    $('snippet').textContent =
      '<div ' + T.attributes(sample) + ' data-paint="custom">\n  <!-- Your page -->\n</div>'
  }
  // The workshop has seven base palettes, distinct from Studio's curated paint sets.
  let workshop
  function useWorkshop(preset, axes = {}, tokens = {}) {
    workshop = {preset, axes, tokens}
    current = -1
    themeName = label(preset) + ' workshop'
    custom = ''
    for (const [k, s] of Object.entries(selects)) s.value = axes[k] || T.axes[k][0]
    overrides = { ...tokens }
    for (const b of $('looks').children) b.setAttribute('aria-pressed', 'false')
    render()
  }
  function select(i) {
    current = i
    custom = ''
    const [name, , surface, shape, typography, navy, blue, gold, sky, canvas, onPrimary = navy] =
      looks[i]
    themeName = name
    overrides = { navy, blue, gold, sky, canvas, 'on-primary': onPrimary }
    for (const [k, s] of Object.entries(selects))
      s.value = { surface, shape, typography }[k] || T.axes[k][0]
    Array.from($('looks').children).forEach((b, j) =>
      b.setAttribute('aria-pressed', String(i === j))
    )
    render()
  }
  for (const [i, [name, ...look]] of looks.entries()) {
    const button = document.createElement('button')
    for (const color of look.slice(4, 8)) {
      const swatch = document.createElement('span')
      swatch.style.background = color
      button.append(swatch)
    }
    button.append(document.createElement('br'), name)
    button.onclick = () => select(i)
    $('looks').append(button)
  }
  const featured = [
    'navy',
    'blue',
    'gold',
    'sky',
    'canvas',
    'paper',
    'text',
    'border',
    'primary',
    'secondary',
    'on-primary',
    'on-secondary',
  ]
  for (const k of [...featured, ...colors.filter((k) => !featured.includes(k))]) {
    const l = document.createElement('label'),
      input = document.createElement('input')
    input.type = 'color'
    input.setAttribute('aria-label', label(k))
    l.append(input, label(k), document.createElement('code'))
    input.oninput = () => {
      overrides[k] = input.value
      render()
    }
    editable[k] = input
    $(featured.includes(k) ? 'mainColors' : 'otherColors').append(l)
  }
  for (const [axis, values] of Object.entries(T.axes)) {
    const l = document.createElement('label'),
      s = document.createElement('select')
    l.className = 'pr-field'
    s.className = 'pr-input'
    for (const v of values) s.add(new Option(label(v), v))
    l.append(label(axis), s)
    $(axis === 'typography' ? 'type' : 'surfaces').append(l)
    selects[axis] = s
    s.onchange = () => {
      for (const k of {
        shape: ['radius', 'button-radius'],
        density: [
          'type-size',
          'button-size',
          'pad',
          'gap',
          'cluster-gap',
          'heading-size',
          'control-size',
        ],
        depth: ['depth'],
        surface: ['light', 'shade', 'highlight', 'shadow'],
      }[axis] || [])
        delete overrides[k]
      render()
    }
  }
  for (const [name, [min, max, unit]] of Object.entries(dials)) {
    const l = document.createElement('label'),
      input = document.createElement('input')
    l.className = 'pr-field'
    Object.assign(input, { type: 'range', min, max })
    input.oninput = () => {
      overrides[name] = input.value + unit
      render()
    }
    l.append(label(name), document.createElement('output'), input)
    $(name.endsWith('size') && name !== 'control-size' ? 'type' : 'dials').append(l)
    knobs[name] = input
  }
  $('reset').onclick = () => current === -1
    ? useWorkshop(workshop.preset, workshop.axes, workshop.tokens)
    : select(current)
  $('fresh').onclick = () => {
    try {
      history.replaceState(null, '', location.href.split('#')[0])
    } catch {
      // Local-file browsers can restrict URL changes.
      location.hash = ''
    }
    select(0)
    $('looks').firstElementChild.focus()
  }
  $('pin').onclick = () => {
    if (!compare) {
      compare = document.createElement('div')
      $('sheets').prepend(compare)
      preview(compare)
    }
    pinned = model()
    applyPreview(compare, pinned)
    $('remove').hidden = false
    $('pin').textContent = 'Replace pinned theme'
    render()
  }
  $('remove').onclick = () => {
    compare.remove()
    compare = null
    pinned = null
    $('fontPinned').remove()
    $('pin').textContent = 'Pin for comparison'
    $('remove').hidden = true
    render()
  }
  function save(name, data, type) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([data], { type }))
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    $('info').textContent = 'Saved ' + name + '.'
  }
  $('css').onclick = () => {
    const font = custom ? fontRule(custom, 'Draft') : ''
    save(
      'playroom-theme.css',
      font +
        '[data-playroom][data-paint="custom"] {\n  ' +
        sample.style.cssText.replaceAll('; ', ';\n  ') +
        '\n}\n',
      'text/css'
    )
  }
  $('json').onclick = () => {
    const m = model()
    m.edited = Object.keys(m.tokens).sort()
    m.tokens = complete(T.read(sample))
    delete m.options.bevel
    save('playroom.theme.json', JSON.stringify(m, null, 2), 'application/json')
  }
  $('open').onclick = () => $('file').click()
  async function verifyFont(data) {
    if (
      typeof data !== 'string' ||
      data.length > 2800000 ||
      !/^data:font\/woff2;base64,[a-z0-9+/]+=*$/i.test(data)
    )
      throw Error('Choose a WOFF2 file smaller than 2 MB.')
    await new FontFace('Trial', 'url("' + data + '")').load()
  }
  $('custom').onchange = async (e) => {
    const f = e.target.files[0]
    if (!f) return
    e.target.value = ''
    try {
      if (f.size > 2000000) throw Error()
      const buf = await f.arrayBuffer()
      const data =
        'data:font/woff2;base64,' +
        btoa(Array.from(new Uint8Array(buf), (b) => String.fromCharCode(b)).join(''))
      await verifyFont(data)
      custom = data
      render()
      $('info').textContent = f.name + ' is now the display font.'
    } catch {
      $('info').textContent = 'Choose a valid WOFF2 file up to 2 MB.'
    }
  }
  $('clearFont').onclick = () => {
    custom = ''
    render()
  }
  $('file').onchange = async (e) => {
    const f = e.target.files[0]
    if (!f) return
    e.target.value = ''
    try {
      if (f.size > 3000000) throw Error()
      const m = JSON.parse(await f.text())
      if (m.format !== 'playroom.theme' || m.revision !== 1 || !T.presets.includes(m.preset))
        throw Error()
      const test = document.createElement('div')
      T.configure(test, m.axes)
      if (
        [m.axes, m.tokens, m.options].some(
          (x) => !x || typeof x !== 'object' || Array.isArray(x)
        ) ||
        typeof m.font !== 'string'
      )
        throw Error()
      if (
        'edited' in m &&
        (!Array.isArray(m.edited) ||
          m.edited.some((k) => typeof k !== 'string' || !Object.hasOwn(m.tokens, k)))
      )
        throw Error()
      for (const [k, v] of Object.entries(m.tokens)) {
        if (typeof v !== 'string' || (colors.includes(k) && !/^#[a-f0-9]{6}$/i.test(v)))
          throw Error()
      }
      T.apply(test, m.preset, m.tokens)
      for (const [key, v] of Object.entries(m.options)) {
        if (!Object.hasOwn(dials, key) || T.dimensions.includes(key)) throw Error()
        const [min, max, unit] = dials[key]
        if (
          typeof v !== 'string' ||
          v !== parseInt(v) + unit ||
          parseInt(v) < min ||
          parseInt(v) > max
        )
          throw Error()
      }
      if (m.font) await verifyFont(m.font)
      const i = looks.findIndex((l) => l[0] === m.name && l[1] === m.preset)
      if (i >= 0) select(i)
      else if (m.name === label(m.preset) + ' workshop') useWorkshop(m.preset)
      else throw Error()
      for (const [k, v] of Object.entries(m.axes)) selects[k].value = v
      custom = m.font || ''
      overrides = {
        ...Object.fromEntries(
          Object.entries(m.tokens).filter(([k]) => !m.edited || m.edited.includes(k))
        ),
        ...m.options,
      }
      render()
      $('info').textContent = 'Opened ' + themeName + '.'
    } catch {
      $('info').textContent =
        'Cannot open this file. Choose a Playroom theme saved by Theme Studio.'
    }
  }
  const finder = Playroom.commands($('commands'), {
    run: (id) => {
      $(id).focus()
      $(id).click()
    },
  })
  $('quick').onclick = finder.open
  Playroom.splitPane($('desk'), { start: 36, min: 28, max: 52 })
  Playroom.tabs(document.querySelector('[role=tablist]'))
  function jumpTo(section, target) {
    $(target).focus({ preventScroll: true })
    $(section).scrollIntoView({ block: 'start' })
  }
  $('see').onclick = () => jumpTo('preview', 'chosen')
  $('paint').onclick = () => jumpTo('desk', 'see')
  select(0)
  if (location.hash.startsWith('#workshop?')) {
    const params = new URLSearchParams(location.hash.split('?')[1])
    const preset = params.get('preset')
    try {
      if (!T.presets.includes(preset)) throw Error()
      const axes = {}, tokens = {}
      for (const key of Object.keys(T.axes))
        if (params.has(key)) axes[key] = params.get(key)
      for (const key of colors) {
        const v = params.get('token-' + key)
        if (v !== null) tokens[key] = v
      }
      for (const key of ['radius', 'depth']) {
        const v = params.get('token-' + key)
        if (v === null) continue
        if (!/^\d+px$/.test(v) || parseInt(v) > dials[key][1]) throw Error()
        tokens[key] = v
      }
      const check = document.createElement('div')
      T.configure(check, axes)
      T.apply(check, preset, tokens)
      useWorkshop(preset, axes, tokens)
    } catch {
      $('sourceTheme').textContent = 'This workshop link is incomplete. Choose a paint set to start.'
    }
  }
})()
