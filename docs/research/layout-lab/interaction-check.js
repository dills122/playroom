// The sampler is serialized into the rehearsal only. Work in visitor CSS pixels,
// before the editor scales its iframe down to fit the desk.
function sampleInteraction(report) {
  const board = document.getElementById('drawing')
  const modal = document.querySelector('dialog[open]')
  if (modal || !board.getClientRects().length || !report) return null
  const frame = board.getBoundingClientRect()
  const scale = frame.width / report.width
  const buttons = new Map(Array.from(board.querySelectorAll('.pr-hit'), b => [b.dataset.key, b]))
  const rows = report.controls.map(c => {
    const button = buttons.get(c.key)
    const row = {key:c.key, label:c.label || c.key, reported:c.targetSize * scale}
    if (!button?.getClientRects().length || getComputedStyle(button).visibility !== 'visible')
      return {...row, missing:true}
    const box = button.getBoundingClientRect()
    const disabled = button.matches(':disabled') || !!button.closest('[inert]')
    row.tab = !disabled && button.tabIndex >= 0 ? button.tabIndex : -1
    row.disabled = disabled
    if (report.fallback) {
      // List rows have independent layout. The drawing's prediction is why
      // Playroom switched to a list, not an expected size for a list button.
      row.size = Math.min(box.width, box.height)
      return row
    }
    // An axis-aligned bounding box exaggerates the size of a tilted control.
    // Multiply the actual CSS transforms of the face, layer and drawing.
    let matrix = new DOMMatrix()
    for (let node = button; node !== board; node = node.parentElement) {
      const transform = getComputedStyle(node).transform
      if (transform !== 'none') matrix = new DOMMatrix(transform).multiply(matrix)
    }
    const css = getComputedStyle(button)
    row.size = Math.min(parseFloat(css.width) * Math.hypot(matrix.a,matrix.b),
                        parseFloat(css.height) * Math.hypot(matrix.c,matrix.d))
    row.offset = Math.hypot(box.left + box.width/2 - frame.left - c.center.x * scale,
                            box.top + box.height/2 - frame.top - c.center.y * scale)
    return row
  })
  // Positive tabindex entries precede natural order. Stable sort keeps DOM order for ties.
  const byKey = new Map(rows.map(row => [row.key, row]))
  const tabs = Array.from(buttons.keys(), key => byKey.get(key)).filter(r => r?.tab >= 0)
    .sort((a,b) => (a.tab || Infinity) - (b.tab || Infinity))
  return {rows, first:tabs[0]?.key, count:tabs.length, list:report.fallback, variant:report.variant}
}

