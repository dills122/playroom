// Serialized only into the rehearsal iframe. Use the same controls as a visitor
// so the layout engine, worlds, discovery state and focus handling stay real.
function rehearsalPlayer(session) {
  const $ = selector => document.querySelector(selector)
  const send = (type, data = {}) => parent.postMessage({session, type, ...data}, '*')
  const room = () => $('[data-pr-room]:not([hidden])')
  const modal = () => $('dialog[open]')
  const label = el => el?.getAttribute('aria-label') || el?.textContent.trim().slice(0, 64)
  let animation, speed = 1, tick
  function progress() {
    cancelAnimationFrame(tick)
    if (!animation) return
    const duration = animation.effect.getComputedTiming().endTime
    const running = animation.playState === 'running'
    send('motion', {running, progress:Math.round(100 * animation.currentTime / duration)})
    if (running) tick = requestAnimationFrame(progress)
  }
  function observeMotion() {
    const entries = document.getAnimations().filter(a => a.animationName === 'arrive')
    const entry = entries.find(a => a.effect.target === modal()) || entries.at(-1)
    if (entry && animation !== entry) {
      animation = entry
      animation.playbackRate = speed
      progress()
    } else if (!entry && animation && !animation.effect.target.getClientRects().length) {
      animation = null
      send('motion', {progress:null})
    }
  }
  function diagnostics() {
    const active = document.activeElement
    const focus = active === document.body ? '' : active?.type === 'range' ? $('label span').textContent : label(active)
    const surfaces = [document.documentElement, $('#map'), room(), modal(), $('#destination')].filter(Boolean)
    const overflow = Math.max(0, ...surfaces.map(el => el.scrollWidth - el.clientWidth))
    return {focus, overflow, width:innerWidth, height:innerHeight}
  }
  document.addEventListener('focusin', () => send('inspect', diagnostics()))
  function report(step) {
    // Normally wait for dialog cleanup and the ResizeObserver. A sandboxed
    // frame can lose rAF when a phone user scrolls to the controls below it.
    let sent = false
    const settle = () => {
      if (sent) return
      sent = true
      observeMotion()
      const after = {
        room:room()?.id || '',
        dialog:modal()?.id || '',
        count:parseInt($('output').textContent, 10) || 0,
        notice:$('#destination').hidden ? '' : $('#destination').textContent,
      }
      send(step ? 'result' : 'ready', {step, after, ...diagnostics()})
    }
    requestAnimationFrame(() => requestAnimationFrame(settle))
    setTimeout(settle, 150)
  }
  document.addEventListener('click', event => {
    const el = event.target.closest('button,a')
    if (!el) return
    const name = label(el)
    if (el.matches('#drawing [data-key]')) report({type:'sign', key:el.dataset.key, label:name})
    else if (el.hasAttribute('data-pr-close')) report({type:'close', label:'Close'})
    else if (el.hasAttribute('data-pr-go')) {
      const id = el.dataset.prGo
      report({type:el.closest('#map') ? 'directory' : 'room', id, label:id === 'home' ? 'Back to drawing' : name})
    }
  }, true)
  const dial = $('input[type="range"]')
  dial.addEventListener('change', () => report({
    type:'dial', value:+dial.value, label:$('label span').textContent + ' · ' + dial.value,
  }))
  // Native Escape dispatches cancel on the topmost dialog. Do not intercept
  // the visitor's key or replace the browser's default focus restoration.
  document.addEventListener('cancel', event => {
    if (event.target.matches('dialog')) report({type:'escape', label:'Escape'})
  }, true)
  function visit(step) {
    if (step.type === 'resize') return report(step)
    if (step.type === 'escape' && modal()) {
      if (modal().requestClose) return modal().requestClose()
      modal().close()
      return report(step)
    }
    const scope = step.type === 'directory' ? $('#map') : modal() || room()
    const el = step.type === 'sign' ? [...document.querySelectorAll('#drawing button[data-key]')].find(b => b.dataset.key === step.key)
      : step.type === 'close' ? modal()?.querySelector('[data-pr-close]')
      : step.type === 'dial' ? dial
      : [...scope.querySelectorAll('[data-pr-go]')].find(b => b.dataset.prGo === step.id)
    if (!el || el.disabled || !el.getClientRects().length || (modal() && !modal().contains(el))) {
      return send('error', {message:'Can’t reach “' + step.label + '” in this layout.'})
    }
    el.focus({preventScroll:true})
    if (el === dial) {
      dial.value = step.value
      dial.dispatchEvent(new Event('input', {bubbles:true}))
      dial.dispatchEvent(new Event('change', {bubbles:true}))
    } else el.click()
  }
  const style = document.createElement('style')
  style.textContent = `
    html.inspect #drawing button[data-key] {background:#f7be2880;box-shadow:inset 0 0 0 3px #0b376c}
    html.inspect :focus {outline:4px solid #e83260;outline-offset:-4px}
  `
  document.head.append(style)
  addEventListener('message', event => {
    const data = event.data
    if (event.source !== parent || data?.session !== session) return
    if (data.type === 'visit') visit(data.step)
    if (data.type === 'settings') {
      document.documentElement.classList.toggle('inspect', data.inspect)
      speed = data.speed
      if (animation) animation.playbackRate = speed
    }
    if (data.type === 'seek' && animation) {
      animation.pause()
      animation.currentTime = animation.effect.getComputedTiming().endTime * data.value / 100
      progress()
    }
    if (data.type === 'motion' && animation) {
      if (data.play) animation.play()
      else animation.pause()
      progress()
    }
  })
  document.fonts.ready.then(() => report())
}

