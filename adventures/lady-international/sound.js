// Bundle short cues with the app, so the first click also works offline.
import safe from './sound/office/safe.mp3'
import phone from './sound/office/phone.mp3'
import chart from './sound/office/chart.mp3'
import folder from './sound/office/folder.mp3'
import cat from './sound/office/cat.mp3'
import button from './sound/office/button.mp3'
import twinkle from './sound/office/twinkle.mp3'
import warsaw from './sound/films/warsaw.vtt'
import budapest from './sound/films/budapest.vtt'
import prague from './sound/films/prague.vtt'

const captionText = {warsaw, budapest, prague}
const effects = {safe, phone, chart, folder, cat, button, twinkle}
const preference = 'lady-after-hours:sound'

export function officeSound(root, movie) {
  const switches = root.querySelectorAll('[data-sound]')
  const track = movie.querySelector('track')
  const audio = new Audio()
  let enabled = true
  let lastFilm, captionsUrl
  try { enabled = localStorage.getItem(preference) !== 'off' } catch {}

  function sync(on, save = true) {
    enabled = on
    if (!enabled) audio.pause()
    if (movie.muted !== !on) movie.muted = !on
    for (const toggle of switches) {
      toggle.setAttribute('aria-pressed',String(on))
      toggle.title = on ? 'Mute all sounds' : 'Turn sound on'
      toggle.querySelector('span').textContent = on ? 'Sound on' : 'Sound off'
    }
    if (save) {
      try { localStorage.setItem(preference, on ? 'on' : 'off') } catch {}
    }
  }

  function play(key) {
    // Interrupt a previous object, so exploring quickly never stacks cues.
    audio.pause()
    if (!enabled || !effects[key]) return
    audio.src = effects[key]
    audio.play().catch(() => {}) // Navigation stays available if playback is blocked.
  }

  sync(enabled, false)
  for (const toggle of switches) toggle.addEventListener('click',() => {
    if (!enabled && movie.volume === 0) movie.volume = audio.volume || 1
    sync(!enabled)
    if (movie.paused) play('button')
  })
  movie.addEventListener('volumechange',() => {
    if (movie.volume > 0) audio.volume = movie.volume
    const audible = !movie.muted && movie.volume > 0
    if (audible !== enabled) sync(audible)
  })
  // Only the real commands play cues. Playroom forwards the picture clicks here.
  root.addEventListener('click',event => {
    const command = event.target.closest('button')
    if (!command || command.hasAttribute('data-sound')) return
    if (command.hasAttribute('data-pr-close') || command.id === 'statuette') audio.pause()
    else if (command.dataset.prOpen === 'archive') play('folder')
    else if (command.dataset.prOpen === 'profile' || command.id === 'remark') play('cat')
    else if (command.id === 'clues') play(command.getAttribute('aria-pressed') === 'true' ? 'button' : 'twinkle')
    else if (command.closest('#directory')) play({warsaw:'chart',budapest:'safe',prague:'phone'}[command.dataset.key])
    else if (command.closest('#reports') && movie.paused && command.getAttribute('aria-pressed') !== 'true') play('chart')
    else if (command.matches('#again, #mode, #next, [data-case]')) audio.pause()
  }, true)
  root.addEventListener('close', () => {
    if (!root.querySelector('dialog[open]')) audio.pause()
  }, true)
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) {
      audio.pause()
      movie.pause()
    }
  })

  return function captions(id) {
    if (id === lastFilm) return
    const selected = track.track.mode
    if (captionsUrl) URL.revokeObjectURL(captionsUrl)
    captionsUrl = URL.createObjectURL(new Blob([captionText[id]], {type:'text/vtt'}))
    track.src = captionsUrl
    track.track.mode = selected
    lastFilm = id
  }
}
