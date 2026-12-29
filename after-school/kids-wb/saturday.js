const shows = [
  {id:'jet', name:'Jet Cat', slug:'jet-cat', color:'#00c4ff', time:'8:00', episode:'Nine Lives to Go',
   story:['My first day as a courier. One small parcel. How hard could it be?', 'The label says “Moon.” I should have packed a sandwich.', 'Special delivery! One small step for cat, one giant tip for me.']},
  {id:'zap',name:'Bit Patrol', slug:'bit-patrol',color:'#ffad28',time:'8:30',episode:'Low Battery',
   story:['The entire city is out of power. I can fix it!', 'I found the problem. Somebody unplugged the sun.', 'One click and we’re back! Who wants toast?']},
  {id:'mist',name:'Boo Crew', slug:'boo-crew',color:'#c785ff',time:'9:00',episode:'Scare School',
   story:['Today’s test is to scare the principal. Watch this!', 'BOO! Wait, he can see right through me.', 'He gave me an A for transparency!']},
  {id:'reef',name:'Reef Riff', slug:'reef-riff',color:'#62e5be',time:'9:30',episode:'Sink or Sing',
   story:['My big solo starts in a minute. Where’s the band?', 'All the drums floated away! Quick, grab the clams!', 'Listen to those shells snap! We’ve got a hit!']},
  {id:'pico',name:'Planet P', slug:'planet-p',color:'#ff739e',time:'10:00',episode:'Earth to Pico',
   story:['I found a planet covered in pizza. Best trip ever!', 'Hold on. Why is that giant hand coming toward us?', 'Wrong turn! We landed on the cafeteria table.']}
]

const $ = id => document.getElementById(id)
const screen = $('screen')
const program = screen.querySelector('.program')
const channels = $('channels'), strip = $('strip')
const modes = [...$('keys').children].map(key => key.dataset.mode)
const saved = history.state?.tv
let channel = shows[saved?.channel] ? saved.channel : 0
let mode = modes.includes(saved?.mode) ? saved.mode : 'show'
let panel = shows[channel].story[saved?.panel] ? saved.panel : 0
const face = s => `<img src="${s.slug}/portrait.svg" alt="">`
$('faces').innerHTML = shows.map((s,i) => `<button class="pr-anchor" data-key="${s.slug}" style="--tint:${s.color}" title="${s.name}" aria-label="${s.name}" data-show="${i}">${face(s)}</button>`).join('')
$('lineup').innerHTML = shows.map((s,i) => `<button data-show="${i}" style="--tint:${s.color}"><time>${s.time} AM</time>${s.name}</button>`).join('')
$('listings').innerHTML = shows.map((s,i) => `<button data-show="${i}" style="--tint:${s.color}"><time>${s.time} AM</time>${face(s)}<span>${s.name}</span><small>${s.episode}</small></button>`).join('')

function remember(text) {
  $('update').textContent = text
  history.replaceState({tv:{channel,mode,panel}}, '')
}

function drawTV(focus = false) {
  const s = shows[channel]
  const tune = `SATURDAY • ${s.time} AM`
  for (const id of ['portraits','lineup','listings']) $(id).controller(channel)
  $('keys').controller(modes.indexOf(mode))
  screen.querySelector('.guide').hidden = mode !== 'guide'
  strip.hidden = mode !== 'comic'
  program.hidden = mode === 'guide' || mode === 'comic'
  if (mode === 'comic') {
    $('issue').href = s.slug+'/comic.html'
    $('issue').firstElementChild.textContent = s.episode
    strip.controller.select(panel)
  } else if (mode === 'guide') {
    remember('Saturday TV Guide')
  } else if (mode === 'show') {
    program.innerHTML = `<img class="poster" src="${s.slug}/wallpaper.svg" alt=""><div class="on-screen show">
      <h2 class="tag"><span class="sr-only">${s.name} </span>${tune}</h2>
      <div class="screen-links pr-cluster">
        <a class="action pr-button" href="${s.slug}/index.html" aria-label="${s.name} show page">Show page ►</a>
        <button class="action pr-button" data-open><span>Read<span class="long"> the</span> comic!</span></button>
      </div></div>`
    remember(s.name+' '+tune)
  } else {
    program.innerHTML = `<img class="poster" src="${s.slug}/wallpaper.svg" alt=""><div class="on-screen">
      <h2 class="tag"><a href="downloads.html#${s.slug}">MORE FREEBIES ►</a></h2>
      <p class="caption">${s.name} for your desktop! Pick a face above for more.</p>
      <a class="action pr-button" download="${s.id}.svg" href="${s.slug}/wallpaper.svg">Save picture ↓</a></div>`
    remember(s.name+' wallpaper')
  }
  if (focus) {
    const target = mode === 'guide' ? $('listings').children[channel] :
      mode === 'comic' ? strip.querySelector('button') : program.querySelector('.action')
    target.focus()
  }
}
function switchMode(next, focus) {
  mode = next
  panel = 0
  drawTV(focus)
}
$('portraits').options = { change: i => channels.controller.select(i) }
$('lineup').options = { change(i) { mode = 'show'; channels.controller.select(i) } }
$('listings').options = { change(i) { channels.controller.select(i); program.querySelector('.action').focus() } }
// The picker passes the chosen button, not its activation event.
let focusScreen
$('keys').addEventListener('click', e => { focusScreen = e.detail === 0 }, true)
$('keys').options = { change: (_, key) => switchMode(key.dataset.mode, focusScreen) }
program.addEventListener('click', e => {
  if (e.target.closest('[data-open]')) switchMode('comic', true)
})
channels.options = {
  items: shows, end: 'wrap', initial: false,
  previous: $('prev'), next: $('next'), position: $('tuned'),
  format: number => 'CH 0'+number,
  change(_, index) {
    channel = index
    if (ready) {
      panel = 0
      if (mode === 'guide') mode = 'show'
    }
    drawTV()
  }
}
strip.options = {
  items: () => shows[channel].story, initial: false,
  next: strip.querySelector('button'), position: $('page'), caption: $('speech'),
  format: (n, total) => n+'/'+total,
  last: 'Back to show', end: () => switchMode('show', true),
  change(line, index) {
    panel = index
    strip.querySelector('img').src = shows[channel].slug+'/panel-'+(index+1)+'.svg'
    remember(shows[channel].name+' '+shows[channel].episode+' '+line)
  }
}

// Component upgrade order is independent of source order.
let ready = false
const inputs = [channels, strip, $('portraits'), $('keys'), $('lineup'), $('listings')]
document.addEventListener('pr-ready', function start() {
  if (!inputs.every(host => host.controller)) return
  document.removeEventListener('pr-ready', start)
  document.querySelector('main').classList.add('live')
  channels.controller.select(channel)
  ready = true
})
