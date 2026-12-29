(() => {
  const $ = selector => document.querySelector(selector)
  const scene = $('.pr-scene')
  if (scene) {
    const hint = $('#hint')
    const homeHint = hint.textContent
    const light = $('[data-visit="sun"]')
    for (const button of scene.querySelectorAll('[data-visit]')) {
      const indicate = () => {
        hint.textContent = button === light && scene.classList.contains('night')
          ? 'Bring the sunshine back!' : button.dataset.hint
      }
      const reset = () => { hint.textContent = homeHint }
      button.addEventListener('mouseenter', indicate)
      button.addEventListener('focus', indicate)
      button.addEventListener('mouseleave', reset)
      button.addEventListener('blur', reset)
    }
    // The six native destinations and daylight picture work without either script.
    if (typeof Valley !== 'undefined') {
      scene.options = {
        items: [false, true],
        initial: history.state?.night ? 1 : 0,
        next: light,
        end: 'wrap',
        change(night) {
          if (scene.classList.contains('night') === night) return
          scene.classList.toggle('night', night)
          history.replaceState({...history.state, night}, '')
          $('#landscape').innerHTML = Valley.map(night)
          light.innerHTML = Valley.picture('-61 -61 122 122', Valley.place(night ? 'moon' : 'sun'))
          light.setAttribute('aria-label', night ? 'Switch to daytime' : 'Switch to nighttime')
          hint.textContent = night ? 'Good night, valley!' : 'Good morning, valley!'
        }
      }
      scene.addEventListener('pr-ready', () => { light.hidden = false })
    } else scene.setAttribute('manual', '')
  }

  // Keep choices in this history entry so Back restores the card.
  if ($('.postcard')) {
    const stamps = [...document.querySelectorAll('[data-stamp]')]
    const designs = [...document.querySelectorAll('[data-design]')]
    const greetings = [...document.querySelectorAll('[data-greeting]')]
    const sequence = $('pr-sequence')
    const next = $('[data-change]')
    const select = stamp => {
      stamps.forEach((el, i) => el.setAttribute('aria-pressed', i === stamp))
      designs.forEach((el, i) => { el.hidden = i !== stamp })
      history.replaceState({...history.state, stamp}, '')
    }
    stamps.forEach((button, i) => button.addEventListener('click', () => select(i)))
    select(history.state?.stamp ?? (location.hash === '#pond' ? 3 : 0))
    $('#designs').hidden = false
    sequence.options = {
      items: greetings,
      initial: history.state?.greeting ?? 0,
      next,
      end: 'wrap',
      change(item, greeting) {
        greetings.forEach(el => { el.hidden = el !== item })
        history.replaceState({...history.state, greeting}, '')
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
