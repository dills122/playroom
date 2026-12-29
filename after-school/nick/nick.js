const $ = s => document.querySelector(s)
const find = id => shows.find(s=>s.id===id)
const dialog = $('dialog')
const art = s => '<svg viewBox="0 0 100 100" aria-hidden="true" stroke-width="3.5" stroke="#1b1237" stroke-linejoin="round"><use href="#'+s.id+'"/></svg>'
const thumb = s => '<i class="hex" style="--t:'+s.color+'">'+art(s)+'</i>'
const key = 'nick-favorites-04'
const notice = $('#save-notice')
const shelf = Playroom.collection(shows.map(s=>s.id),{key,notice})

// Only the printed copy should match. Keep IDs, links and quiz answers out of search.
function searchIndex(records, fields){
  const source = new Map(records.map(record=>[
    Object.fromEntries(fields.map(field=>[field,record[field]])), record
  ]))
  return {items:[...source.keys()], original:item=>source.get(item)}
}

function refresh(){
  if($('#saved')) $('#saved').textContent = shelf.size ? '★ '+shelf.size+' of 9 shows saved.' : 'Pick a face above and save a favorite show!'
  document.querySelectorAll('[data-star]').forEach(b=>{
    const id=b.dataset.star
    b.dataset.on='★ Unsave'
    b.dataset.off='☆ Save to myNick'
    b.setAttribute('aria-label','Save to myNick: '+find(id).name)
    shelf.mark(b,id)
  })
}
refresh()
$('pr-sequence').options={
  items:shows, end:'wrap',
  previous:$('[data-shift="-1"]'), next:$('[data-shift="1"]'),
  change(_,start){
    $('#faces').innerHTML=shows.map((_,i)=>{
      const s = shows[(i+start)%shows.length]
      return '<a href="show-' +s.id+ '.html" title="'+s.name+'" aria-label="'+s.name+'" style="--t:'+s.color+'" data-id="'+s.id+'">'+art(s)+'</a>'
    }).join('')
  }
}

const search = $('input[type=search]')
// Back may restore an input or select after the element's initial draw, without an input event.
function restoreCatalog(catalog,field){
  let rendered
  catalog.addEventListener('pr-change',event=>{
    if(event.target===catalog) rendered=field.value
  })
  window.addEventListener('pageshow',()=>setTimeout(()=>{
    if(rendered!==field.value) catalog.controller.update()
  }))
}
if($('#catalog')){
  $('pr-dialog').addEventListener('pr-ready',()=>{ $('#wave').disabled=false },{once:true})
  $('#tonight').innerHTML=shows.slice(0,4).map(s =>
    '<a href="episode-'+s.id+'-2.html"><small>'+s.time+'</small>'+s.name+'</a>'
  ).join('')
  const catalog=$('#catalog')
  const index=searchIndex(shows,['name','blurb','title','info'])
  catalog.options={
    items:index.items, search, rankBy:'name',
    render(item){
      const s=index.original(item)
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
  }
  $('#status button').onclick = ()=>{
    search.value=''
    catalog.controller.update()
    search.focus()
  }
  restoreCatalog(catalog,search)
}
function pop(title,html){
  $('#headline').textContent=title
  $('#panel').innerHTML=html
  if(!dialog.open){
    dialog.append(notice)
    $('pr-dialog').controller.open()
  }
  else $('dialog form button').focus()
}
function profile(s){
  pop(s.name,thumb(s)+'<b>'+s.time+' on Nick</b><p>'+s.blurb+'</p><button class="pr-button" data-game data-id="'+s.id+'">Play '+s.title+'</button><pr-favorite><button class="pr-button" data-star="'+s.id+'"></button></pr-favorite><a href="show-'+s.id+'.html">Show HQ &amp; episode guide ▶</a>')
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
  if(d.id) b.hasAttribute('data-game') ? play(find(d.id)) : profile(find(d.id))
  if(d.what==='poll'){
    const target = poll.hidden ? changeVote : poll.querySelector(':checked') || poll.querySelector('input')
    target.focus({preventScroll:true})
    $('#poll').scrollIntoView({block:'nearest'})
  }
  if(d.what==='surprise') play(shows[Math.floor(Math.random()*shows.length)])
  if(d.round){
    const s=find(d.round)
    const won=Number(d.choice)===s.answer
    const n=won?shows[(shows.indexOf(s)+1)%shows.length]:s
    pop(s.title,thumb(s)+'<p>'+(won?'You got it! '+s.options[s.answer]+' is right.':'Oops, you got slimed!')+'</p>'+
      button(won?'Next game ▶':'Try again','data-game data-id="'+n.id+'"')+button('Meet the star','data-id="'+s.id+'"'))
  }
})
dialog.addEventListener('close',()=>$('main').before(notice))
function refreshFavorites(){
  refresh()
  document.dispatchEvent(new Event('favoriteschange'))
}
document.addEventListener('pr-change',event=>{
  if(!event.target.matches('pr-favorite')) return
  // Apply the button's requested state, even if another tab saved first.
  const id=event.target.querySelector('[data-star]').dataset.star
  if(event.detail.value) shelf.add(id)
  else shelf.remove(id)
  refreshFavorites()
})
function syncFavorites(){
  shelf.refresh()
  refreshFavorites()
}
window.addEventListener('pageshow',syncFavorites)
window.addEventListener('storage',event=>{
  if(event.key===key || event.key===null) syncFavorites()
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
