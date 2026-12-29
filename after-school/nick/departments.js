// Filter the pre-rendered links. Every show, episode and day keeps its own URL.
const directory = $('#directory')
if (directory) {
  const mine = directory.hasAttribute('data-mine')
  const category = $('#category')
  const cards = Array.from(directory.children)
  const records = cards.map(el=>({id:el.dataset.show, type:el.dataset.type, el}))
  directory.options={
    items:records, saved:shelf, only:()=>mine,
    filters:category?{type:category}:{},
    render:record=>record.el,
    change(items) {
      if(category) $('#game-count').textContent=items.length+(items.length===1?' game':' games')
      if(!mine) return
      $('#saved-count').textContent=items.length+' of 9 saved'
      $('#none').hidden=items.length>0
      directory.hidden=!items.length
      refresh()
    }
  }
  function revealGame(){
    if(!category || !location.hash.startsWith('#game-')) return
    const target=cards.find(card=>'#'+card.id===location.hash)
    if(!target) return
    if(!target.isConnected){
      category.value=''
      directory.controller.update()
    }
    target.scrollIntoView({block:'center'})
  }
  if(category) {
    restoreCatalog(directory,category)
    category.addEventListener('change',()=>{
      if(location.hash && location.protocol!=='file:') history.replaceState(null,'',location.pathname)
    })
    window.addEventListener('hashchange',revealGame)
    document.querySelectorAll('.rail a[href^="games.html#"]').forEach(a=>a.addEventListener('click',()=>{
      if(!document.getElementById(a.hash.slice(1))){
        category.value=''
        directory.controller.update()
      }
    }))
  }
  if(mine) document.addEventListener('favoriteschange',()=>{
    const active=document.activeElement
    const old=Array.from(directory.children).indexOf(active.closest('.item'))
    directory.controller.update()
    if(old>=0 && !active.isConnected) {
      const dest=directory.children[Math.min(old,directory.childElementCount-1)]
      ;(dest?.querySelector('.save') || $('#none a')).focus()
    }
  })
  if(category) directory.addEventListener('pr-ready',revealGame,{once:true})
}
if($('#records')){
  const index=searchIndex(JSON.parse($('#records').textContent),['name','section','info'])
  search.value=new URLSearchParams(location.search).get('q') || ''
  const topics=$('#results-list')
  topics.options={
    items:index.items, search, rankBy:'name',
    render(item){
      const record=index.original(item)
      const a=document.createElement('a')
      a.className='hit'
      a.href=record.url
      a.innerHTML=thumb(find(record.id))+'<span><small>'+record.section+'</small><b>'+record.name+' ▶</b>'+record.info+'</span>'
      return a
    },
    change(items){
      $('#found').textContent=items.length+(items.length===1?' result':' results')+(search.value?' for “'+search.value+'”':'')
      $('#no-matches').hidden=!!items.length
    }
  }
  restoreCatalog(topics,search)
}
