// Serialized only into the rehearsal iframe. Use the same controls as a visitor
// so the layout engine, worlds, discovery state and focus handling stay real.
function rehearsalPlayer(session, sample, readLayout) {
  const $ = selector => document.querySelector(selector)
  const send = (type, data = {}) => parent.postMessage({
    session, type, variant:$('#drawing').dataset.prVariant, ...data,
  }, '*')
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
    const surfaces = [document.documentElement, directory, room(), modal(), $('#destination')].filter(Boolean)
    const overflow = Math.max(0, ...surfaces.map(el => el.scrollWidth - el.clientWidth))
    return {focus, overflow, width:innerWidth, height:innerHeight}
  }
  document.addEventListener('focusin', () => send('inspect', diagnostics()))
  const dial = $('input[type="range"]')
  const directory = $('[data-pr-directory]')
  const visible = el => el?.isConnected && !el.disabled && el.getClientRects().length
  let pending, opener, keypress
  function checkReturn() {
    const active = document.activeElement
    if (!opener) return 'No dialog opener was recorded for focus return.'
    // A responsive drawing can replace or hide the original sign. In that case
    // Worlds can restore its replacement, the selected sign or a directory item.
    if (visible(opener)) {
      if (active === opener) return
    } else if (visible(active)) {
      const key = opener.dataset.key
      const replacement = [...document.querySelectorAll('#drawing button[data-key]')]
        .find(el => el.dataset.key === key && visible(el))
      if (replacement ? active === replacement : active.matches('#drawing [aria-pressed="true"]')) return
      const id = opener.dataset.destination || opener.dataset.prGo
      if (id && directory?.contains(active) && active.dataset.prGo === id) return
    }
    return 'Expected focus to return to “' + label(opener) + '” after closing the dialog.'
  }
  // Keep trace-only evidence in the sandbox and in memory. A saved rehearsal
  // remains a sequence of inputs and assertions, independent of its last run.
  let visits = []
  document.addEventListener('pr:visit', ({detail}) => {
    visits.push({id:detail.id, first:detail.first, discovery:detail.action?.discovery})
  })
  function report(step, trigger) {
    // Settle after layout and native dialog cleanup, or immediately before the
    // next action mutates the page. An open and an Escape can share one frame.
    pending?.()
    visits = []
    const before = {
      room: room()?.id, dialog: modal()?.id, focus: diagnostics().focus,
      count: parseInt($('output').textContent, 10) || 0,
    }
    const closing = step?.type === 'close' || step?.type === 'escape' ? modal() : null
    let frame, early
    const measure = () => sample(readLayout())
    const afterLayout = () => {
      frame = requestAnimationFrame(() => {
        early = measure()
        // On first load sample before the font swap and wait for fonts before
        // declaring the drawing settled. The watchdog still covers a hidden frame.
        if (step) frame = requestAnimationFrame(settle)
        else document.fonts.ready.then(() => {
          if (pending === settle) frame = requestAnimationFrame(settle)
        })
      })
    }
    const settle = () => {
      if (pending !== settle) return
      pending = null
      closing?.removeEventListener('close', afterLayout)
      clearTimeout(timeout)
      cancelAnimationFrame(frame)
      // Settle the drawing for a new size, or one it missed while a room hid it,
      // before naming its layout.
      if (!step || step.type === 'resize' || step.id === 'home')
        document.dispatchEvent(new Event('lab:fit'))
      observeMotion()
      const after = {
        room:room()?.id || '',
        dialog:modal()?.id || '',
        count:parseInt($('output').textContent, 10) || 0,
        earned:$('output').dataset.prFound || '',
        notice:$('#destination').hidden ? '' : $('#destination').textContent,
      }
      let problem
      if (closing) {
        problem = checkReturn()
        opener = null
      } else if (trigger && after.dialog) opener = trigger
      send(step ? 'result' : 'ready', {step, after, problem, ...diagnostics(),
        interaction: {early, settled:measure()},
        trace: { before, visits, selected: $('#drawing [aria-pressed="true"]')?.dataset.key },
      })
    }
    pending = settle
    // Worlds restores a missing opener on close, which can arrive after paint.
    if (closing) closing.addEventListener('close', afterLayout, {once:true})
    else afterLayout()
    // Hidden sandboxed frames can lose animation callbacks entirely.
    const timeout = setTimeout(settle, 150)
  }
  document.addEventListener('keydown', event => {
    pending?.()
    const key = event.key === ' ' ? 'Space' : event.key
    const rangeKey = event.target === dial && /^(Arrow(Left|Right|Up|Down)|Home|End|PageUp|PageDown)$/.test(key)
    keypress = rangeKey || key === 'Enter' || key === 'Space' ? key : null
  }, true)
  document.addEventListener('pointerdown', () => {
    pending?.()
    keypress = null
  }, true)
  const input = () => keypress ? {method:'keyboard', keypress} : {method:'pointer'}
  document.addEventListener('click', event => {
    const el = event.target.closest('button,a')
    if (!el) return
    const name = label(el)
    if (el.matches('#drawing [data-key]')) report({
      type:'sign', key:el.dataset.key, destination:el.dataset.destination, label:name, ...input()
    }, el)
    else if (el.hasAttribute('data-pr-close')) report({type:'close', label:'Close', ...input()})
    else if (el.hasAttribute('data-pr-go')) {
      const id = el.dataset.prGo
      report({type:directory?.contains(el) ? 'directory' : 'room', id,
        label:id === 'home' ? 'Back to drawing' : name, ...input()}, el)
    }
  }, true)
  dial.addEventListener('change', () => report({
    type:'dial', value:+dial.value, label:$('label span').textContent + ' · ' + dial.value, ...input(),
  }))
  // Native Escape dispatches cancel on the topmost dialog. Do not intercept
  // the visitor's key or replace the browser's default focus restoration.
  document.addEventListener('cancel', event => {
    if (event.target.matches('dialog')) report({type:'escape', label:'Escape', method:'keyboard'})
  }, true)
  // A fresh sandbox may need one actual interaction before it can move
  // focus. Ask inside the preview only if the browser refuses focus.
  let checkedFocus = false
  function canStart() {
    if (checkedFocus) return true
    checkedFocus = true
    if (document.activeElement !== document.body || navigator.userActivation?.hasBeenActive) return true
    const start = document.createElement('button')
    start.id = 'startVisit'
    start.textContent = 'Start replay'
    document.body.append(start)
    start.focus({preventScroll:true})
    if (document.activeElement === start) {
      start.remove()
      return true
    }
    const site = $('main')
    site.inert = true
    start.onclick = () => {
      site.inert = false
      start.remove()
      send('activated')
    }
    send('needsActivation')
    return false
  }
  function visit(step) {
    pending?.()
    if (step.type === 'resize') return report(step)
    if (!canStart()) return
    if (step.type === 'escape') {
      if (!modal()) return send('error', {message:'No dialog to close with Escape.'})
      if (modal().requestClose) return modal().requestClose()
      report(step)
      return modal().close()
    }
    const scope = step.type === 'directory' ? directory : modal() || room()
    const el = step.type === 'sign' ? [...document.querySelectorAll('#drawing button[data-key]')].find(b => b.dataset.key === step.key)
      : step.type === 'close' ? modal()?.querySelector('[data-pr-close]')
      : step.type === 'dial' ? dial
      : [...(scope?.querySelectorAll('[data-pr-go]') || [])].find(b => b.dataset.prGo === step.id)
    if (!visible(el) || (modal() && !modal().contains(el))) {
      return send('error', {message:'Can’t reach “' + step.label + '” in this layout.'})
    }
    keypress = step.keypress
    if (step.method === 'keyboard') {
      el.focus({preventScroll:true})
      if (document.activeElement !== el)
        return send('error', {message:'Could not focus “' + step.label + '” in this layout.'})
    }
    if (el === dial) {
      dial.value = step.value
      dial.dispatchEvent(new Event('input', {bubbles:true}))
      dial.dispatchEvent(new Event('change', {bubbles:true}))
    } else el.click()
  }
  const style = document.createElement('style')
  style.textContent = `
    #startVisit {position:fixed;inset:0;margin:auto;width:fit-content;height:fit-content;
      box-shadow:0 0 0 200vmax #102a53a8;font-size:clamp(22px,5vw,40px);padding:.5em 1em;z-index:10}
    html.inspect #drawing button[data-key] {background:#f7be2880;box-shadow:inset 0 0 0 3px #0b376c}
    [data-trace-peer] { outline: 4px dashed #004d99; outline-offset: -5px; background-color: #7fdfff66 }
    #drawing [data-trace-peer="source"], #map [data-trace-peer="source"] { outline: 4px solid #96304d; outline-offset: -5px; background-color: #ffe08388 }
    html.inspect :focus {outline:4px solid #e83260;outline-offset:-4px}
    #drawing [data-check-sign] { outline: 5px solid #8e1538; outline-offset:-6px; background:#ffe568bb; box-shadow:inset 0 0 0 10px #fffbd4 }
  `
  document.head.append(style)
  addEventListener('message', event => {
    const data = event.data
    if (event.source !== parent || data?.session !== session) return
    if (data.type === 'visit') visit(data.step)
    if (data.type === 'point')
      for (const el of document.querySelectorAll('#drawing .pr-hit'))
        el.toggleAttribute('data-check-sign', el.dataset.key === data.key)
    if (data.type === 'trace') {
      for (const el of document.querySelectorAll('[data-trace-peer]')) el.removeAttribute('data-trace-peer')
      if (data.key || data.id) for (const el of document.querySelectorAll('#drawing [data-key], [data-pr-go]')) {
        if (data.key && el.dataset.key === data.key) el.dataset.tracePeer = 'source'
        else if (data.id && (el.dataset.prGo || el.dataset.destination) === data.id)
          el.dataset.tracePeer = !data.key && directory?.contains(el) ? 'source' : 'peer'
      }
    }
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
  report()
}
