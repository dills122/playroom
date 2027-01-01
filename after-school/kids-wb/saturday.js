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
const channels = $('channels')
const strip = $('strip')
const keys = $('keys')
const tuners = [$('portraits'), $('lineup'), $('listings')]
let mode = 'show'
let current = shows[0]

const airtime = s => `<time>${s.time} AM</time>`
const face = s => `<img src="${s.slug}/portrait.svg" alt="">`
$('faces').innerHTML = shows.map((s,i) => `<button class="pr-anchor" data-key="${s.slug}" style="--tint:${s.color}" title="${s.name}" aria-label="${s.name}" data-show="${i}">${face(s)}</button>`).join('')
$('lineup').innerHTML = shows.map((s,i) => `<button data-key="${s.slug}" data-show="${i}" style="--tint:${s.color}">${airtime(s)}${s.name}</button>`).join('')
$('listings').innerHTML = shows.map((s,i) => `<button data-key="${s.slug}" data-show="${i}" style="--tint:${s.color}">${airtime(s)}${face(s)}<span>${s.name}</span><small>${s.episode}</small></button>`).join('')

function remember(push = false) {
  const panel = mode === 'comic' ? strip.controller.index : 0
  const channel = current.slug
  const previous = history.state?.tv
  if (previous?.channel === channel && previous.mode === mode && previous.panel === panel) return
  const state = { ...history.state, tv: { channel, mode, panel } }
  const url = new URL(location.href)
  url.searchParams.set('show', channel)
  // A channel gets one entry. Flipping through its comic updates that entry.
  if (push && url.href !== location.href) history.pushState(state, '', url)
  else history.replaceState(state, '', url)
}

function drawTV(focus = false, panel = 0) {
  const s = current
  const poster = `<img class="poster" src="${s.slug}/wallpaper.svg" alt="">`
  if (!keys.controller.selectKey(mode)) {
    mode = 'show'
    keys.controller.selectKey(mode)
  }
  screen.querySelector('.guide').hidden = mode !== 'guide'
  strip.hidden = mode !== 'comic'
  program.hidden = mode === 'guide' || mode === 'comic'
  if (mode === 'comic') {
    $('issue').href = s.slug+'/comic.html'
    $('issue').firstElementChild.textContent = s.episode
    strip.controller.select(panel)
  } else if (mode === 'guide') {
    $('update').textContent = 'Saturday TV Guide'
  } else if (mode === 'show') {
    const tune = `SATURDAY • ${s.time} AM`
    program.innerHTML = `${poster}<div class="on-screen pr-stack show">
      <h2 class="tag"><span class="sr-only">${s.name} </span>${tune}</h2>
      <div class="screen-links pr-cluster">
        <a class="action pr-button" href="${s.slug}/index.html" aria-label="${s.name} show page">Show page ►</a>
        <button class="action pr-button" data-open><span>Read<span class="long"> the</span> comic!</span></button>
      </div></div>`
    $('update').textContent = s.name+' '+tune
  } else {
    program.innerHTML = `${poster}<div class="on-screen pr-stack">
      <h2 class="tag"><a href="downloads.html#${s.slug}">MORE FREEBIES ►</a></h2>
      <p class="caption">${s.name} for your desktop! Pick a face above for more.</p>
      <a class="action pr-button" download="${s.id}.svg" href="${s.slug}/wallpaper.svg">Save picture ↓</a></div>`
    $('update').textContent = s.name+' wallpaper'
  }
  if (focus) {
    const target = mode === 'guide' ? $('listings').querySelector('[aria-pressed="true"]') :
      mode === 'comic' ? strip.querySelector('button') : program.querySelector('.action')
    target.focus()
  }
}
function switchMode(next, focus) {
  mode = next
  drawTV(focus)
  remember()
}
keys.options = { change: (_, key, event) => switchMode(key.dataset.key, event.detail === 0) }
program.addEventListener('click', e => {
  if (e.target.closest('[data-open]')) switchMode('comic', true)
})
channels.options = {
  items: shows.map(s => s.slug), end: 'wrap', initial: false,
  previous: $('prev'), next: $('next'), position: $('tuned'),
  format: number => 'CH 0'+number
}
strip.options = {
  items: () => current.story, initial: false,
  next: strip.querySelector('button'), position: $('page'), caption: $('speech'),
  format: (n, total) => n+'/'+total,
  last: 'Back to show', end: () => switchMode('show', true),
  change(line, index) {
    strip.querySelector('img').src = current.slug+'/panel-'+(index+1)+'.svg'
    $('update').textContent = current.name+' '+current.episode+' '+line
  }
}
strip.addEventListener('pr-change', () => remember())

function savedChannel() {
  const saved = history.state?.tv
  const slug = new URL(location.href).searchParams.get('show')
  // Older entries saved a channel number. A shared link uses the show slug.
  const key = slug || (Number.isInteger(saved?.channel) ? shows[saved.channel]?.slug : saved?.channel)
  return shows.find(show => show.slug === key) ?? shows[0]
}

// Restore the dial without treating Back as a fresh tune.
document.addEventListener('DOMContentLoaded', () => {
  window.Playroom?.whenReady?.([strip, keys], () => {
    const dial = Playroom.coordinateMotion?.($('portraits'), {
      groups: 'button[data-key]', parts: 'img', property: 'scale', activeClass: 'chosen'
    })
    if (dial) window.addEventListener('pagehide', dial.finish)
    const tv = Playroom.linkControls?.({ channel: [channels, ...tuners] }, {
      initial: { channel: savedChannel().slug },
      onChange: () => remember(true),
      render({ channel }, source) {
        // Bind the dependent comic to the channel key before selecting any panel.
        current = shows.find(show => show.slug === channel)
        dial?.update(button => button.dataset.key === channel, { instant: !source })
        if (source && (source === $('lineup') || mode === 'guide')) mode = 'show'
        const saved = !source && history.state?.tv
        if (!source) mode = saved?.mode ?? 'show'
        const panel = Number.isInteger(saved?.panel) && current.story[saved.panel] ? saved.panel : 0
        drawTV(source === $('listings'), panel)
        // A repeated tune can leave the guide or restart a comic on this channel.
        if (source && history.state?.tv?.channel === channel) remember()
        document.querySelector('main').classList.add('live')
      }
    })
    if (tv) remember()
    window.addEventListener('popstate', () => tv?.restore({ channel: savedChannel().slug }))
  })
})
