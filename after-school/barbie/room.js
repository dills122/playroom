(() => {
  const get = id => document.getElementById(id)
  const root = document.querySelector('main')
  const map = get('map')
  const hints = get('hints')
  if(!window.Playroom?.worlds) return
  const world = Playroom.worlds(root, { history: false })
  const menu = new Map([...root.querySelectorAll('nav > *')].map(item => {
    if(item.dataset.prOpen) item.setAttribute('aria-haspopup','dialog')
    return [item.dataset.prOpen || item.dataset.page,item]
  }))
  const visited = new Set(history.state?.discoveries || [])
  function remember(id){
    visited.add(id)
    history.replaceState({...history.state,discoveries:[...visited]},'')
  }
  function visit(id){
    const item = menu.get(id)
    remember(id)
    if(item.dataset.page) return location.assign(item.href)
    history.pushState({...history.state,fromRoom:true},'','#'+id)
    world.open(id)
  }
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
  root.querySelector('nav').addEventListener('click',event=>{
    const item = event.target.closest('button,a')
    if(item?.dataset.page) remember(item.dataset.page)
    if(item?.dataset.prOpen){
      event.preventDefault()
      visit(item.dataset.prOpen)
    }
  })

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
  // The world puts a transparent layer directly over the picture. The labels
  // share the resolved control centers but remain outside the clipped buttons.
  const labels = new Map(layers.map(({key,label})=>{
    const tag = document.createElement('span')
    tag.textContent = label
    tag.dataset.spot = key
    root.querySelector('.labels').append(tag)
    return [key,tag]
  }))
  map.options = {
    project:{
      format:'playroom-connected', version:1, title:'My room', parameter:'Light', value:0,
      wide:{width:1536,height:1024,layers}
    },
    activate: visit,
    decorate(button, layer){
      button.removeAttribute('aria-pressed')
      if(!menu.get(layer.key).dataset.page) button.setAttribute('aria-haspopup','dialog')
      const tag = labels.get(layer.key)
      button.onpointerenter = e => tag.classList.toggle('hover',e.pointerType === 'mouse')
      button.onpointerleave = () => tag.classList.remove('hover')
      button.onfocus = () => tag.classList.toggle('focused',button.matches(':focus-visible'))
      button.onblur = () => tag.classList.remove('focused')
    },
    change({fallback,width,height,controls}) {
      // Without world.css the overlay would start below the picture.
      fallback ||= getComputedStyle(get('room')).display !== 'grid'
      // Move focus before hiding either control. Keep the board measurable on resize.
      const focused = document.activeElement
      if(fallback){
        if(map.contains(focused)) menu.get(focused.dataset.key)?.focus()
        else if(focused === hints) get('surprise').focus()
      }
      map.classList.toggle('menu-only', fallback)
      hints.hidden = fallback
      for(const {key,center,box} of controls){
        const label = labels.get(key)
        label.style.left = 100 * center.x / width + '%'
        label.style.top = 100 * (center.y + .78 * (box.bottom - center.y)) / height + '%'
      }
    }
  }
  map.addEventListener('pr-ready', () => get('room').classList.add('interactive'))
  hints.onclick = () => {
    const show = map.classList.toggle('show')
    hints.setAttribute('aria-pressed', String(show))
  }
  get('surprise').onclick = () => {
    const undiscovered = [...menu.keys()].filter(id => !visited.has(id))
    const choices = undiscovered.length ? undiscovered : [...menu.keys()]
    visit(choices[Math.floor(Math.random()*choices.length)])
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
  const stickers = [...drawer.querySelectorAll('button')]
  function decorateDiary(choice){
    const href = choice?.querySelector('use').getAttribute('href')
    for(const decal of root.querySelectorAll('.decal')){
      decal.toggleAttribute('hidden', !href)
      if(href) decal.querySelector('use').setAttribute('href',href)
    }
    get('peel').disabled = !href
  }
  drawer.options = {
    active:-1,
    change(index,choice){
      keepsakes.write('sticker',choice.querySelector('use').getAttribute('href').slice(1))
      decorateDiary(choice)
    }
  }
  get('peel').onclick = () => {
    const previous = drawer.querySelector('[aria-pressed="true"]')
    drawer.controller(-1)
    keepsakes.write('sticker','')
    decorateDiary(null)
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
      initial:keepsakes.data[key],
      change(_,index){
        if(index !== keepsakes.data[key]) repaint(keepsakes.write(key,index))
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
  window.addEventListener('pageshow',event=>{
    if(!map.controller) return
    if(event.persisted){
      keepsakes.refresh()
      map.controller.refresh()
    }
    const data = keepsakes.data
    const i = stickers.findIndex(item => item.querySelector('use').getAttribute('href') === '#'+data.sticker)
    drawer.controller(i)
    decorateDiary(stickers[i])
    topCycle.controller.select(data.top)
    skirtCycle.controller.select(data.skirt)
    dress(keepsakes.saved())
    cdCycle.controller.select(data.cd)
    get('cd-name').value = data['cd-title'] ?? 'Malibu Mix'
    updateLabel()
    restore()
  })
})()
