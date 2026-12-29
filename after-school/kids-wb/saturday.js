const shows = [
  {id:'jet', name:'Jet Cat', color:'#00c4ff', accent:'#ffdd09', time:'8:00', episode:'Nine Lives to Go',
   story:['My first day as a courier. One small parcel. How hard could it be?', 'The label says “Moon.” I should have packed a sandwich.', 'Special delivery! One small step for cat, one giant tip for me.']},
  {id:'zap',name:'Bit Patrol',color:'#ffad28',accent:'#5df3fd',time:'8:30',episode:'Low Battery',
   story:['The entire city is out of power. I can fix it!', 'I found the problem. Somebody unplugged the sun.', 'One click and we’re back! Who wants toast?']},
  {id:'mist',name:'Boo Crew',color:'#c785ff',accent:'#81ff38',time:'9:00',episode:'Scare School',
   story:['Today’s test is to scare the principal. Watch this!', 'BOO! Wait, he can see right through me.', 'He gave me an A for transparency!']},
  {id:'reef',name:'Reef Riff',color:'#62e5be',accent:'#ff8bde',time:'9:30',episode:'Sink or Sing',
   story:['My big solo starts in a minute. Where’s the band?', 'All the drums floated away! Quick, grab the clams!', 'Listen to those shells snap! We’ve got a hit!']},
  {id:'pico',name:'Planet P',color:'#ff739e',accent:'#ebff2d',time:'10:00',episode:'Earth to Pico',
   story:['I found a planet covered in pizza. Best trip ever!', 'Hold on. Why is that giant hand coming toward us?', 'Wrong turn! We landed on the cafeteria table.']}
]
const $ = id => document.getElementById(id)
let channel = 0, mode = 'show', panel = 0
const saved = history.state?.tv
if (saved && shows[saved.channel] && ['show','guide','comic','extras'].includes(saved.mode)) {
  channel = saved.channel
  mode = saved.mode
  panel = saved.panel
}
const face = s => `<svg viewBox="-117 -100 234 208" aria-hidden="true"><use href="#${s.id}"/></svg>`
$('faces').innerHTML = shows.map((s,i) => `<button class="pr-anchor" style="--pr-x:${10+20*i}%;--pr-y:${[55,53,59,54,58][i]}%;--pr-tilt:${[-8,4,-6,5,-7][i]}deg;--tint:${s.color}" title="${s.name}" aria-label="${s.name}" data-show="${i}">${face(s)}</button>`).join('')
$('lineup').innerHTML = shows.map((s,i) => `<button data-show="${i}" style="--tint:${s.color}"><time>${s.time} AM</time>${s.name}</button>`).join('')

function backdrop(s) {
  if (s.id !== 'jet') return `<use href="#world-${s.id}"/>`
  const buildings = [90,50,122,35,80,65,89,115,49,80,137,42,105,85].map((h,i)=>`M${i*61} ${450-h}h57V530h-57Z`).join('')
  return `<g transform="translate(570 214)" opacity=".47" fill="white">
    ${Array.from({length:18},(_,i)=>`<path d="M0 0L-100-920H80Z" transform="rotate(${i*20})"/>`).join('')}
  </g>
  <g transform="translate(-40 -5) skewX(6)"><path d="${buildings}" fill="#281063" opacity=".72"/><path d="${buildings}" fill="url(#glass)"/></g>`
}

