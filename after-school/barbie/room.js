(() => {
  const get = id => document.getElementById(id)
  const root = document.querySelector('main')
  const map = get('map')
  const hints = get('hints')
  if(!window.Playroom?.worlds) return
  const world = Playroom.worlds(root, { history: false })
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
  // Record either link before navigation. Worlds opens the menu’s dialogs.
  get('room').addEventListener('click', event => {
    const item = event.target.closest('a[data-key],nav [data-pr-open]')
    if(!item || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    remember(item.dataset.key)
    if(item.dataset.prOpen) history.pushState({...history.state,fromRoom:true},'','#'+item.dataset.key)
  })
  // A room link can point straight to a keepsake, including from another story.
  function restore(){
    const key = location.hash.slice(1)
    if(menu.get(key)?.dataset.prOpen){
      remember(key)
      world.open(key)
    } else root.querySelector('dialog[open]')?.close()
  }
  window.addEventListener('popstate',restore)
  window.addEventListener('hashchange',restore)
  for(const dialog of root.querySelectorAll('dialog')){
    dialog.addEventListener('close',()=>{
      // The opener can disappear while the dialog is open on a rotating phone.
      const focusLost = document.activeElement === document.body || dialog.contains(document.activeElement)
      if(!dialog.open && focusLost && map.classList.contains('menu-only'))
        menu.get(dialog.id)?.focus()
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
  const front = get('postcard').querySelector('img')
  const card = cycle('flip',[false,true],{
    last:'See front',
    change(back){
      front.hidden = back
      get('note').hidden = get('picnic').hidden = !back
    }
  })
  get('postcard').onclose = () => card.controller.reset()

  const drawer = get('stickers')
  function decorateDiary(key){
    const decal = root.querySelector('.decal')
    decal.toggleAttribute('hidden', !key)
    if(key) decal.querySelector('use').setAttribute('href','#'+key)
    get('peel').disabled = !key
  }
  drawer.options = {
    active:-1,
    change(_,choice){
      keepsakes.write('sticker',choice.dataset.key)
      decorateDiary(choice.dataset.key)
    }
  }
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
  function paletteCycle(button,key,items,repaint){
    return cycle(button,items,{
      initial:false,
      change(_,index){
        repaint(keepsakes.write(key,index))
      }
    })
  }
  const topCycle = paletteCycle('change-top','top',colors,dress)
  const skirtCycle = paletteCycle('change-skirt','skirt',colors,dress)

  const disc = get('label')
  const cdCycle = paletteCycle('recolor','cd',palettes,updateLabel)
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
    topCycle.controller.select(data.top,{silent:true})
    skirtCycle.controller.select(data.skirt,{silent:true})
    cdCycle.controller.select(data.cd,{silent:true})
    dress(keepsakes.saved())
    get('cd-name').value = data['cd-title'] ?? 'Malibu Mix'
    updateLabel()
    restore()
  }
  document.addEventListener('DOMContentLoaded',()=>{
    const hosts = [map,drawer,drawer.closest('pr-grid'),card,cat,topCycle,skirtCycle,cdCycle]
    window.Playroom?.whenReady?.(hosts,()=>{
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
