// A bad recording should never prevent someone opening the drawing that owns it.
function validRehearsal(take) {
  const size = s => [s.width, s.height].every(n => Number.isInteger(n) && n > 0 && n <= 4096)
  const valid = step => {
    if (!step?.after || typeof step.label !== 'string') return false
    const { room, dialog, count, notice, earned } = step.after
    if (![room, dialog, notice, earned].every(s => typeof s === 'string') ||
        !Number.isInteger(count) || count < 0) return false
    switch (step.type) {
      case 'sign': return typeof step.key === 'string'
      case 'room': case 'directory': return typeof step.id === 'string'
      case 'close': case 'escape': return true
      case 'resize': return size(step)
      case 'dial': return Number.isFinite(step.value) && step.value >= 0 && step.value <= 100
      default: return false
    }
  }
  return take?.version === 1 && size(take) && Array.isArray(take.steps) &&
    take.steps.length > 0 && take.steps.every(valid)
}

function installRehearsal({read, render, saveFile, keep, editSign}) {
  const dialog = document.createElement('dialog')
  dialog.id = 'rehearsal'
  dialog.setAttribute('aria-labelledby', 'rehearsalTitle')
  dialog.innerHTML = `
    <header>
      <h2 id="rehearsalTitle">Rehearsal</h2>
      <strong id="rehearsalName"></strong>
      <button type="button" id="rehearsalClose">Back to editor</button>
    </header>
    <div class="take-grid">
      <div class="take-screen">
        <div class="row" role="group" aria-label="Visitor screen size">
          <button id="rehearsalWide">Wide</button>
          <button id="rehearsalPhone">Phone</button>
          <button id="rehearsalRotate">Rotate</button>
          <span id="rehearsalSize"></span>
          <button id="rehearsalInspect" aria-pressed="false">Show targets</button>
        </div>
        <div id="rehearsalStage">
          <iframe title="Interactive visitor recording" id="rehearsalFrame" sandbox="allow-scripts" allow="focus-without-user-activation *"></iframe>
        </div>
        <button id="traceJump" aria-controls="rehearsalTrace">See trace ↓</button>
        <div class="row take-motion" role="group" aria-label="Arrival animation">
          <button id="rehearsalMotion" disabled>Play motion</button>
          <input id="rehearsalScrub" type="range" min="0" max="100" value="0" disabled aria-label="Arrival animation position">
          <button id="rehearsalSlow" aria-pressed="false" title="Quarter speed for arrivals and replay">¼ speed</button>
        </div>
        <p id="rehearsalHint">Open a room or dialog to inspect its arrival animation.</p>
        <div class="take-stats" role="group" aria-label="Live diagnostics">
          <span>Focus <strong id="rehearsalFocus">—</strong></span>
          <span>Overflow <strong id="rehearsalOverflow">—</strong></span>
          <span>Found <strong id="rehearsalFound">0</strong></span>
        </div>
      </div>
      <div class="take-tape">
        <div class="row">
          <h3 id="rehearsalState"></h3>
          <button id="rehearsalReset">Start over</button>
        </div>
        <p id="rehearsalStatus" role="status"></p>
        <pr-picker class="trace-tabs" data-pr-link="view" role="group" aria-label="Inspect this visit">
          <button data-key="steps">Steps</button>
          <button data-key="connections">Connections</button>
          <button data-key="checks">Checks</button>
        </pr-picker>
        <ol id="rehearsalSteps" data-pr-panel="view" data-key="steps" aria-label="Recorded steps"></ol>
        <section id="rehearsalTrace" data-pr-panel="view" data-key="connections" aria-label="Connection trace" hidden></section>
        <section id="rehearsalChecks" data-pr-panel="view" data-key="checks" aria-label="Interaction checks" hidden></section>
        <div class="row">
          <button class="gold" id="rehearsalReplay">Replay</button>
          <button id="rehearsalCheck">Check both layouts</button>
        </div>
        <p id="rehearsalReport" role="status"></p>
        <button id="rehearsalFix" hidden></button>
        <div class="row take-save">
          <button id="rehearsalKeep">Keep rehearsal</button>
          <button id="rehearsalForget" hidden>Remove</button>
        </div>
        <small id="rehearsalStorage" role="status"></small>
        <div class="take-test" data-pr-panel="view" data-key="steps">
        <button id="rehearsalDownload">Download Playwright test</button>
        <details>
          <summary>Run your test</summary>
          Save your HTML export beside your test as <code>scene.html</code>, or set <code>PLAYROOM_URL</code> to your running Astro site. Run
          <code>npm install -D playwright</code>, <code>npx playwright install chromium</code> and <code>npx playwright test</code>.
        </details>
        </div>
      </div>
    </div>`
  document.body.append(dialog)
  const $ = id => dialog.querySelector('#rehearsal' + id)
  const frame = $('Frame'), stage = $('Stage')
  const wide = {width:1080, height:680}, phone = {width:390, height:830}
  const toggled = button => button.getAttribute('aria-pressed') === 'true'
  const speed = () => toggled($('Slow')) ? .25 : 1
  let session = 0, draft, size, initial, steps, mode, ready, timer, watchdog, paused, motion
  let run, cursor, checks, activeDialog, saved, kept, activeVariant, needsActivation
  const send = (type, data = {}) => frame.contentWindow.postMessage({type, session, ...data}, '*')
  const edit = (v, key) => {
    leave()
    editSign(v, key)
  }
  let stopAt, fixedSize
  const interaction = installInteractionCheck(dialog, send, edit,
    ({index, preset}) => replay(false, preset, index))
  const trace = installConnectionTrace(dialog, send, edit, interaction.toggle)
  const settings = () => send('settings', {inspect:toggled($('Inspect')), speed:speed()})
  function fit() {
    if (!size || !dialog.open) return
    const scale = Math.min(1, stage.clientWidth / size.width, stage.clientHeight / size.height)
    frame.style.transform = 'translate(-50%,-50%) scale(' + scale + ')'
  }
  new ResizeObserver(fit).observe(stage)
  function viewport(next) {
    size = {width:next.width, height:next.height}
    frame.width = next.width
    frame.height = next.height
    $('Size').textContent = next.width + ' × ' + next.height
    for (const [id, preset] of [['Wide',wide], ['Phone',phone]]) {
      $(id).setAttribute('aria-pressed', next.width === preset.width && next.height === preset.height)
    }
    fit()
  }
  function controls() {
    const recording = mode === 'record'
    const running = mode === 'replay' || mode === 'check'
    dialog.querySelector('#checkReplay').disabled = running || !ready
    dialog.dataset.mode = mode
    if (mode === 'saved') $('Hint').textContent = 'Choose Replay to follow your saved steps.'
    if (mode === 'done' && $('Motion').disabled) $('Hint').textContent = 'Choose Start over to record another visit.'
    $('State').textContent = recording ? 'Recording' : mode === 'saved' ? 'Saved visit' : running ? (paused ? 'Paused' : mode === 'check' ? 'Checking' : 'Replaying') : 'Finished'
    $('Replay').textContent = running ? (paused ? 'Resume' : 'Pause') : 'Replay'
    $('Replay').disabled = needsActivation || !steps.length
    $('Check').disabled = running || !steps.length
    $('Download').disabled = !steps.length
    $('Keep').disabled = running || kept || !steps.length
    $('Keep').textContent = kept ? 'Saved to draft' : saved ? 'Replace saved visit' : 'Keep rehearsal'
    $('Forget').hidden = !saved
    $('Forget').disabled = running
    for (const id of ['Wide', 'Phone', 'Rotate']) $(id).disabled = !recording || !ready
    // Inert would also suppress the real focus restoration we want to test.
    const interactive = needsActivation || (recording && ready)
    frame.style.pointerEvents = interactive ? '' : 'none'
    frame.tabIndex = interactive ? 0 : -1
  }
  function status(text) {
    $('Status').textContent = text
    controls()
  }
  function clear() {
    clearTimeout(timer)
    clearTimeout(watchdog)
  }
  function fail(reason) {
    clear()
    mode = 'done'
    $('Report').textContent = reason
    $('Report').className = 'failure'
    const entry = run?.[cursor]
    status(entry ? 'Stopped at step ' + (entry.index + 1) + ' · ' + $('Size').textContent : 'Preview stopped')
    if (entry?.step.type !== 'sign') return
    const { key, label } = entry.step
    const variant = [activeVariant, 'wide', 'tall'].find(v =>
      draft.project[v]?.layers.some(l => l.key === key && (l.type === 'control' || l.interactive)))
    if (!variant) {
      $('Report').textContent += ' Sign “' + label + '” (' + key + ') is missing from this draft.'
      return
    }
    $('Fix').hidden = false
    $('Fix').textContent = 'Review “' + label + '” · ' + variant
    $('Fix').onclick = () => {
      leave()
      editSign(variant, key)
    }
  }
  function setMotion({progress, running}) {
    motion = running
    const off = progress == null
    $('Motion').textContent = running ? 'Pause motion' : 'Play motion'
    $('Motion').disabled = $('Scrub').disabled = off
    $('Scrub').value = progress ?? 0
    $('Hint').textContent = off
      ? matchMedia('(prefers-reduced-motion:reduce)').matches ? 'Reduced motion is on. Arrivals are instant.' : 'Open a room or dialog to inspect its arrival animation.'
      : 'Drag to inspect the latest arrival, or play it again.'
  }
  function load(next) {
    clear()
    $('Fix').hidden = true
    $('Fix').onclick = null
    activeDialog = false
    activeVariant = null
    needsActivation = false
    ready = false
    setMotion({})
    viewport(next)
    controls()
    const screen = frame.getBoundingClientRect()
    const bounds = dialog.getBoundingClientRect()
    if (screen.bottom < bounds.top + 32 || screen.top > bounds.bottom - 32) {
      stage.scrollIntoView({block:'nearest'})
    }
    trace.reset(draft, mode === 'saved', mode === 'check' && checks.length === 1)
    interaction.reset(mode === 'check' && checks.length === 1)
    frame.srcdoc = render(draft.project, ++session)
    watchdog = setTimeout(() => fail('Preview did not start. Try again.'), 8000)
  }
  function start(restore = false) {
    stopAt = fixedSize = null
    kept = restore
    steps = restore ? structuredClone(saved.steps) : []
    checks = []
    mode = restore ? 'saved' : 'record'
    paused = false
    run = null
    $('Steps').replaceChildren()
    for (const step of steps) showStep(step)
    $('Steps').scrollTop = 0
    $('Report').textContent = ''
    $('Report').className = ''
    initial = restore ? {width:saved.width, height:saved.height} : size
    load(initial)
    storageNote()
    status(restore ? 'Replay your saved steps against the current drawing, or check both layouts.'
      : 'Open a sign, go back or rotate. Switch views to inspect each step.')
  }
  function storageNote(error) {
    $('Storage').classList.toggle('failure', !!error)
    $('Storage').textContent = error || (kept ? 'Saved with this draft on this device.'
      : saved ? 'The previous visit stays saved until you replace it.'
      : 'Keep these steps with this draft to replay them after editing.')
  }
  function store(take) {
    const error = keep(take)
    if (error) return storageNote(error)
    saved = take
    kept = !!take
    storageNote()
    controls()
    if (!take && mode === 'saved') start()
  }
  $('Keep').onclick = () => {
    if (saved && !confirm('Replace the visit saved with this draft?')) return
    store({version:1, ...initial, steps:structuredClone(steps)})
  }
  $('Forget').onclick = () => {
    if (confirm('Remove the saved rehearsal? Your drawing will stay as it is.')) store(null)
  }
  function resize({width, height}) {
    if (size.width === width && size.height === height) return
    const step = {type:'resize', width, height, label:width + ' × ' + height}
    if (!steps.length) initial = {width, height}
    viewport({width, height})
    if (steps.length) {
      ready = false
      controls()
      send('visit', {step})
    } else send('visit', {step:{...step, initial:true}})
  }
  function showStep(step) {
    const li = document.createElement('li')
    const type = {sign:'Sign', room:'Room', directory:'Directory', dial:'Slider', resize:'Resize', escape:'Dialog', close:'Dialog'}
    const name = document.createElement('strong')
    name.textContent = step.label
    li.append(name, ' · ' + type[step.type])
    if (step.keypress) {
      const key = document.createElement('kbd')
      key.textContent = step.keypress
      li.append(' ', key)
    } else if (step.method === 'pointer') li.append(' · Pointer')
    $('Steps').append(li)
  }
  function add(step, after) {
    steps.push({...step, after})
    showStep(step)
    if (kept) {
      kept = false
      storageNote()
    }
    $('Steps').scrollTop = $('Steps').scrollHeight
    status(steps.length + (steps.length === 1 ? ' step' : ' steps') + ' · Keep exploring, or replay from the start.')
  }
  function wait() {
    clearTimeout(timer)
    if (!paused && ready) timer = setTimeout(next, (mode === 'check' ? 120 : 720) / speed())
  }
  function next() {
    if (paused || !ready) return
    if (cursor >= run.length) {
      if (stopAt != null) {
        mode = 'done'
        status('At step ' + (stopAt + 1) + '. Replay the full visit to keep exploring.')
        return
      }
      if (mode === 'check') {
        checks.push(size.width + ' × ' + size.height + ' passed')
        $('Report').textContent = checks.join(' · ')
        if (checks.length === 1) return replay(true, phone)
      }
      mode = checks.length ? 'done' : 'record'
      status(checks.length ? 'Both layouts matched. Resize steps were skipped.' : 'Replay matched. Keep exploring to add steps.')
      return
    }
    const {step,index} = run[cursor]
    for (const li of $('Steps').children) li.removeAttribute('aria-current')
    const item = $('Steps').children[index]
    item.setAttribute('aria-current','step')
    $('Steps').scrollTop = item.offsetTop - 24
    status((mode === 'check' ? $('Size').textContent + ' · ' : '') + 'Step ' + (index + 1) + ' · ' + step.label)
    if (step.type === 'resize') viewport(step)
    ready = false
    send('visit', {step})
    watchdog = setTimeout(() => fail('No response from “' + step.label + '”.'), 5000)
  }
  function replay(check, preset, until) {
    stopAt = until
    fixedSize = preset
    if (!check || preset !== phone) {
      checks = []
      $('Report').textContent = ''
      $('Report').className = ''
    }
    mode = check ? 'check' : 'replay'
    run = steps.map((step, index) => ({step, index})).filter(({step, index}) =>
      (until == null || index <= until) && (!preset || step.type !== 'resize'))
    cursor = 0
    paused = false
    load(preset || initial)
    status(check ? 'Checking ' + $('Size').textContent + '…' : 'Starting at the drawing…')
  }
  function inspect(data) {
    $('Focus').textContent = data.focus || 'None'
    $('Overflow').textContent = data.overflow + ' px'
    $('Overflow').className = data.overflow ? 'failure' : ''
  }
  function receive(data) {
    clearTimeout(watchdog)
    ready = true
    inspect(data)
    activeDialog = !!data.after.dialog
    $('Found').textContent = data.after.count
    if (data.type === 'ready') settings()
    interaction.record(data, data.step && !data.step.initial ?
      (mode === 'record' ? steps.length : run?.[cursor]?.index) : null, fixedSize)
    if (!data.step || data.step.initial) trace.ready(data.variant)
    if (data.step && !data.step.initial) trace.record(data, mode === 'record' ? steps.length : run?.[cursor]?.index)
    if (mode === 'saved') return controls()
    if (mode === 'record') {
      if (data.step && !data.step.initial) add(data.step, data.after)
      if (data.problem) {
        $('Report').textContent = data.problem
        $('Report').className = 'failure'
      }
      controls()
      return
    }
    if (data.problem) return fail(data.problem)
    if (data.overflow > 0) return fail('Horizontal overflow of ' + data.overflow + ' px.')
    if (data.step) {
      if (!run[cursor]) return fail('Unexpected extra action. Start replay again.')
      const {step} = run[cursor]
      const different = ['room','dialog','earned','count','notice'].find(key => data.after[key] !== step.after[key])
      if (different) {
        const field = different === 'earned' ? 'discovery keys' : different
        const describe = value => value === '' ? 'none' : '“' + String(value).slice(0,100) + '”'
        return fail('Unexpected ' + field + ' after “' + step.label + '”. Expected ' +
          describe(step.after[different]) + ', got ' + describe(data.after[different]) + '.')
      }
      if (['escape','close'].includes(step.type) && !data.focus) return fail('Focus was lost when the dialog closed.')
      cursor++
    }
    wait()
  }
  addEventListener('message', event => {
    const data = event.data
    if (!dialog.open || event.source !== frame.contentWindow || data?.session !== session) return
    if (data.variant) activeVariant = data.variant
    if (data.type === 'motion') setMotion(data)
    if (data.type === 'inspect') inspect(data)
    if (mode === 'done') return
    if (data.type === 'needsActivation') {
      clear()
      needsActivation = true
      status('Choose Start replay inside the preview to enable keyboard focus.')
      frame.scrollIntoView({block:'nearest'})
      frame.focus({preventScroll:true})
    }
    if (data.type === 'activated' && needsActivation) {
      needsActivation = false
      ready = true
      controls()
      next()
    }
    if (data.type === 'ready' || data.type === 'result') receive(data)
    if (data.type === 'error') fail(data.message)
  })
  function pause(value) {
    paused = value
    if (paused) {
      clearTimeout(timer)
      if (motion) send('motion', {play:false})
    } else {
      if (+$('Scrub').value < 100) send('motion', {play:true})
      wait()
    }
    controls()
  }
  $('Wide').onclick = () => resize(wide)
  $('Phone').onclick = () => resize(phone)
  $('Rotate').onclick = () => resize({width:size.height, height:size.width})
  for (const id of ['Inspect', 'Slow']) $(id).onclick = () => {
    $(id).setAttribute('aria-pressed', !toggled($(id)))
    settings()
  }
  $('Motion').onclick = () => {
    if (motion && (mode === 'check' || mode === 'replay')) pause(true)
    else send('motion', {play:!motion})
  }
  $('Scrub').oninput = () => {
    if (mode === 'check' || mode === 'replay') pause(true)
    send('seek', {value:+$('Scrub').value})
  }
  $('Replay').onclick = () => mode === 'replay' || mode === 'check' ? pause(!paused) : replay(false)
  $('Check').onclick = () => replay(true, wide)
  $('Reset').onclick = () => start()
  $('Download').onclick = () => saveFile(window.rehearsalExport({
    ...initial, title:draft.project.title, project:draft.project, steps,
  }), draft.key + '.spec.mjs', 'text/javascript')
  $('Close').onclick = leave
  dialog.oncancel = event => {
    // Escape after scrubbing should close the preview dialog first.
    event.preventDefault()
    if (mode === 'record' && activeDialog) send('visit', {step:{type:'escape', label:'Escape'}})
    else leave()
  }
  function leave() {
    dialog.close()
    session++
    clear()
    frame.removeAttribute('srcdoc')
    steps = run = draft = saved = null
    $('Steps').replaceChildren()
    trace.close()
    interaction.reset(false)
    dialog.querySelector('.take-test details').open = false
  }
  return event => {
    // Safari leaves pointer-activated buttons unfocused. Set a reliable
    // return target before showModal snapshots the active element.
    event.currentTarget.focus({preventScroll:true})
    draft = read()
    $('Name').textContent = draft.project.title
    size = draft.variant === 'tall' || matchMedia('(max-width:640px)').matches ? phone : wide
    dialog.showModal()
    saved = validRehearsal(draft.rehearsal) ? draft.rehearsal : null
    start(!!saved)
    trace.show(event.currentTarget.id === 'traceConnections' ? 'connections' :
      event.currentTarget.id === 'checkInteraction' ? 'checks' : 'steps')
    if (draft.rehearsal && !saved) storageNote('Saved steps could not be read. Your drawing is intact.')
  }
}