// One foreground drawing per comic beat. The screen and exports share the same art.
function comicProps(id, frame) {
  const draw = (item,x,y,tilt=0,size=1) =>
    `<use href="#${item}" transform="translate(${x} ${y}) rotate(${tilt}) scale(${size})"/>`
  const label = (text, x, y, tilt, fill, size) =>
    `<text transform="translate(${x} ${y}) rotate(${tilt})" text-anchor="middle" font-family="Arial Black, sans-serif" font-weight="900" font-size="${size}" fill="${fill}" stroke-width="${size/9}" paint-order="stroke">${text}</text>`
  const art = {
    jet: [
      draw('parcel',551,337,-11,1.14),
      draw('lunar',0,0)+draw('parcel',558,304,9,1.33),
      draw('lunar',0,0)+draw('parcel',702,341,-5,.67)+draw('coin',497,307,-17,1.18)
    ],
    zap: [
      draw('battery',554,336,-9),
      draw('plug',507,312,-18)+draw('star',692,322,6,1.07),
      draw('toast',516,309,-12,1.09)+`<path d="M422 227l-26-21m59 3-7-30m-25 75-39-4" stroke="#fff"/>`
    ],
    mist: [
      draw('test',555,329,-10)+label('?',556,363,-10,'#8140de',89),
      label('BOO!',565,357,-9,'#dcff47',116),
      draw('test',502,315,9,1.12)+label('A+',503,347,-13,'#ff4075',71)
    ],
    reef: [
      draw('mic',533,310,28),
      draw('drum',479,97,-13,.8)+draw('drum',684,345,16,.65)+draw('bubble',517,353,0,1.2),
      draw('shell',509,313,-7,1.12)+`<path d="M445 219l-13-26m-9 45-32-12m37 39-21 3" stroke="#fff"/>`
    ],
    pico: [
      draw('pizza',563,334,13,1.1),
      draw('pizza',544,310,-12)+draw('hand',422,30,3,1.34),
      `<path fill="#f8de9b" d="M-20 365L820 273V536H-20Z"/><path d="M339 422L415 337 721 309 810 394Z" fill="#f85768"/><path d="M402 399L438 353 708 333 743 379Z" fill="#b73e59"/>`+draw('pizza',555,355,-8,.65)
    ]
  }
  return `<g stroke="#1b103a" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" fill="#fff962">${art[id][frame]}</g>`
}