function installRehearsal({read, render, saveFile}) {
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
        <ol id="rehearsalSteps" aria-label="Recorded steps"></ol>
        <div class="row">
          <button class="gold" id="rehearsalReplay">Replay</button>
          <button id="rehearsalCheck">Check both layouts</button>
        </div>
        <p id="rehearsalReport"></p>
        <button id="rehearsalDownload">Download Playwright test</button>
        <details>
          <summary>Run your test</summary>
          Save the matching HTML export beside your test as <code>scene.html</code>. In that folder, run
          <code>npm install -D playwright</code>, <code>npx playwright install chromium</code> and <code>npx playwright test</code>.
        </details>
        <small>Download before leaving. Closing Rehearsal clears your recording.</small>
      </div>
    </div>`
  document.body.append(dialog)
  const $ = id => dialog.querySelector('#rehearsal' + id)
  const frame = $('Frame'), stage = $('Stage')
  const wide = {width:1080, height:680}, phone = {width:390, height:830}
  const toggled = button => button.getAttribute('aria-pressed') === 'true'
  const speed = () => toggled($('Slow')) ? .25 : 1
  let session = 0, draft, size, initial, steps, mode, ready, timer, watchdog, paused, motion
  let run, cursor, checks, activeDialog
  const send = (type, data = {}) => frame.contentWindow.postMessage({type, session, ...data}, '*')
  const settings = () => send('settings', {inspect:toggled($('Inspect')), speed:speed()})
  function fit() {
    if (!size || !dialog.open) return
    const scale = Math.min(1, stage.clientWidth / size.width, stage.clientHeight / size.height)
    frame.style.transform = 'translate(-50%,-50%) scale(' + scale + ')'
  }
  new ResizeObserver(fit).observe(stage)
  function viewport(next) {
    size = next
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
    dialog.dataset.mode = mode
    $('State').textContent = recording ? 'Recording' : running ? (paused ? 'Paused' : mode === 'check' ? 'Checking' : 'Replaying') : 'Finished'
    $('Replay').textContent = running ? (paused ? 'Resume' : 'Pause') : 'Replay'
    $('Replay').disabled = !steps.length
    $('Check').disabled = running || !steps.length
    $('Download').disabled = !steps.length
    for (const id of ['Wide', 'Phone', 'Rotate']) $(id).disabled = !recording || !ready
    // Inert would also suppress the real focus restoration we want to test.
    frame.style.pointerEvents = recording && ready ? '' : 'none'
    frame.tabIndex = recording && ready ? 0 : -1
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
    status('Stopped at step ' + ((run?.[cursor]?.index ?? 0) + 1) + ' · ' + $('Size').textContent)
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
    activeDialog = false
    ready = false
    setMotion({})
    viewport(next)
    controls()
    const screen = frame.getBoundingClientRect()
    const bounds = dialog.getBoundingClientRect()
    if (screen.bottom < bounds.top + 32 || screen.top > bounds.bottom - 32) {
      stage.scrollIntoView({block:'nearest'})
    }
    frame.srcdoc = render(draft.project, ++session)
    watchdog = setTimeout(() => fail('Preview did not start. Try again.'), 8000)
  }
  function start() {
    steps = []
    checks = []
    mode = 'record'
    paused = false
    run = null
    $('Steps').replaceChildren()
    $('Report').textContent = ''
    $('Report').className = ''
    initial = size
    load(initial)
    status('Try the site. Open a sign, go back or rotate. Your steps appear here.')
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
  function add(step, after) {
    steps.push({...step, after})
    const li = document.createElement('li')
    const type = {sign:'Sign', room:'Room', directory:'Directory', dial:'Slider', resize:'Resize', escape:'Dialog', close:'Dialog'}
    const name = document.createElement('strong')
    name.textContent = step.label
    li.append(name, ' · ' + type[step.type])
    $('Steps').append(li)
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
  function replay(check, preset) {
    if (preset !== phone) {
      checks = []
      $('Report').textContent = ''
      $('Report').className = ''
    }
    mode = check ? 'check' : 'replay'
    run = steps.map((step, index) => ({step, index})).filter(({step}) => !check || step.type !== 'resize')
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
    if (mode === 'record') {
      if (data.step && !data.step.initial) add(data.step, data.after)
      controls()
      return
    }
    if (data.overflow > 0) return fail('Horizontal overflow of ' + data.overflow + ' px.')
    if (data.step) {
      const {step} = run[cursor]
      const different = Object.keys(step.after).find(key => data.after[key] !== step.after[key])
      if (different) return fail('Unexpected ' + different + ' after “' + step.label + '”.')
      if (['escape','close'].includes(step.type) && !data.focus) return fail('Focus was lost when the dialog closed.')
      cursor++
    }
    wait()
  }
  addEventListener('message', event => {
    const data = event.data
    if (!dialog.open || event.source !== frame.contentWindow || data?.session !== session) return
    if (data.type === 'motion') setMotion(data)
    if (data.type === 'inspect') inspect(data)
    if (mode === 'done') return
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
  $('Reset').onclick = start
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
    steps = run = draft = null
    $('Steps').replaceChildren()
    dialog.querySelector('details').open = false
  }
  return event => {
    // Safari leaves pointer-activated buttons unfocused. Set a reliable
    // return target before showModal snapshots the active element.
    event.currentTarget.focus({preventScroll:true})
    draft = read()
    $('Name').textContent = draft.project.title
    size = draft.variant === 'tall' || matchMedia('(max-width:640px)').matches ? phone : wide
    dialog.showModal()
    start()
  }
}
