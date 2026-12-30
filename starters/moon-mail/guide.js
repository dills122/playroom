// The Astro build also supplies the exact files behind the previews.
;(() => {
  const get = id => document.getElementById(id)
  const steps = [...document.querySelectorAll('[data-step]')]
  const links = [...document.querySelectorAll('.steps a')]
  const frame = get('sample')
  let previewPath = frame.getAttribute('src')
  const hints = [
    'Look for a plain heading and one sentence.',
    'The Shelf palette gives the page its cream paper and blue ink.',
    'An Air mail chip and the heading sit inside a paper card.',
    'Read Luna’s letter. Press Escape, then see what Pip found.',
    'Change the palette and button corners. Your copyable code changes too.',
    'Try your finished inbox with the keyboard.',
  ]
  let current = 0
  // Highlight the HTML and script portions with the shared snippet tool.
  for (const pre of document.querySelectorAll('pre[data-source], #complete')) {
    pre.dataset.snippetLabel = 'Astro'
  }

  // Extract whole lines, keeping indentation inside the block when pasted.
  const parts = {
    import: /^---\n[\s\S]*?\n---/,
    body: /^  <body[\s\S]*?<\/body>/m,
    elements: /^import 'playroom-theme\/elements.css'[\s\S]*?^\]/m,
    button: /^ +\{letters\.map[\s\S]*?\)\)\}/m,
    dialog: /^ +<pr-dialog [\s\S]*?<\/pr-dialog>/m,
    script: /^ +<script>[\s\S]*?<\/script>/m,
    palette: /^ +<body [^>]+>/m,
    image: /^ +<img [^>]+>/m,
    css: /^ +<style>[\s\S]*?<\/style>/m,
  }
  function code(index) {
    const source = moonPages[Math.min(index, moonPages.length - 1)]
      .replace('data-playroom="cosmic"', 'data-playroom="' + get('palette').value + '"')
      .replace('--pr-button-radius: 12px', '--pr-button-radius: ' + get('radius').value)
    for (const pre of steps[index].querySelectorAll('[data-source]')) {
      const part = pre.dataset.source
      const value = part === 'page' ? source : source.match(parts[part])[0]
      const indent = value.match(/^ */)[0].length
      pre.textContent = value.trimEnd().split('\n').map(line => line.slice(indent)).join('\n')
    }
    get('complete').textContent = source
  }

  function customize() {
    const changed = get('palette').value !== 'cosmic' || get('radius').value !== '12px'
    const description = changed && previewPath === 'preview/' ? 'Open original Cosmic example in a new tab' : 'Open preview in a new tab'
    get('separate').title = description
    get('separate').setAttribute('aria-label', description)
    const doc = frame.contentDocument
    if (doc?.querySelector('article img')) {
      doc.body.dataset.playroom = get('palette').value
      for (const opener of doc.querySelectorAll('article summary'))
        opener.style.setProperty('--pr-button-radius', get('radius').value)
    }
  }

  function preview(finished) {
    const url = finished || current >= 4 ? 'preview/' : 'preview/' + (current + 1) + '/'
    get('stage').setAttribute('aria-pressed', String(!finished))
    get('final').setAttribute('aria-pressed', String(finished))
    get('separate').href = url
    frame.title = finished ? 'Moon Mail, finished site' : 'Moon Mail, step ' + (current + 1)
    // Only the lesson should enter browser history. Comparing previews must not
    // leave Back showing the previous page alongside the current instructions.
    if (previewPath !== url) {
      previewPath = url
      frame.contentWindow.location.replace(get('separate').href)
    }
    get('hint').textContent = finished
      ? 'Read the three letters. Then choose This step to compare.'
      : hints[current]
    customize()
  }

  function show(move) {
    const index = steps.findIndex(section => '#' + section.dataset.step === location.hash)
    if (move && location.hash && index < 0) return
    current = Math.max(0, index)
    steps.forEach((section, i) => {
      section.hidden = i !== current
      if (i === current) links[i].setAttribute('aria-current', 'step')
      else links[i].removeAttribute('aria-current')
    })
    get('count').textContent = 'Step ' + (current + 1) + ' of ' + steps.length
    get('fileLink').hidden = get('whole').hidden = current === 0
    get('whole').open = false
    get('back').hidden = current === 0
    if (current) get('back').href = links[current - 1].hash
    const next = links[current + 1]
    get('next').href = next ? next.hash : '../astro/index.html'
    get('next').textContent = next ? 'Next · ' + next.lastChild.textContent.trim() + ' ›' : 'Build a radio next ›'
    code(current)
    get('stage').hidden = current >= 4
    get('final').hidden = current >= 4
    get('result').classList.toggle('custom', current >= 4)
    preview(!location.hash)
    if (move) {
      get('lesson').focus({ preventScroll: true })
      document.querySelector('.steps').scrollIntoView({ block: 'start' })
    }
  }

  get('fileLink').onclick = event => {
    event.preventDefault()
    const whole = get('whole')
    whole.open = true
    whole.querySelector('summary').focus({ preventScroll: true })
    whole.scrollIntoView()
  }
  for (const link of document.querySelectorAll('.mobile, .skip')) {
    link.onclick = event => {
      event.preventDefault()
      const target = document.querySelector(link.hash)
      target.focus({ preventScroll: true })
      target.scrollIntoView()
    }
  }
  frame.onload = customize
  get('palette').onchange = get('radius').onchange = () => {
    code(current)
    customize()
  }
  get('stage').onclick = () => preview(false)
  get('final').onclick = () => preview(true)
  window.addEventListener('hashchange', () => show(true))
  show(false)
})()