function installInteractionCheck(dialog, send, edit, replayTo) {
  const panel = dialog.querySelector('#rehearsalChecks')
  panel.innerHTML = `
    <label for="checkVisit">Inspect a step</label>
    <select id="checkVisit"></select>
    <div class="check-sheet">
      <strong id="checkVerdict" role="status"></strong>
      <p id="checkAdvice"></p>
      <dl>
        <div><dt>Measured minimum</dt><dd id="checkActual"></dd></div>
        <div><dt>Drawing estimate</dt><dd id="checkEstimate"></dd></div>
        <div><dt>First Tab stop</dt><dd id="checkEntry"></dd></div>
        <div><dt>Alignment error</dt><dd id="checkDrift"></dd></div>
      </dl>
      <p id="checkHint">Early frame → settled frame. Target floor 44 px.</p>
    </div>
    <div class="row"><button id="checkPoint">Show sign</button><button id="checkEdit">Edit sign</button>
      <button id="checkReplay">Replay to step</button></div>
    <button id="checkBack">Back to preview ↑</button>`
  const $ = name => panel.querySelector('#check' + name)
  const visit = $('Visit')
  const px = n => Number.isFinite(n) ? Number(n.toFixed(1)) + ' px' : '—'
  const smallest = (rows, field) => rows.reduce((best, r) =>
    Number.isFinite(r[field]) && (!best || r[field] < best[field]) ? r : best, null)
  const largest = rows => rows.reduce((best, r) => (r.offset || 0) > (best?.offset ?? -1) ? r : best, null)
  let records = [], highlighted, target, variant, count = 0
  function point(value) {
    highlighted = value && !!target
    $('Point').setAttribute('aria-pressed', String(highlighted))
    $('Point').textContent = highlighted ? 'Hide sign' : 'Show sign'
    send('point', {key:highlighted ? target.key : null})
  }
  function show() {
    point(false)
    const record = records[visit.selectedIndex]
    const data = record?.settled
    const first = record?.early
    const rows = data?.rows || []
    const small = smallest(rows, 'size')
    const predicted = smallest(rows, 'reported')
    const firstTab = rows.find(r => r.key === data.first)
    const start = largest(first?.rows || [])
    const end = largest(rows)
    const different = !data?.list && rows.find(r => Math.abs(r.size - r.reported) > 1)
    const absent = rows.find(r => r.missing)
    const earlyError = start?.offset > 1
    const lateError = end?.offset > 1
    const smallHit = small?.size < 43.99
    const hasChoice = rows.some(r => !r.disabled)
    const noEntry = hasChoice && !firstTab
    const issue = absent || noEntry || lateError || earlyError || different || smallHit
    target = absent || (noEntry && rows.find(r => !r.disabled)) || (lateError && end) ||
      (earlyError && start) || different || small
    variant = target === start ? first?.variant : data?.variant
    const name = target ? '“' + target.label + '”' : ''
    $('Verdict').textContent = !record ? 'Measuring…' : !data ? 'Drawing out of view' :
      issue ? 'Needs attention' : !hasChoice ? 'No enabled signs' :
      data.list ? 'List fallback active' : 'Targets aligned'
    panel.classList.toggle('has-issue', !!issue)
    $('Advice').textContent = !record ? 'Wait for the drawing to load.' :
      !data ? 'Return to the drawing to check its controls.' :
      absent ? name + ' is missing from the drawing.' :
      noEntry ? 'Tab skips every enabled sign. Restore a keyboard entry point.' :
      lateError ? name + ' is off its intended center. Check its layer position.' :
      earlyError ? name + ' started off center. Check when its parent is sized.' :
      different ? name + ' measures ' + px(target.size) + ' instead of ' + px(target.reported) + '.' :
      smallHit ? 'Enlarge ' + name + ' or add hit padding to reach 44 px.' :
      !small ? 'Add a control to measure it here.' :
      data.list ? 'The visitor sees list buttons. The estimate is for the original drawing.' :
      name + ' is the smallest sign. ' + data.count + (data.count === 1 ? ' Tab stop.' : ' Tab stops.')
    $('Actual').textContent = px(small?.size)
    $('Estimate').textContent = px(predicted?.reported)
    $('Entry').textContent = firstTab?.label || (data ? 'None' : '—')
    $('Drift').textContent = !data || data.list ? '—' : px(start?.offset) + ' → ' + px(end?.offset)
    $('Point').disabled = !target || visit.selectedIndex !== records.length - 1 || !!absent
    $('Edit').disabled = !target
    $('Replay').hidden = record?.index == null
    if (record) {
      count += Number(!!issue) - Number(!!record.issue)
      record.issue = !!issue
      visit.selectedOptions[0].textContent = (issue ? '⚠ ' : '') + record.title
    }
    dialog.querySelector('[data-key="checks"]').textContent = count ? 'Checks (' + count + ')' : 'Checks'
  }
  visit.onchange = show
  $('Point').onclick = () => point(!highlighted)
  $('Edit').onclick = () => { if (target) edit(variant, target.key) }
  $('Replay').onclick = () => replayTo(records[visit.selectedIndex])
  $('Back').onclick = () => dialog.querySelector('#rehearsalClose').focus()
  return {
    reset(keep) {
      if (!keep) { records = []; count = 0; visit.replaceChildren() }
      show()
    },
    record(data, index, preset) {
      // Before the first action, changing the viewport replaces the starting
      // size of the recording. Only that last size can be replayed.
      if (data.step?.initial) {
        records = []
        count = 0
        visit.replaceChildren()
      }
      const title = data.variant + ' · ' + (index == null ? 'Start' : (index+1) + '. ' + data.step.label)
      records.push({title, index, preset, ...data.interaction})
      visit.add(new Option(title, String(records.length-1)))
      visit.selectedIndex = records.length-1
      show()
    },
    toggle(on) {
      dialog.toggleAttribute('data-checking', on)
      if (!on) point(false)
    },
  }
}
