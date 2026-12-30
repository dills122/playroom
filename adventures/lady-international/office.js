import { defineConnected, definePicker, defineSequence, whenReady } from 'playroom-theme/elements'
import { worlds } from 'playroom-theme/worlds'
import { autoLinks } from 'playroom-theme/auto-links'
import { sound } from 'playroom-theme/sound'
import { discoveries } from 'playroom-theme/discoveries'
import { effects, setCaptions } from './sound.js'

const asset = path => globalThis.ladyMedia?.[path] || path
const byId = id => document.getElementById(id)
const files = [
  {
    id: 'warsaw', city: 'Warsaw', time: '23:56', title: 'The Golden Shrimp', seconds: 7.5,
    description: 'Catherine vaults across the Warsaw rooftops and makes off with the Golden Shrimp.',
    official: '“The upward trend on the chart reflects a single, highly successful acquisition.”',
    witness: '“She cleared two roofs in one jump. Then she looked me straight in the eye and bit the exhibit.” — Night watchman'
  },
  {
    id: 'budapest', city: 'Budapest', time: '01:14', title: 'A Change of Crown', seconds: 7,
    description: 'A masked tabby drops into the vault upside down. A business card takes the place of a crown.',
    official: '“The crown is on loan. The museum has my card should it wish to discuss a return date.”',
    witness: '“I heard a little purr above the display. When I looked up, I was already speaking to her secretary.” — Curator'
  },
  {
    id: 'prague', city: 'Prague', time: '04:02', title: 'Out of Office', seconds: 8,
    description: 'A box marked Office Supplies slips past a searchlight. Catherine peeks out on the way to dispatch.',
    official: '“The Prague branch shipped one director to an early meeting. Postage was within budget.”',
    witness: '“The parcel weighed nine pounds. It asked for a window seat.” — Dispatch clerk'
  }
]

// The same keys link the full-size artwork to the permanent command directory.
const floor = byId('floor')
const directory = byId('directory')
const spots = [
  ['lady', 'Meet the chairwoman', 646, 481, 263, 348],
  ['budapest', 'Open the safe • Budapest', 243, 427, 258, 287],
  ['warsaw', 'Profit • Warsaw', 919, 525, 255, 260],
  ['prague', 'Answer the phone • Prague', 1422, 545, 263, 256],
  ['map', 'All three case files', 1464, 240, 350, 308]
]
floor.options = {
  project: {
    format:'playroom-connected', version:1, title:'Prague office', parameter:'Hour', value:0,
    wide: { width:1672, height:941, layers:spots.map(([key,label,x,y,width,height]) => ({
      key,label,x,y,width,height,type:'control',bare:true,caption:''
    })) }
  },
  directory: { root:directory, mode:'commands' },
  hints: byId('hints'),
  change: report => {
    // On screens too small for the artwork, the command directory remains available.
    byId('clues').hidden = report.fallback
  }
}

const quote = byId('quote')
byId('remarks').options = {
  items: [
    quote.textContent,
    '“Eastern Europe has excellent opportunities and very deep windowsills.”',
    '“I have been advised to say I was asleep for eighteen hours. I was.”',
    '“That is an entirely different grey cat. My mask is navy.”'
  ],
  next: byId('remark'), initial:0, end:'wrap',
  change(text) { quote.textContent = text }
}

const movie = byId('movie')
const file = byId('file')
const stills = byId('stills')
const audio = sound(byId('agency'), {
  effects, media: movie, preference: 'lady-after-hours:sound',
  onChange(on) {
    for (const button of document.querySelectorAll('[data-pr-sound]')) {
      button.title = on ? 'Mute all sounds' : 'Turn sound on'
      button.querySelector('span').textContent = on ? 'Sound on' : 'Sound off'
    }
  },
  onMotionChange(reduce) {
    useStills = reduce
    if (reduce && file.open) present(true)
  }
})
let useStills = audio.reducedMotion
let current, origin, links
const welcome = byId('tip').textContent

