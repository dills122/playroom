(() => {
  const get = id => document.getElementById(id)
  const root = document.querySelector('main')
  const map = get('map')
  const hints = get('hints')
  if(!window.Playroom?.worlds) return
  const nav = root.querySelector('nav')
  const menu = new Map([...nav.children].map(item => {
    const {prOpen, page} = item.dataset
    if(prOpen){
      item.setAttribute('aria-haspopup','dialog')
      item.setAttribute('aria-controls',prOpen)
    }
    item.dataset.key = prOpen || page
    return [item.dataset.key,item]
  }))
  const visited = new Set(history.state?.discoveries || [])
  function remember(id){
    visited.add(id)
    history.replaceState({...history.state,discoveries:[...visited]},'')
  }
  const world = Playroom.worlds(root, {
    history:false, returnTarget:id => menu.get(id),
    onActivate({id,opener}){
      remember(id)
      if(opener) history.pushState({...history.state,fromRoom:true},'','#'+id)
    }
  })
  // Calendar and diary are ordinary links, outside the world's dialog routes.
  get('room').addEventListener('click', event => {
    const item = event.target.closest('a[data-key]')
    if(!item || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    remember(item.dataset.key)
  })
  // A room link can point straight to a keepsake, including from another story.
  function restore(){
    const key = location.hash.slice(1)
    if(!world.open(key)) root.querySelector('dialog[open]')?.close()
  }
  window.addEventListener('popstate',restore)
  window.addEventListener('hashchange',restore)
  for(const dialog of root.querySelectorAll('dialog')){
    dialog.addEventListener('close',()=>{
      if(location.hash !== '#'+dialog.id || dialog.open) return
      if(history.state?.fromRoom) history.back()
      else history.replaceState(history.state,'',location.href.split('#')[0])
    })
  }
  // Positions use the coordinates of the original room illustration.
  const targets = [
    ['portrait', 196, 213, 384, 415, 'ellipse'],
    ['planner', 565, 257, 320, 344],
    ['postcard', 973, 244, 404, 456],
    ['style', 1357, 348, 343, 581],
    ['mix', 174, 549, 339, 249, 'ellipse'],
    ['drawer', 158, 803, 296, 250],
    ['diary', 748, 810, 406, 314],
    ['kitty', 1324, 795, 397, 285, 'ellipse']
  ]
  const layers = targets.map(([key,x,y,width,height,shape='box']) => ({
    key, x, y, width, height, shape, type:'control', destination:key,
    label:menu.get(key).textContent, bare:true, caption:''
  }))
  map.options = {
    project:{
      format:'playroom-connected', version:1, title:'My room', parameter:'Light', value:0,
      wide:{width:1536,height:1024,layers}
    },
    directory:{root:nav, mode:'commands'},
    // Pin the date to the planner's lower edge or the headboard beneath it.
    // When neither fits, Connected hands focus to the Calendar link below.
    attachments: Playroom.safePlacement ? [{
      key:'planner', element:get('open-planner'), offsetY:.27,
      placement:Playroom.safePlacement({alternatives:[{name:'headboard',x:.37,y:.46}]})
    }] : [],
    hints:root.querySelector('.labels'),
    change({fallback}){
      // Connected handles its own fallback. A missing world stylesheet can
      // also put the map below the picture, outside Connected’s frame.
      if(!fallback && getComputedStyle(get('room')).display !== 'grid'){
        const focused = document.activeElement
        if(map.contains(focused)) menu.get(focused.dataset.key)?.focus()
        fallback = true
      }
      if(fallback && document.activeElement === hints) get('surprise').focus()
      map.classList.toggle('menu-only', fallback)
      hints.hidden = fallback
    }
  }
  hints.onclick = () => {
    const show = map.classList.toggle('show')
    hints.setAttribute('aria-pressed', String(show))
  }
  get('surprise').onclick = () => {
    const items = [...menu.values()]
    const newItems = items.filter(item => !visited.has(item.dataset.key))
    const choices = newItems.length ? newItems : items
    choices[Math.floor(Math.random()*choices.length)].click()
  }

  // Configure hosts before elements.js upgrades the document.
  function cycle(id, items, options){
    const next = get(id)
    const host = next.closest('pr-sequence')
    host.options = {items, next, end:'wrap', ...options}
    return host
  }
  const card = cycle('flip',['front','back'],{last:'See front'})

  const drawer = get('stickers')
  function decorateDiary(key){
    const decal = root.querySelector('.decal')
    decal.toggleAttribute('hidden', !key)
    if(key) decal.querySelector('use').setAttribute('href','#'+key)
    get('peel').disabled = !key
  }
  drawer.options = {active:-1}
  drawer.addEventListener('pr-change', ({detail}) => {
    const sticker = detail.args[1].dataset.key
    keepsakes.write('sticker',sticker)
    decorateDiary(sticker)
  })
  get('peel').onclick = () => {
    const previous = drawer.querySelector('[aria-pressed="true"]')
    drawer.controller.select(-1)
    keepsakes.write('sticker','')
    decorateDiary('')
    previous?.focus()
  }

  const purr = get('purr')
  const cat = cycle('pet',[purr.textContent,'Purrrr! One more time?', 'She’s making biscuits on my best sweater.', 'Zzz… she’s out like a light!'],{
    caption:purr, last:'Wake her gently', end:()=>cat.controller.select(1)
  })

  const { colors, palettes } = keepsakes
  function dress(saved){
    const {top,skirt} = keepsakes.data
    // Only palette numbers travel with this link. No names or typed text.
    get('pocket-link').href = 'paper-pocket.html' + (saved ? '' : '#outfit='+top+','+skirt)
    get('top').setAttribute('fill',colors[top][1])
    get('skirt').setAttribute('fill',colors[skirt][1])
    get('outfit-description').textContent = 'A ' + colors[top][0] + ' top with a ' + colors[skirt][0] + ' skirt.' +
      (saved ? '' : ' This tab can’t save colors. The pocket link carries them instead.')
  }
  const disc = get('label')
  const swatches = [
    keepsakes.palette(get('change-top'),'top',dress),
    keepsakes.palette(get('change-skirt'),'skirt',dress),
    keepsakes.palette(get('recolor'),'cd',updateLabel)
  ]
  for(let i=0;i<12;i++){
    const petal = document.createElementNS(disc.namespaceURI,'path')
    petal.setAttribute('d','M180 180Q111 9 180 8Q249 9 180 180')
    petal.setAttribute('transform','rotate('+ i*30 +' 180 180)')
    get('petals').append(petal)
  }
  function updateLabel(){
    const title = get('cd-name').value.trim() || 'My Mix'
    const palette = keepsakes.data.cd
    get('cd-title').textContent = title
    get('cd-title').setAttribute('font-size', Math.min(30, 243/(title.length*.8)))
    disc.querySelector('path').setAttribute('fill',palettes[palette][0])
    get('petals').setAttribute('fill',palettes[palette][1])
    const svg = new XMLSerializer().serializeToString(disc)
    get('save').href = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
  }
  get('cd-name').oninput = () => {
    keepsakes.write('cd-title',get('cd-name').value)
    updateLabel()
  }
  function restoreCrafts(){
    const data = keepsakes.data
    if(!drawer.controller.selectKey(data.sticker)) drawer.controller.select(-1)
    decorateDiary(data.sticker)
    dress(keepsakes.saved())
    get('cd-name').value = data['cd-title'] ?? 'Malibu Mix'
    updateLabel()
    restore()
  }
  document.addEventListener('DOMContentLoaded',()=>{
    const hosts = [map,drawer,drawer.closest('pr-grid'),card,cat,...swatches]
    window.Playroom?.whenReady?.(hosts,()=>{
      const postcard = get('postcard')
      if (Playroom.autoLinks) {
        const links = Playroom.autoLinks(postcard)
        postcard.onclose = () => links.restore('postcard','front')
      } else {
        // Keep both faces readable if the connection script is unavailable.
        card.hidden = true
        get('note').hidden = get('picnic').hidden = false
      }
      get('room').classList.add('interactive')
      restoreCrafts()
      window.addEventListener('pageshow',event=>{
        if(!event.persisted) return
        keepsakes.refresh()
        map.controller.refresh()
        restoreCrafts()
      })
    })
  })
})()
