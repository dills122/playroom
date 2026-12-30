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
  if (picker && window.Playroom?.autoLinks) {
    const greetings = $('pr-sequence')
    const next = $('[data-change]')
    const items = [...document.querySelectorAll('[data-pr-panel="greeting"]')].map(el => el.dataset.key)
    const stamps = window.Playroom?.coordinateMotion?.(picker, {
      groups: 'button[data-key]', property: 'rotate', activeClass: 'chosen'
    })
    if (stamps) window.addEventListener('pagehide', stamps.finish)

    greetings.options = { items, next, initial: false, end: 'wrap' }
    ready([picker, greetings], () => {
      const links = Playroom.autoLinks($('main'), {
        render({ name, value, source }) {
          if (name === 'stamp') stamps?.update(button => button.dataset.key === value, { instant: !source })
        },
        onChange({ name, value }) { remember({ [name]: value }) }
      })
      // Accept older history entries that saved positions instead of keys.
      const { stamp, greeting } = history.state ?? {}
      const picture = Number.isInteger(stamp) ? picker.querySelectorAll('button')[stamp]?.dataset.key : stamp
      links.restore('stamp', picture ?? location.hash.slice(1))
      if (greeting != null) links.restore('greeting', Number.isInteger(greeting) ? items[greeting] : greeting)
      $('#designs').hidden = next.hidden = false
    })
  }

  const print = $('[data-print]')
  if (print) {
    print.addEventListener('click', () => window.print())
    print.hidden = false
  }
})()
