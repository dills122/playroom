(() => {
  const $ = selector => document.querySelector(selector)
  const remember = patch => history.replaceState({ ...history.state, ...patch }, '')
  // This script supplies options before the deferred elements bundle registers.
  const ready = (hosts, run) => document.addEventListener('DOMContentLoaded', () => {
    window.Playroom?.whenReady?.(hosts, run)
  })

  const scene = $('.pr-scene')
  if (scene) {
    const map = $('pr-composition')
    const guide = $('pr-guide')
    const sun = $('[data-visit="sun"]')
    map.options = { minWidth: 292, gap: 1 }
    ready([guide], () => {
      for (const stop of map.querySelectorAll('[data-visit]')) {
        const hint = () => guide.controller.hint(
          stop === sun && scene.classList.contains('night') ? 'Bring the sunshine back!' : stop.dataset.hint
        )
        stop.onmouseenter = stop.onfocus = hint
        stop.onmouseleave = stop.onblur = guide.controller.repeat
      }
    })
    if (typeof Valley === 'undefined') scene.setAttribute('manual', '')
    else {
      scene.options = {
        items: [false, true],
        initial: history.state?.night ? 1 : 0,
        next: sun,
        end: 'wrap',
        change(night) {
          if (scene.classList.contains('night') === night) return
          scene.classList.toggle('night', night)
          $('#landscape').innerHTML = Valley.map(night)
          sun.innerHTML = Valley.picture('-61 -61 122 122', Valley.place(night ? 'moon' : 'sun'))
          sun.setAttribute('aria-label', night ? 'Switch to daytime' : 'Switch to nighttime')
          guide.controller?.hint(night ? 'Good night, valley!' : 'Good morning, valley!')
          if (night !== history.state?.night) remember({ night })
        }
      }
      ready([scene, map], () => { sun.hidden = false })
    }
  }

  const picker = $('pr-picker')
  if (picker) {
    const greetings = $('pr-sequence')
    const next = $('[data-change]')
    const caption = $('.postcard h2')
    const designs = document.querySelectorAll('[data-design]')
    const stamps = window.Playroom?.coordinateMotion?.(picker, {
      groups: 'button[data-key]', property: 'rotate', activeClass: 'chosen'
    })
    if (stamps) window.addEventListener('pagehide', stamps.finish)
    function show(stamp) {
      designs.forEach((el, i) => { el.hidden = i !== stamp })
      stamps?.update((_, i) => i === stamp, { instant: $('#designs').hidden })
    }

    picker.options = { change(stamp) {
      show(stamp)
      remember({ stamp })
    } }
    greetings.options = {
      items: [caption.textContent, 'You’re my best friend!', 'Happy birthday!', 'Hello from the valley!'],
      caption, next, initial: false, end: 'wrap',
      change: (_, greeting) => remember({ greeting })
    }
    ready([picker, greetings], () => {
      const { stamp, greeting = 0 } = history.state ?? {}
      if (stamp != null) picker.controller.select(stamp)
      else picker.controller.selectKey(location.hash.slice(1))
      show(picker.controller.index)
      greetings.controller.select(greeting, { silent: true })
      $('#designs').hidden = next.hidden = false
    })
  }

  const print = $('[data-print]')
  if (print) {
    print.addEventListener('click', () => window.print())
    print.hidden = false
  }
})()
