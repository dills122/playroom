const $ = s => document.querySelector(s)
const find = id => shows.find(s=>s.id===id)
const dialog = $('dialog')
const art = s => '<svg viewBox="0 0 100 100" aria-hidden="true" stroke-width="3.5" stroke="#1b1237" stroke-linejoin="round"><use href="#'+s.id+'"/></svg>'
const thumb = s => '<i class="hex" style="--t:'+s.color+'">'+art(s)+'</i>'
const shelf = Playroom.collection(shows.map(s=>s.id),{key:'nick-favorites-04'})

function refresh(){
  if($('#saved')) $('#saved').textContent = shelf.size ? '★ '+shelf.size+' of 9 shows saved.' : 'Pick a face above and save a favorite show!'
  document.querySelectorAll('[data-star]').forEach(b=>{
    const saved=shelf.has(b.dataset.star)
    b.textContent=saved?'★ Unsave':'☆ Save to myNick'
    b.setAttribute('aria-pressed',String(saved))
  })
}
refresh()
let start = 0
function portraits(){
  $('#faces').innerHTML=shows.map((_,i)=>{
    const s = shows[(i+start)%shows.length]
    return '<a href="show-' +s.id+ '.html" title="'+s.name+'" aria-label="'+s.name+'" style="--t:'+s.color+'" data-id="'+s.id+'">'+art(s)+'</a>'
  }).join('')
}
portraits()

const search = $('input[type=search]')
if($('#catalog')){
  $('#tonight').innerHTML=shows.slice(0,4).map(s =>
    '<a href="episode-'+s.id+'-2.html"><small>'+s.time+'</small>'+s.name+'</a>'
  ).join('')
  const catalog=Playroom.catalog(shows,{
    list:$('#catalog'),search,rankBy:'name',
    render(s){
      const game = !search.value && !['egg','zap','mint'].includes(s.id)
      const card = document.createElement(game?'button':'a')
      if(!game) card.href='show-'+s.id+'.html'
      card.className='entry'
      card.dataset.id=s.id
      card.toggleAttribute('data-game',game)
      card.innerHTML='<strong>'+(game?'<svg aria-hidden="true"><use href="#joy"/></svg> GAMES':'★ SHOWS')+
        '<em>▶ '+(game?'PLAY':'MEET THE STAR')+'</em></strong><span>'+thumb(s)+'<small><b>'+(game?s.title:s.name)+'</b>'+(game?s.info:s.blurb)+'</small></span>'
      return card
    },
    change(results){
      $('#status').hidden = !search.value
      $('#status b').textContent = 'Shows ('+results.length+')'
      $('#empty').hidden = results.length>0
      $('#empty').textContent = 'No matching shows. Hit Go! to search episodes and Nick Buzz too.'
    }
  })
  catalog.update()
  $('#status button').onclick = ()=>{
    search.value=''
    catalog.update()
    search.focus()
  }
  window.addEventListener('pageshow',()=>catalog.update())
}
function pop(title,html){
  $('#headline').textContent=title
  $('#panel').innerHTML=html
  if(!dialog.open) dialog.showModal()
  else $('dialog form button').focus()
}
function profile(s){
  pop(s.name,thumb(s)+'<b>'+s.time+' on Nick</b><p>'+s.blurb+'</p><button class="pr-button" data-game data-id="'+s.id+'">Play '+s.title+'</button><button class="pr-button" data-star="'+s.id+'">'+(shelf.has(s.id)?'★ Unsave':'☆ Save to myNick')+'</button><a href="show-'+s.id+'.html">Show HQ &amp; episode guide ▶</a>')
  refresh()
}
const button = (label,attr) => '<button class="pr-button" '+attr+'>'+label+'</button>'
function play(s){
  if(s.id==='fin') return waveRide(0)
  pop(s.title,thumb(s)+'<p>'+s.question+'</p>'+s.options.map((o,i)=>button(o,'data-choice="'+i+'" data-round="'+s.id+'"')).join(''))
}
function waveRide(stage){
  const lanes=['Left','Middle','Right']
  const safe=[1,2,0,1,2]
  const win=stage===safe.length
  const water = '<div class="water" aria-hidden="true"><span style="left:'+(stage>0 ? [17,50,83][safe[stage-1]]:50)+'%">'+art(shows[0])+'</span></div>'
  pop('Slime Surf!',water+(win?'<p>Perfect run! Fin wins the Golden Surfboard.</p>'+button('Ride again','data-id="fin" data-game')+button('Meet Fin','data-id="fin"'):
   '<p>Wave '+(stage+1)+' of '+safe.length+' • '+stage*100+' points</p>Pick the clear lane. Dodge the rocks!<div class="lanes">'+lanes.map((l,i)=>'<button aria-label="'+l+(i===safe[stage]?' clear':' rocks')+'" data-lane="'+(i===safe[stage]?stage+1:-1)+'"><b>'+(i===safe[stage]?'≈≈≈':'▲▲▲')+'</b>'+l+'</button>').join('')+'</div>'))
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b) return
  const d=b.dataset
  if(d.lane){
    if(d.lane==='-1') pop('Wipeout!',thumb(shows[0])+'<p>Fin hit the rocks!</p>'+button('Ride again','data-id="fin" data-game'))
    else waveRide(Number(d.lane))
  }
  if(d.shift){start=(start+Number(d.shift)+shows.length)%shows.length;portraits()}
  if(d.id) b.hasAttribute('data-game') ? play(find(d.id)) : profile(find(d.id))
  if(d.what==='poll'){
    const target = poll.hidden ? changeVote : poll.querySelector(':checked') || poll.querySelector('input')
    target.focus({preventScroll:true})
    $('#poll').scrollIntoView({block:'nearest'})
  }
  if(d.what==='surprise') play(shows[Math.floor(Math.random()*shows.length)])
  if(d.star){
    shelf.toggle(d.star)
    refresh()
    document.dispatchEvent(new Event('favoriteschange'))
  }
  if(d.round){
    const s=find(d.round)
    const won=Number(d.choice)===s.answer
    const n=won?shows[(shows.indexOf(s)+1)%shows.length]:s
    pop(s.title,thumb(s)+'<p>'+(won?'You got it! '+s.options[s.answer]+' is right.':'Oops, you got slimed!')+'</p>'+
      button(won?'Next game ▶':'Try again','data-game data-id="'+n.id+'"')+button('Meet the star','data-id="'+s.id+'"'))
  }
})
window.addEventListener('pageshow',()=>{
  shelf.refresh()
  refresh()
  document.dispatchEvent(new Event('favoriteschange'))
})
const poll=$('#poll form'),results=$('#results')
const changeVote=$('#results button')
if(poll) poll.onsubmit = e=>{
  e.preventDefault()
  const vote=poll.querySelector(':checked')
  $('#pick b').textContent=vote.labels[0].textContent.trim()+'!'
  $('main').dataset.pool=vote.value
  poll.hidden=true
  results.hidden=false
  changeVote.focus({preventScroll:true})
  $('#results').scrollIntoView({block:'nearest'})
}
if(changeVote) changeVote.onclick=()=>{
  results.hidden=true
  poll.hidden=false
  poll.querySelector(':checked').focus({preventScroll:true})
  poll.scrollIntoView({block:'nearest'})
}
