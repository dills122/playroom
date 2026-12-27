'use strict'
// The editor and exporter both use these measured decorations. Only numeric,
// allow-listed CSS, trusted artwork and validated raster images enter the markup.
function signSymbols({ scene, current, remember, sync, message, readImage, verifyImage }) {
  const $ = (id) => document.getElementById(id)
  const frames = { pill: '999px', badge: '12px', ticket: '4px 14px', leaf: '4px 26px' }
  const motifs = {
    none: '',
    star:
      '<path fill="#ffda40" d="m18 2 5 10 11 1-8 8 2 12-10-6-10 6 2-12-8-8 11-1z"/>' +
      '<path d="M15 17v2m6-2v2"/><path d="M16 22q2 3 4 0" fill="none"/>',
    moon:
      '<path d="M26 3a15 15 0 1 0 7 24A15 15 0 0 1 26 3Z" fill="#ffe888"/>' +
      '<path fill="#ff899f" d="m28 7 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>',
    leaf:
      '<path d="M31 4C13 3 1 13 9 28c14 7 23-6 22-24Z" fill="#8ae476"/>' +
      '<path d="M4 33 24 12M13 24l1-9m2 6h8" fill="none"/>',
    bolt:
      '<path fill="#ffe362" d="M18 2h13L20 15h10L8 34l5-14H4Z"/>' +
      '<path fill="none" d="m18 7-6 9" stroke="#fff"/>',
  }
  const byId = (id, data = scene()) => data.symbols?.find((s) => s.id === id)
  const look = (link, data = scene()) => byId(link.symbol, data)?.look || link.localLook
  function valid(style) {
    return (
      style &&
      Object.hasOwn(frames, style.frame) &&
      Object.hasOwn(motifs, style.icon) &&
      typeof style.frame === 'string' &&
      typeof style.icon === 'string' &&
      typeof style.face === 'string' &&
      /^#[a-f0-9]{6}$/i.test(style.face) &&
      Number.isInteger(style.scale) &&
      style.scale >= 14 &&
      style.scale <= 28 &&
      (style.image === undefined ||
        (typeof style.image === 'string' &&
          style.image.length <= 335000 &&
          /^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(style.image)))
    )
  }
  function validate(data, check) {
    const symbols = data.symbols ?? []
    check(Array.isArray(symbols) && symbols.length <= 12)
    check(new Set(symbols.map((s) => s.id)).size === symbols.length)
    for (const s of symbols)
      check(
        typeof s.id === 'string' &&
          /^badge\d+$/.test(s.id) &&
          typeof s.name === 'string' &&
          s.name.trim() &&
          s.name.length <= 36 &&
          valid(s.look)
      )
    for (const link of data.links) {
      if (link.symbol !== undefined) check(byId(link.symbol, data) && !link.localLook)
      if (link.localLook !== undefined) check(valid(link.localLook))
      if (data.orbSize) check(!link.localLook && !link.symbol)
    }
  }
  async function verify(data) {
    const styles = [
      ...(data.symbols || []).map((s) => s.look),
      ...data.links.map((l) => l.localLook),
    ]
    for (const src of new Set(styles.map((s) => s?.image).filter(Boolean))) await verifyImage(src)
  }
  function renderLook(style) {
    if (!style) return { tokens: {}, picture: '' }
    const { frame, icon, face, scale, image } = style
    const [r, g, b] = face
      .slice(1)
      .match(/../g)
      .map((pair) => {
        const c = parseInt(pair, 16) / 255
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      })
    const light = 0.2126 * r + 0.7152 * g + 0.0722 * b
    const tokens = {
      '--pr-primary': face,
      '--pr-on-primary': light > 0.18 ? '#0c0716' : '#ffffff',
      '--pr-button-radius': frames[frame],
      '--pr-button-size': scale + 'px',
      '--pr-brown': '#24143b',
      '--pr-light': light > 0.18 ? '26%' : '2%',
      '--pr-shade': light > 0.18 ? '6%' : '0%',
    }
    const dimensions =
      'aria-hidden="true" style="width:1.26em;height:1.26em;flex:none;object-fit:contain;pointer-events:none"'
    const picture = image
      ? '<img alt="" ' + dimensions + ' src="' + image + '">'
      : icon === 'none'
      ? ''
      : '<svg ' +
        dimensions +
        ' viewBox="0 0 36 36" stroke="#271747" ' +
        'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        motifs[icon] +
        '</svg>'
    return { tokens, picture }
  }
  const drawn = new WeakMap()
  function paint(el, link, label) {
    const { tokens, picture } = renderLook(look(link))
    const prior = drawn.get(el)
    if (prior?.label !== label || prior?.picture !== picture) {
      el.textContent = label
      if (picture) el.insertAdjacentHTML('afterbegin', picture)
    }
    for (const key of Object.keys(prior?.tokens || {}))
      if (!(key in tokens)) el.style.removeProperty(key)
    for (const [key, value] of Object.entries(tokens))
      if (value !== prior?.tokens[key]) el.style.setProperty(key, value)
    drawn.set(el, { tokens, picture, label })
  }
  function exported(link, state) {
    const { tokens, picture } = renderLook(look(link, state))
    const css = Object.entries(tokens)
      .map(([k, v]) => k + ':' + v)
      .join(';')
    return { attrs: css ? ' style="' + css + '"' : '', picture }
  }
  function update() {
    const state = scene()
    $('stamps').hidden = !!state.orbSize
    if (state.orbSize) return
    const s = byId(current().symbol)
    const style = look(current())
    const list = state.symbols || []
    $('symbolPick').replaceChildren(
      new Option('Default sign', ''),
      ...(current().localLook ? [new Option('Detached copy', 'local')] : []),
      ...list.map((b) => new Option(b.name, b.id))
    )
    $('symbolPick').value = s?.id || (style ? 'local' : '')
    $('symbolCreate').disabled = list.length >= 12
    $('symbolDetach').hidden = !s
    $('symbolControls').hidden = !style
    if (!style) return
    $('symbolApply').hidden = $('symbolNameField').hidden = $('symbolRemove').hidden = !s
    const n = state.links.filter((l) => l.symbol === s?.id).length
    $('symbolUsage').textContent = s
      ? 'Edits update ' + n + (n === 1 ? ' sign.' : ' signs.')
      : 'Edits affect this sign only. Create a symbol to reuse it.'
    $('symbolName').value = s?.name || ''
    $('symbolFrame').value = style.frame
    const pick = $('symbolIcon')
    if (pick.lastElementChild.value === 'own') pick.lastElementChild.remove()
    if (style.image) pick.add(new Option('My picture', 'own'))
    pick.value = style.image ? 'own' : style.icon
    $('symbolFace').value = style.face
    $('symbolScale').value = style.scale
    preview()
  }
  function preview() {
    paint($('stampExample'), current(), current().name || 'Untitled')
  }
  function assign(link, id) {
    delete link.localLook
    if (id) link.symbol = id
    else delete link.symbol
  }
  $('symbolCreate').onclick = () => {
    remember()
    const items = (scene().symbols ||= [])
    const style = structuredClone(
      look(current()) || {
        frame: 'pill',
        icon: 'star',
        face: '#ffdf62',
        scale: 20,
      }
    )
    let i = 1
    while (byId('badge' + i)) i++
    const id = 'badge' + i
    items.push({ id, name: 'Sign ' + i, look: style })
    assign(current(), id)
    sync()
    $('symbolName').focus()
    $('symbolName').select()
  }
  $('symbolPick').onchange = () => {
    remember()
    assign(current(), $('symbolPick').value)
    sync()
  }
  $('symbolDetach').onclick = () => {
    remember()
    current().localLook = structuredClone(look(current()))
    delete current().symbol
    sync()
  }
  $('symbolApply').onclick = () => {
    remember()
    for (const link of scene().links) assign(link, current().symbol)
    sync()
  }
  $('symbolRemove').onclick = () => {
    remember()
    const id = current().symbol
    for (const link of scene().links) if (link.symbol === id) assign(link, '')
    scene().symbols = scene().symbols.filter((s) => s.id !== id)
    sync()
    message('Removed the symbol. Undo restores it on every sign.')
  }
  $('symbolName').onchange = () => {
    const value = $('symbolName').value.trim()
    if (value) {
      remember()
      byId(current().symbol).name = value
    }
    update()
  }
  for (const key of ['Frame', 'Face', 'Icon', 'Scale']) {
    const el = $('symbol' + key)
    el.onchange = () => {
      if (!el.checkValidity() || !el.value) return update()
      remember()
      const style = look(current())
      if (key === 'Icon') delete style.image
      style[key.toLowerCase()] = key === 'Scale' ? +el.value : el.value
      sync()
    }
  }
  $('symbolUpload').onchange = async (event) => {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    const style = look(current())
    try {
      if (file.size > 250000) throw Error()
      const image = await readImage(file)
      await verifyImage(image)
      if (style !== look(current())) return
      remember()
      style.image = image
      sync()
    } catch {
      message('Choose a PNG, JPEG or WebP up to 250 KB for this symbol.', true)
    }
  }
  return { validate, verify, paint, update, exported, preview }
}
