// Every excerpt comes from the page or map used to build the corresponding preview.
;(() => {
  const get = id => document.getElementById(id)
  const sections = [...document.querySelectorAll('[data-step]')]
  const links = [...document.querySelectorAll('.steps a')]
  const frame = get('sample')
  const messages = [
    'A plain Astro page. The drawing starts in step 2.',
    'Move Reef. The coordinates in map.js update as you drag.',
    'Watch the hose follow Reef. Reset brings it back to the example.',
    'Switch on Wireframe to see the actual click areas.',
    'Drag Current and compare the wide and tall layouts.',
    'Explore all four portholes. Drag Current to change the layout.',
  ]
  const patterns = {
    art: /^import .*\.\/art.js'$/m,
    sub: /^ +svg: sub$/m,
    buttons: /^ +const buttons[\s\S]*?^ +\}\)\)$/m,
    sea: /^ +const sea[\s\S]*?^ +return .*$/m,
    angle: /^ +bind: \{ angle: .*$/m,
    project: /export const project[\s\S]+/,
    dial: /^ +<label[\s\S]*?<\/label>/m,
    progress: /^ +<output.*$/m,
    skin: /^ +<style>[\s\S]*?<\/style>/m,
    destination: /^ +destination: key$/m,
    notes: /^ +destinations: \[[\s\S]*?^ +\]$/m,
    data: /^import .*\.{2}\/map.js'$/m,
    windows: /^ +\{project\.destinations[\s\S]*?<\/noscript>/m,
    crewLink: /^ +\{Object\.keys\(import\.meta\.glob[\s\S]*?^ +\)\}/m,
    script: /^ +<script>[\s\S]*?<\/script>/m,
  }
  let current = 0
  let shown = 5
  let showingFinal = true
  let board

  function source() {
    const { page, map } = baySteps[current]
    const x = get('x').value, y = get('y').value
    const edits = current === 1 || current === 2
    const drawing = edits ? map.replace('x: 168, y: 128', 'x: ' + x + ', y: ' + y)
      .replace("'Reef', 168, 128", "'Reef', " + x + ', ' + y) : map
    for (const pre of sections[current].querySelectorAll('[data-part]')) {
      const key = pre.dataset.part
      const file = ['page', 'dial', 'progress', 'skin', 'data', 'windows', 'script', 'crewLink'].includes(key) ? page : drawing
      const value = patterns[key] ? file.match(patterns[key])[0] : file
      const indent = value.match(/^ */)[0].length
      pre.textContent = value.trimEnd().split('\n').map(line => line.slice(indent)).join('\n')
    }
    get('fullPage').textContent = page
    get('fullMap').textContent = drawing || ''
    get('kit').hidden = current < 3
  }

  function move() {
    const x = get('x').valueAsNumber, y = get('y').valueAsNumber
    get('x').nextElementSibling.value = x
    get('y').nextElementSibling.value = y
    if (board?.controller && !showingFinal && (shown === 1 || shown === 2)) {
      const project = structuredClone(board.options.project)
      const reef = project.wide.layers.find(l => l.key === 'Reef')
      Object.assign(reef, { x, y })
      board.controller.update(project)
    }
    source()
  }

  // Keep the preview's actual Astro page inside its own browsing context.
  // Replacing the location avoids an extra browser Back stop for every preview.
  function compare(finished) {
    showingFinal = finished
    const index = finished ? 5 : current
    const url = index === 5 ? 'preview/' : 'preview/' + (index + 1) + '/'
    get('stage').setAttribute('aria-pressed', String(!finished))
    get('final').setAttribute('aria-pressed', String(finished))
    get('separate').href = url
    get('hint').textContent = messages[index]
    get('position').hidden = index !== 1 && index !== 2
    get('phone').hidden = index < 4
    get('wire').parentElement.hidden = index < 3
    get('wire').setAttribute('aria-pressed', 'false')
    get('phone').textContent = 'Try tall'
    frame.title = finished ? 'Bubble Bay, finished site' : 'Bubble Bay, step ' + (current + 1)
    if (index !== shown) {
      board = null
      frame.classList.remove('tall')
      shown = index
      frame.contentWindow.location.replace(get('separate').href)
    } else {
      board?.removeAttribute('data-wire')
      measure()
    }
  }

  function measure() {
    const page = frame.contentDocument?.querySelector('main')
    if (!page) return
    // Size the lesson frame from unscaled content, even while smart fit is active.
    const height = page.offsetHeight + 6 + 'px'
    if (frame.style.height !== height) frame.style.height = height
    if (board?.controller) {
      const tall = board.controller.report.width === board.options.project.tall?.width
      get('phone').textContent = tall ? 'Try wide' : 'Try tall'
    }
  }
  // Changing the frame height can also change the page and its sticky parent.
  // Defer layout writes until after both documents have delivered resize events.
  const measurePage = new ResizeObserver(() => requestAnimationFrame(measure))
  function fitMonitor() {
    get('result').classList.toggle('long', get('result').offsetHeight > innerHeight - 32)
  }
  const keepVisible = new ResizeObserver(() => requestAnimationFrame(fitMonitor))
  keepVisible.observe(get('result'))
  function loaded() {
    const doc = frame.contentDocument
    measurePage.disconnect()
    board = doc?.querySelector('pr-connected')
    const page = doc?.querySelector('main')
    if (page) measurePage.observe(page)
    else frame.style.height = '16rem'
    if (board?.controller) move()
    else board?.addEventListener('pr-ready', move, { once: true })
    measure()
  }
  frame.addEventListener('load', loaded)
  window.addEventListener('resize', fitMonitor)
  get('wire').onclick = () => {
    if (board) get('wire').setAttribute('aria-pressed', String(board.toggleAttribute('data-wire')))
  }
  get('phone').onclick = () => {
    if (!board?.controller) return
    const { project } = board.options
    const { report } = board.controller
    const variant = report.width === project.wide.width ? 'tall' : 'wide'
    const value = frame.contentDocument.querySelector('input').valueAsNumber
    frame.classList.toggle('tall', variant === 'tall')
    board.controller.update({ ...project, value, selected: report.selected }, variant)
    measure()
  }
  for (const id of ['x','y']) get(id).oninput = move
  get('reset').onclick = () => {
    get('x').value = 168
    get('y').value = 128
    move()
  }
  get('stage').onclick = () => compare(false)
  get('final').onclick = () => compare(true)

  function show(navigate) {
    const index = sections.findIndex(el => el.dataset.step === location.hash.slice(1))
    if (navigate && location.hash && index < 0) return
    current = Math.max(0, index)
    sections.forEach((section, i) => {
      section.hidden = current !== i
      if (current === i) links[i].setAttribute('aria-current', 'step')
      else links[i].removeAttribute('aria-current')
    })
    get('count').textContent = 'Step ' + (current + 1) + ' of ' + sections.length
    get('files').open = false
    get('files').hidden = get('fileLink').hidden = !current
    get('back').hidden = !current
    if (current) get('back').href = links[current - 1].hash
    const next = links[current + 1]
    get('next').href = next?.hash || '../../docs/research/layout-lab/connected.html'
    get('next').textContent = next ? 'Next · ' + next.lastChild.textContent.trim() + ' ›' : 'Open Layout Lab ›'
    get('stage').parentElement.hidden = !next
    get('done').hidden = !!next
    get('x').value = get('x').nextElementSibling.value = 168
    get('y').value = get('y').nextElementSibling.value = 128
    source()
    compare(!location.hash || !next)
    if (navigate) {
      get('lesson').focus({ preventScroll: true })
      document.querySelector('.steps').scrollIntoView()
    }
  }

  for (const pre of document.querySelectorAll('pre[data-snippet="html"]')) pre.dataset.snippetLabel = 'Astro'
  for (const pre of document.querySelectorAll('[data-crew]')) pre.textContent = crewFiles[pre.dataset.crew]
  for (const link of document.querySelectorAll('.mobile, .skip, #fileLink')) {
    link.onclick = event => {
      event.preventDefault()
      const target = document.querySelector(link.hash)
      if (target === get('files')) target.open = true
      const focus = target === get('files') ? target.querySelector('summary') : target
      focus.focus({ preventScroll: true })
      target.scrollIntoView()
    }
  }
  window.addEventListener('hashchange', () => show(true))
  show(false)
  if (frame.contentDocument?.readyState === 'complete') loaded()
})()