function poster(s, title, frame) {
  const [top, bottom] = s.name.toUpperCase().split(' ')
  const comic = frame !== undefined
  const space = s.id === 'jet' && frame > 0
  const pose = comic
    ? ['translate(593 160) rotate(-8) scale(1.3)','translate(655 157) rotate(16) scale(1.12)','translate(619 172) rotate(-10) scale(1.47)'][frame]
    : 'translate(575 213) rotate(-11) scale(1.64)'
  const suit = {
    jet: `
      <path fill="${s.color}" stroke="#140d32" stroke-width="6" d="M-58 69Q-99 90-119 220L-133 340H126L108 220Q78 90 39 60Z"/>
      <path fill="#160b38" d="M-55 75L14 136 41 70Z"/>`,
    zap: `
      <path fill="#287bda" stroke="#140d32" stroke-width="6" d="M-26 62H27V110H-26Z"/>
      <path fill="#6ee9ff" stroke="#140d32" stroke-width="6" d="M-81 115L-53 96H53L81 115V360H-81Z"/>
      <path fill="#287bda" stroke="#140d32" stroke-width="6" d="M-81 173H81V195H-81Z"/>
      <path fill="#ffec55" stroke="#140d32" stroke-width="4" d="M-5 102L-24 134H-4L-10 160 21 122H5L17 102Z"/>`,
    pico: `
      <path fill="#39cfd6" stroke="#140d32" stroke-width="7" d="M-47 79H40L95 235V360H-97V235Z"/>
      <ellipse cy="84" rx="72" ry="19" fill="#aaf8ff" stroke="#140d32" stroke-width="5"/>
      <path fill="#b6e628" stroke="#140d32" stroke-width="5" d="M-17 58V87H14V58Z"/>`
  }
  return `<svg class="poster" viewBox="0 0 800 430" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <rect x="-20" y="-100" width="840" height="630" fill="${s.color}"/>
    ${space ? '<rect x="-20" y="-100" width="840" height="630" fill="url(#cosmos)"/><rect x="-20" y="-100" width="840" height="630" fill="url(#sky)"/>' : backdrop(s)}
    <rect x="-20" y="-100" width="840" height="630" fill="url(#specks)"/>
    ${s.id==='mist'||comic?'':`<use href="#wham" transform="translate(566 220) rotate(8) scale(${s.id==='jet'?'2.33 1.92':'1.94 1.65'})" fill="${s.accent}" stroke="#130d32" stroke-width="3"/>`}
    <g transform="${pose}">
      ${suit[s.id] || ''}
      <use href="#${s.id}"/>
    </g>
    ${comic ? comicProps(s.id,frame) : ''}
    ${!comic && (s.id==='jet'||s.id==='zap') ? `<g fill="white" stroke="#20133e" stroke-width="3">
    <use href="#star" transform="translate(405 53) rotate(24) scale(.77)"/><use href="#star" transform="translate(755 320) rotate(8) scale(.75)"/><use href="#star" transform="translate(366 308) scale(.47)"/></g>` : ''}
    ${title?`<g transform="translate(213 190) rotate(-10) skewX(-14)" fill="#170b38" stroke="#170b38" stroke-linejoin="round">
      <path d="M-201-86L-37-65 154-99 123-41 207-41 158 27 177 73 52 64 6 100-175 72-155 16Z" stroke-width="10"/>
      <g text-anchor="middle" font-family="Arial Black, sans-serif" font-weight="1000" font-size="105" letter-spacing="-6" stroke-width="12" paint-order="stroke">
        <text x="0" y="-9" textLength="298" lengthAdjust="spacingAndGlyphs" fill="white">${top}</text>
        <text x="0" y="74" textLength="321" lengthAdjust="spacingAndGlyphs" fill="url(#gold)">${bottom}!</text>
      </g>
    </g>`:''}
  </svg>`
}
function render() {
  const s = shows[channel]
  const slug = s.name.toLowerCase().replace(' ','-')
  const screen = $('screen')
  document.querySelectorAll('[data-show]').forEach(b=>b.setAttribute('aria-pressed', +b.dataset.show === channel))
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed', b.dataset.mode === mode))
  const tune = `SATURDAY • ${s.time} AM`
  const scene = (label,txt,action) => poster(s,false,mode==='comic' ? panel : undefined) + `<div class="on-screen"><h2 class="tag">${label}</h2><p class="caption">${txt}</p>${action}</div>`
  if (mode==='show') {
    screen.innerHTML = poster(s,true)+`<div class="on-screen" style="justify-content:space-between"><h2 class="tag"><span class="sr-only">${s.name} </span>${tune}</h2>
      <div class="screen-links">
       <a class="action pr-button" href="${slug}/index.html" aria-label="${s.name} show page">Show page ►</a>
       <button class="action pr-button" data-open><span>Read<span class="long"> the</span> comic!</span></button>
      </div></div>`
  } else if (mode==='guide') {
    screen.innerHTML = `<div class="guide"><h2><a href="schedule.html">Full Saturday schedule ►</a></h2>${shows.map((show,i)=>`<button data-show="${i}" style="--tint:${show.color}"><time>${show.time} AM</time>${face(show)}<span>${show.name}</span><small>${show.episode}</small></button>`).join('')}</div>`
  } else if (mode==='comic') {
    screen.innerHTML = scene(`<a href="${slug}/comic.html">${s.episode} • ${panel+1}/3</a>`, s.story[panel], `<button class="action pr-button" data-turn>${panel===2?'Back to show':'Next panel ►'}</button>`)
  } else {
    const file = poster(s,true).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="860" ').replace('<rect', $('art').querySelector('defs').outerHTML+'<rect')
    screen.innerHTML = scene(`<a href="downloads.html#${slug}">MORE FREEBIES ►</a>`, s.name+' for your desktop! Pick a face above for more.',`<a class="action pr-button" download="${s.id}.svg" href="data:image/svg+xml;charset=utf-8,${encodeURIComponent(file)}">Save picture ↓</a>`)
  }
  $('update').textContent = mode==='guide'?'Saturday TV Guide':s.name+' '+(mode==='comic'?s.episode+' '+s.story[panel]:mode==='show'?tune:'wallpaper')
}
function drawTV() {
  render()
  history.replaceState({tv:{channel,mode,panel}},'')
}
const channels = $('channels')
channels.options = {
  items:shows, end:'wrap', initial:channel,
  previous:$('prev'), next:$('next'), position:$('tuned'),
  format:number=>'CH 0'+number,
  change(_,index) {
    // The first draw restores the saved panel. Later tunes start at panel one.
    if(channels.controller){
      panel=0
      if(mode==='guide') mode='show'
    }
    channel=index
    drawTV()
  }
}
document.querySelector('main').addEventListener('click', e => {
  const b=e.target.closest('button')
  if (!b || channels.contains(b)) return
  const focus = $('screen').contains(b) || (e.detail === 0 && b.matches('[data-mode]'))
  if (b.dataset.show!=null) {
    if (b.closest('#lineup')) mode='show'
    channels.controller.select(+b.dataset.show)
  } else {
    if (b.hasAttribute('data-turn') && panel<2) panel++
    else {
      panel=0
      if (b.dataset.mode) mode=b.dataset.mode
      else if (b.hasAttribute('data-open')) mode='comic'
      else if (b.hasAttribute('data-turn')) mode='show'
    }
    drawTV()
  }
  if (focus) {
    const target = $('screen').querySelector('[data-show="'+channel+'"]') || $('screen').querySelector('.action')
    target?.focus()
  }
})
