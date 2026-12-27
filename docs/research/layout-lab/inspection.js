'use strict'
// Compare the same scene through the runtime at each measured size. The editor
// owns the draft and changes it only after the author accepts a proposal.
function sizeInspector({
  project,
  output,
  button,
  press,
  fitOptions,
  makePhone,
  diagram,
  livePairs,
  apply,
}) {
  const $ = (id) => document.getElementById(id)
  function stress(root) {
    for (const el of root.querySelectorAll('.pr-anchor')) {
      if ($('verbose').checked) el.append(' • Explore the complete collection')
      if ($('bigType').checked) el.style.fontSize = '30px'
    }
    if ($('noArt').checked) {
      const img = document.createElement('img')
      img.alt = 'Missing picture'
      root.querySelector('.pr-center').replaceChildren(img)
    }
    if ($('still').checked)
      for (const el of root.querySelectorAll('[data-motion]')) delete el.dataset.motion
  }
  // Run the public engine in the same HTML/CSS as the previews. A new sweep,
  // resize or dialog close cancels late image/font results from the old scene.
  let runId = 0,
    timeline = [],
    trial = null,
    proposal = null
  function invalidate() {
    runId++
    trial = proposal = null
    timeline = []
    $('timeline').hidden = true
    $('timelineShot').replaceChildren()
    $('heat').replaceChildren()
    $('findings').textContent = ''
    $('applyRepair').disabled = true
    $('testRepair').disabled = false
    $('testRepair').textContent = 'Preview fix'
    press($('testRepair'), false)
  }
  for (const name of ['verbose', 'bigType', 'noArt', 'still'])
    $(name).onchange = () => {
      invalidate()
      livePairs()
    }
  async function assess(scene, pairs, run) {
    const { markup, settings, css } = output(true, scene)
    const host = document.createElement('div')
    host.style.cssText = 'position:fixed;left:-20000px;top:0;visibility:hidden;pointer-events:none;'
    host.inert = true
    host.className = 'drawing-page'
    host.dataset.playroom = scene.palette
    host.innerHTML = markup
    const styles = document.createElement('style')
    styles.textContent = css
    $('publish').append(styles, host)
    const root = host.querySelector('nav')
    const directory = scene.directory
      ? Playroom.directory(
          root,
          host.querySelector('.pr-directory'),
          host.querySelector('[data-text-only]')
        )
      : null
    stress(root)
    try {
      await Promise.all(
        [...root.querySelectorAll('img[src]')].map((el) => el.decode().catch(() => {}))
      )
      await document.fonts.ready
      if (run !== runId) return []
      return pairs.map(([width, height]) => {
        host.style.width = width + 'px'
        host.style.setProperty('--pr-screen-height', height + 'px')
        const director = Playroom.direction(root, { ...settings, viewport: { width, height } })
        let screen, fit
        try {
          if (scene.fitScreen)
            screen = Playroom.fitScreen(host, {
              canvas: root,
              ...fitOptions(scene),
              change: (r) => (fit = r),
            })
          const info = director.report
          const buttons = [...root.querySelectorAll('.pr-anchor')]
          const target = Math.floor(
            Math.min(...buttons.map((el) => Math.min(el.offsetWidth, el.offsetHeight))) *
              Number(root.style.getPropertyValue('--pr-screen-scale') || 1)
          )
          const scroll = host.dataset.prFit === 'flow' || host.offsetHeight > height + 1
          const cropped =
            screen &&
            !scroll &&
            (root.getBoundingClientRect().width > width + 1 ||
              root.getBoundingClientRect().height > height + 1)
          const fault = !!(info.reason || cropped || target < 24)
          const warn = scroll || target < 44 || info.docked.length > 0
          const grade = fault ? 'bad' : warn ? 'warn' : 'good'
          const mode = info.reason
            ? 'List (' + info.reason + ')'
            : cropped
              ? 'Cropped'
              : info.docked.length
                ? info.docked.length + ' docked'
                : 'Spatial'
          const summary =
            width +
            ' × ' +
            height +
            ' · ' +
            info.variant +
            ' · ' +
            mode +
            ' · ' +
            target +
            ' px min' +
            (scroll ? ' · scroll' : '')
          const layoutKey = [info.variant, info.reason, ...info.docked, scroll].join('|')
          const score =
            (fault ? 100 : 0) + (scroll ? 30 : 0) + (target < 44 ? 15 : 0) + info.docked.length
          const rect = host.getBoundingClientRect()
          const region = (el) => {
            const r = el.getBoundingClientRect()
            return {
              x: r.x - rect.x,
              y: r.y - rect.y,
              w: r.width,
              h: r.height,
              dock: el.hasAttribute('data-docked'),
            }
          }
          const shot = {
            width,
            height: Math.max(height, rect.height, host.scrollHeight),
            dots: buttons.map(region),
            artBox: $('noArt').checked ? null : region(root.querySelector('.pr-center')),
          }
          return {
            width,
            height,
            info,
            target,
            scroll,
            fit,
            grade,
            summary,
            layoutKey,
            score,
            shot,
          }
        } finally {
          screen?.destroy()
          director.destroy()
        }
      })
    } finally {
      directory?.destroy()
      host.remove()
      styles.remove()
    }
  }
  function diagnose(row) {
    const state = project()
    const { info, scroll, target, fit } = row
    const label = (key) => state.links.find((b) => b.id === key)?.name || key
    const names = info.docked.map(label).join(', ')
    const trouble = info.diagnostics?.find((d) => d.code === 'overlap' || d.code === 'edge')
    if (info.reason === 'image')
      return 'The picture is unavailable. Links stay in reading order until it loads.'
    if (info.reason === 'width' && !state.phone)
      return 'There is no small-screen path. Try a phone artboard.'
    if (info.reason && trouble?.key)
      return (
        label(trouble.key) +
        (trouble.code === 'edge'
          ? ' reaches the edge. Try a smaller radius.'
          : ' overlaps ' + label(trouble.to || 'the artwork') + '. Try more room between signs.')
      )
    if (scroll) return 'The stage needs more height. Scrolling keeps the controls readable.'
    if (target < 44) return 'The smallest control is ' + target + ' px. Aim for at least 44 px.'
    if (names) return 'Moved below the picture to avoid overlap — ' + names + '.'
    if (info.fluid != null)
      return 'The path is ' + Math.round(info.fluid * 100) + '% of the way from phone to wide.'
    if (fit?.strategy === 'reflow' || fit?.strategy === 'reshape')
      return (
        'The stage fits after a change in ' +
        (fit.strategy === 'reflow' ? 'width' : 'proportions') +
        '.'
      )
    return row.grade === 'good'
      ? 'All controls fit in the picture.'
      : 'Check the selected artboard in the editor.'
  }
  function inspectSize(index) {
    const row = timeline[index]
    if (!row) return
    runId++
    trial = proposal = null
    $('scrub').value = index
    $('scrubValue').textContent = row.summary
    $('scrub').setAttribute('aria-valuetext', row.summary)
    $('timelineShot').replaceChildren(diagram(row.shot))
    $('diagnosis').textContent = diagnose(row)
    $('repair').hidden = !row.score || row.info.reason === 'image'
    $('applyRepair').disabled = true
    $('testRepair').disabled = false
    $('testRepair').textContent = 'Preview fix'
    press($('testRepair'), false)
    for (const holder of [$('heat'), $('track')])
      [...holder.children].forEach((el, i) => el.toggleAttribute('data-active', index === i))
    $('simulate').value = row.width
    $('simulateHeight').value = row.height
    livePairs()
  }
  $('scrub').oninput = () => inspectSize(+$('scrub').value)
  async function measureSizes(pairs, selectedIndex) {
    invalidate()
    livePairs()
    const run = runId
    $('findings').textContent = 'Checking the composition…'
    const rows = await assess(project(), pairs, run)
    if (run !== runId) return
    timeline = rows
    $('timeline').hidden = false
    $('scrub').max = rows.length - 1
    $('track').replaceChildren()
    let changes = 0
    rows.forEach((r, i) => {
      const entry = button($('heat'), r.summary, '')
      entry.dataset.grade = r.grade
      entry.onclick = () => {
        inspectSize(i)
        $('timeline').scrollIntoView({ block: 'end' })
      }
      const tick = document.createElement('i')
      tick.dataset.grade = r.grade
      if (i && r.layoutKey !== rows[i - 1].layoutKey) {
        tick.className = 'transition'
        changes++
      }
      $('track').append(tick)
    })
    const trouble = rows.filter((r) => r.grade === 'bad').length
    const warnings = rows.filter((r) => r.grade === 'warn').length
    const sweep = rows.every((r) => r.width === rows[0].width || r.height === rows[0].height)
    $('findings').textContent =
      rows.length +
      ' sizes · ' +
      trouble +
      ' need review · ' +
      warnings +
      ' with docking, scrolling or targets below 44 px.' +
      (sweep ? ' Layout changes between samples — ' + changes + '.' : '')
    inspectSize(
      selectedIndex ??
        Math.max(
          0,
          rows.findIndex((r) => r.grade !== 'good')
        )
    )
  }
  $('testRepair').onclick = async () => {
    const index = +$('scrub').value
    if (trial) return inspectSize(index)
    const row = timeline[index]
    const run = ++runId
    $('testRepair').disabled = true
    $('diagnosis').textContent = 'Testing changes at this size…'
    const state = project()
    const fixes = []
    if (!state.phone && row.info.reason === 'width')
      fixes.push(['Add a phone artboard', { phone: makePhone() }])
    if (
      !state.smart ||
      !state.fitScreen ||
      !['contain', 'adaptive'].includes(state.fitMode || 'contain')
    )
      fixes.push(['Use smart fitting', { smart: true, fitScreen: true, fitMode: 'contain' }])
    if (!state.partial) fixes.push(['Dock only crowded signs', { partial: true }])
    if (state.budget < 64) fixes.push(['Allow up to 64 px of motion', { budget: 64 }])
    if (state.gap > 4) fixes.push(['Use 4 px clearance', { gap: 4 }])
    const board = row.info.compact && state.phone ? 'phone' : 'wide'
    const layout = state[board]
    if (!layout.wrapEarly)
      fixes.push([
        'Wrap long labels earlier on ' + board,
        { [board]: { ...layout, wrapEarly: true } },
      ])
    let best = row
    for (const [name, patch] of fixes) {
      const sample = { ...state, ...patch }
      const [after] = await assess(sample, [[row.width, row.height]], run)
      if (run !== runId) return
      if (
        after.score < best.score &&
        after.target >= Math.min(row.target, 44) &&
        !(row.grade !== 'bad' && after.grade === 'bad')
      ) {
        proposal = { name, patch }
        best = after
      }
    }
    $('testRepair').disabled = false
    if (!proposal) {
      $('diagnosis').textContent = 'No tested change improves this size. ' + diagnose(row)
      return
    }
    const sample = { ...state, ...proposal.patch }
    $('testRepair').disabled = true
    $('diagnosis').textContent = 'Checking the proposed change at all sampled sizes…'
    const results = await assess(
      sample,
      timeline.map((r) => [r.width, r.height]),
      run
    )
    if (run !== runId) return
    $('testRepair').disabled = false
    const worse = results.filter((r, i) => r.score > timeline[i].score)
    if (worse.length) {
      $('diagnosis').textContent =
        proposal.name +
        ' helps here but worsens ' +
        worse.length +
        ' other sizes. Try a dedicated artboard for this range.'
      proposal = null
      return
    }
    trial = sample
    $('timelineShot').replaceChildren(diagram(best.shot))
    $('diagnosis').textContent =
      proposal.name +
      '. Preview only · ' +
      best.summary +
      '. This improves ' +
      results.filter((r, i) => r.score < timeline[i].score).length +
      ' of ' +
      timeline.length +
      ' sampled sizes.'
    $('applyRepair').disabled = false
    $('testRepair').textContent = 'Restore preview'
    press($('testRepair'), true)
    livePairs()
  }
  $('applyRepair').onclick = () => {
    if (!proposal) return
    apply(proposal.patch)
    const pairs = timeline.map((r) => [r.width, r.height])
    $('format').onchange()
    measureSizes(pairs, +$('scrub').value)
    $('confirm').textContent = 'Applied. Use Undo in the editor to restore the earlier draft.'
  }
  $('sizesTest').onclick = () =>
    measureSizes([
      [320, 568],
      [375, 667],
      [390, 844],
      [480, 640],
      [640, 360],
      [844, 390],
      [768, 1024],
      [800, 600],
      [1024, 768],
      [1280, 720],
    ])
  $('sweep').onclick = () =>
    measureSizes(Array.from({ length: 31 }, (_, i) => [320 + 32 * i, +$('simulateHeight').value]))
  $('heights').onclick = () =>
    measureSizes(Array.from({ length: 20 }, (_, i) => [+$('simulate').value, 320 + 40 * i]))

  return {
    invalidate,
    stress,
    get trial() {
      return trial
    },
  }
}
