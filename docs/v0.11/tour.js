;(() => {
  const $ = (id) => document.getElementById(id)
  const labGuide = { relative: { to: 'lab', side: 'below', gap: 14 } }
  const board = $('sky')
  const director = Playroom.direction(board, {
    partial: true,
    budget: 22,
    gap: 6,
    fluid: { from: 300, to: 610 },
    phone: {
      kind: 'free',
      ratio: 95,
      artSize: 28,
      ax: 50,
      ay: 22,
      boundary: 'oval',
      protect: 86,
      links: { lab: [22, 56], guide: labGuide, paint: [76, 54], demo: [76, 76] },
    },
    wide: {
      kind: 'free',
      ratio: 183,
      artSize: 30,
      ax: 50,
      ay: 50,
      boundary: 'oval',
      protect: 86,
      links: { lab: [15, 37], guide: labGuide, paint: [82, 25], demo: [82, 74] },
    },
  })
  const thread = Playroom.thread(board, {
    material: 'rope',
    sag: 20,
    items: ['guide', 'lab', 'paint', 'demo'].map((k) =>
      board.querySelector('[data-key="' + k + '"]')
    ),
  })
  function refresh() {
    const max = Math.min(610, $('bed').clientWidth)
    const fraction = (+$('width').value - 300) / 310
    const narrow = max < 360
    $('width').hidden = narrow
    document.querySelector('label[for="width"]').hidden = narrow
    document.querySelector('#tour p').textContent = narrow
      ? 'These are the same links as the wide layout. On this screen they sit below the moon. Try a larger window to move them.'
      : 'Drag the slider to change the sky from a phone layout to a wide one. The links glide between the two positions. The guide stays just below the lab.'
    const w = narrow ? Math.min(300, max) : Math.round(300 + fraction * (max - 300))
    board.style.width = w + 'px'
    $('size').textContent = w + ' px'
    const info = director.refresh()
    thread.refresh()
    $('readout').textContent = info.reason
      ? 'The links stack to stay readable.'
      : info.docked.length
        ? 'Crowded links moved below the picture.'
        : info.fluid === 1
          ? 'Wide layout. The links surround the moon.'
          : info.fluid === 0
            ? 'Phone layout. The links sit below the moon.'
            : Math.round(100 * info.fluid) + '% of the way from phone to wide.'
  }
  $('width').oninput = refresh
  let lastWidth
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width !== lastWidth) {
      lastWidth = entry.contentRect.width
      requestAnimationFrame(refresh)
    }
  }).observe($('bed'))
  refresh()
  document.fonts.ready.then(refresh)
  const demos = results.rows
  for (const demo of demos) $('site').add(new Option(demo.name, demo.key))
  function compare() {
    const site = demos[$('site').selectedIndex],
      width = $('screen').value
    document.querySelector('.pair').toggleAttribute('data-phone', width === '375')
    for (const id of ['before', 'after']) {
      $(id).src = site.key + '-' + id + '-' + width + '.webp'
      $(id).alt = site.name + ' ' + id + ' the rebuild at ' + width + ' px'
    }
    $('try').href = '../../' + site.path
    $('delta').textContent =
      'CSS ' +
      site.was +
      ' → ' +
      site.now +
      ' bytes · JavaScript ' +
      site.prev +
      ' → ' +
      site.js +
      ' bytes'
  }
  $('site').onchange = $('screen').onchange = compare
  compare()
  $('totals').textContent = results.summary
  $('gzip').textContent = results.transfer
})()