byId('clues').onclick = event => {
  const visible = floor.classList.toggle('show')
  event.currentTarget.setAttribute('aria-pressed',String(visible))
  event.currentTarget.textContent = visible ? 'Hide hints' : 'Show hints'
  audio.cue(visible ? 'twinkle' : 'button')
}
byId('reports').addEventListener('click', event => {
  if (movie.paused && event.target.closest('button[aria-pressed="false"]')) audio.cue('chart')
}, true)
// Connected marks both controls. When one loses hover, keep the keyboard tip.
for (const type of ['focusin','focusout','pointerover','pointerout']) {
  byId('office').addEventListener(type, event => {
    const target = event.target.closest('[data-key]')
    if (!target) return
    const key = type.endsWith('out') ? directory.querySelector('[data-partner]')?.dataset.key : target.dataset.key
    byId('tip').textContent = spots.find(spot => spot[0] === key)?.[1] || welcome
  })
}

async function present(asFrames) {
  audio.pause()
  stills.hidden = !asFrames
  movie.hidden = asFrames
  byId('again').hidden = asFrames
  byId('mode').textContent = asFrames ? 'Watch film' : 'View stills'
  if (asFrames) {
    if (stills.dataset.id !== current.id) {
      stills.dataset.id = current.id
      stills.replaceChildren(...[0,1,2].map(i => {
        const image = new Image()
        image.src = asset('films/' + current.id + '-' + i + '.jpg')
        image.alt = '' // The adjacent synopsis describes the whole action.
        return image
      }))
    }
    return
  }
  const url = asset('films/' + current.id + '.mp4')
  if (movie.error || movie.getAttribute('src') !== url) movie.src = url
  setCaptions(movie.querySelector('track'), current.id)
  movie.currentTime = 0
  const result = await audio.playMedia({ force: !useStills })
  if (result === 'unavailable') unavailable()
  if (result === 'blocked') byId('again').textContent = 'Play'
  if (result === 'stills') present(true)
}

function read(id) {
  current = files.find(f => f.id === id)
  const { city, time, title, seconds, description, official, witness } = current
  byId('film-title').textContent = title
  byId('stamp').textContent = city + ' • ' + time
  byId('mode').hidden = false
  byId('clock').textContent = seconds + ' sec'
  byId('description').textContent = description
  byId('memo').textContent = official
  byId('paper').textContent = witness
  links.restore('report','official')
  movie.setAttribute('aria-label',title)
  movie.poster = asset('films/' + id + '-0.jpg')
  byId('download').href = asset('films/' + id + '.mp4')
  byId('download').download = 'The-Lady-' + id + '.mp4'
  seen.mark(id)
  byId('ledger').textContent = seen.count + ' of ' + seen.total + ' files opened'
  byId('trips').querySelector('[data-pr-discovery="' + id + '"] small').textContent = city + ' • Opened'
  present(useStills)
  file.scrollTop = 0
}

for (const item of files) {
  const button = document.createElement('button')
  button.className = 'pr-button'
  button.dataset.prOpen = 'file'
  button.dataset.prDiscovery = item.id
  const image = new Image()
  image.src = asset('films/' + item.id + '-1.jpg')
  image.alt = ''
  const info = document.createElement('span')
  const city = document.createElement('small')
  city.textContent = item.city + ' • ' + item.seconds + ' sec'
  info.append(city,item.title)
  button.append(image,info)
  button.onclick = () => read(item.id)
  byId('trips').append(button)
}

const seen = discoveries(files.map(f => f.id), { root: byId('agency') })
directory.addEventListener('click',event => {
  const command = event.target.closest('[data-pr-open]')
  if (!command) return
  origin = command
  if (command.dataset.prOpen === 'file') read(command.dataset.key)
})
function unavailable() {
  if (!current || movie.hidden) return
  present(true)
  byId('mode').hidden = true
  byId('clock').textContent = 'Film unavailable • Stills'
}
movie.addEventListener('error', () => { if (movie.error) unavailable() })
movie.addEventListener('playing',() => { byId('again').textContent = 'Replay' })
byId('again').onclick = () => present(false)
byId('mode').onclick = () => { useStills = stills.hidden; present(useStills) }
byId('next').onclick = () => {
  read(files[(files.indexOf(current)+1) % files.length].id)
  byId('film-title').setAttribute('tabindex','-1')
  byId('film-title').focus({preventScroll:true})
}
defineConnected()
definePicker()
defineSequence()
whenReady([floor, document.querySelector('pr-picker'), byId('remarks')], () => {
  links = autoLinks(byId('reports'))
  worlds(byId('agency'), {history:false,returnTarget:()=>origin})
})
