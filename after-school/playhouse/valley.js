(() => {
  const $ = selector => document.querySelector(selector)
  const remember = patch => history.replaceState({ ...history.state, ...patch }, '')
  const scene = $('pr-sequence.pr-scene')
  if (scene) {
    // The drawing is already in place before upgrade. Measure the links again on resize.
    $('pr-composition').options = { minWidth: 292, gap: 1 }
    const guide = $('pr-guide')
    const light = $('[data-visit="sun"]')
    for (const stop of scene.querySelectorAll('[data-visit]')) {
      const describe = () => guide.controller?.hint(
        stop === light && scene.classList.contains('night') ? 'Bring the sunshine back!' : stop.dataset.hint
      )
      const reset = () => guide.controller?.repeat()
      stop.addEventListener('mouseenter', describe)
      stop.addEventListener('focus', describe)
      stop.addEventListener('mouseleave', reset)
      stop.addEventListener('blur', reset)
    }
    if (typeof Valley !== 'undefined') {
      scene.options = {
        items: [false, true],
        initial: history.state?.night ? 1 : 0,
        next: light,
        end: 'wrap',
        change(night) {
          if (scene.classList.contains('night') === night) return
          scene.classList.toggle('night', night)
          remember({ night })
          $('#landscape').innerHTML = Valley.map(night)
          light.innerHTML = Valley.picture('-61 -61 122 122', Valley.place(night ? 'moon' : 'sun'))
          light.setAttribute('aria-label', night ? 'Switch to daytime' : 'Switch to nighttime')
          guide.controller?.hint(night ? 'Good night, valley!' : 'Good morning, valley!')
        }
      }
      scene.addEventListener('pr-ready', event => {
        if (event.target === scene) light.hidden = false
      })
    } else scene.setAttribute('manual', '')
  }

  const picker = $('pr-picker')
  if (picker) {
    const designs = document.querySelectorAll('[data-design]')
    const active = history.state?.stamp ?? (location.hash === '#pond' ? 3 : 0)
    const show = stamp => designs.forEach((el, i) => { el.hidden = i !== stamp })
    show(active)
    picker.options = {
      active,
      change(stamp) {
        show(stamp)
        remember({ stamp })
      }
    }
    picker.addEventListener('pr-ready', () => { $('#designs').hidden = false })
    const sequence = $('pr-sequence')
    const next = $('[data-change]')
    const caption = $('[data-greeting]')
    sequence.options = {
      items: [caption.textContent, 'You’re my best friend!', 'Happy birthday!', 'Hello from the valley!'],
      caption,
      initial: history.state?.greeting ?? 0,
      next,
      end: 'wrap',
      change(_, greeting) {
        caption.dataset.greeting = greeting
        remember({ greeting })
      }
    }
    sequence.addEventListener('pr-ready', () => { next.hidden = false })
  }

  const print = $('[data-print]')
  if (print) {
    print.addEventListener('click', () => window.print())
    print.hidden = false
  }
})()
