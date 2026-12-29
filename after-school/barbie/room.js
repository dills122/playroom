(() => {
  const get = id => document.getElementById(id)
  const root = document.querySelector('main')
  const map = get('map')
  const hints = get('hints')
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
      if(!dialog.open && focusLost && map.controller?.report.fallback)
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
  map.options = {
    project:{
      format:'playroom-connected', version:1, title:'My room', parameter:'Light', value:0,
      wide:{width:1536,height:1024,layers}
    },
    activate: visit,
    decorate(button, layer){
      button.removeAttribute('aria-pressed')
      if(!menu.get(layer.key).dataset.page) button.setAttribute('aria-haspopup','dialog')
      button.parentElement.dataset.title = layer.label
    },
    change({fallback,width}) {
      // Move focus before hiding either control. Keep the board measurable on resize.
      const focused = document.activeElement
      if(fallback){
        if(map.contains(focused)) menu.get(focused.dataset.key)?.focus()
        else if(focused === hints) get('surprise').focus()
      }
      map.classList.toggle('menu-only', fallback)
      hints.hidden = fallback
      // Keep the captions readable even when the map is scaled to phone size.
      if(!fallback) map.style.setProperty('--caption-size', Math.max(31, 12 * width / map.clientWidth)+'px')
    }
  }
  hints.onclick = () => {
    const show = map.classList.toggle('show')
    hints.setAttribute('aria-pressed', String(show))
  }
  get('surprise').onclick = () => {
    const undiscovered = [...menu.keys()].filter(id => !visited.has(id))
    const choices = undiscovered.length ? undiscovered : [...menu.keys()]
    visit(choices[Math.floor(Math.random()*choices.length)])
  }

  const front = get('postcard').querySelector('img')
  function flip(toBack){
    front.hidden = toBack
    get('note').hidden = !toBack
    get('picnic').hidden = !toBack
    get('flip').textContent = toBack ? 'See front' : 'Flip it over'
  }
  get('flip').onclick = () => flip(!front.hidden)
  get('postcard').onclose = () => flip(false)

  const stickers = [...get('stickers').querySelectorAll('button')]
  function decorateDiary(choice){
    const symbol = choice?.querySelector('use').getAttribute('href').slice(1) || ''
    keepsakes.write('sticker',symbol)
    for(const item of stickers) item.setAttribute('aria-pressed', String(item === choice))
    for(const decal of root.querySelectorAll('.decal')){
      decal.toggleAttribute('hidden', !choice)
      if(choice) decal.querySelector('use').setAttribute('href', choice.querySelector('use').getAttribute('href'))
    }
    get('peel').disabled = !choice
  }
  for(const item of stickers) item.onclick = () => decorateDiary(item)
  get('peel').onclick = () => {
    const previous = get('stickers').querySelector('[aria-pressed="true"]')
    decorateDiary(null)
    previous?.focus()
  }

  const messages = ['Purrrr! One more time?', 'She’s making biscuits on my best sweater.', 'Zzz… she’s out like a light!']
  let scratch = 0
  get('pet').onclick = () => {
    get('purr').textContent = messages[scratch++ % messages.length]
    get('pet').textContent = scratch % messages.length ? 'Scratch her ears' : 'Wake her gently'
  }

  const { colors, palettes } = keepsakes
  let top = 0, skirt = 1
  function dress(){
    const savedTop = keepsakes.write('top',top)
    const savedSkirt = keepsakes.write('skirt',skirt)
    const saved = savedTop && savedSkirt
    // Only the two palette indexes travel with this link. No names or typed text.
    get('pocket-link').href = 'paper-pocket.html' + (saved ? '' : '#outfit='+top+','+skirt)
    get('top').setAttribute('fill',colors[top][1])
    get('skirt').setAttribute('fill',colors[skirt][1])
    get('outfit-description').textContent = 'A ' + colors[top][0] + ' top with a ' + colors[skirt][0] + ' skirt.' +
      (saved ? '' : ' This tab can’t save colors. The pocket link carries them instead.')
  }
  get('change-top').onclick = () => {top = (top+1)%colors.length; dress()}
  get('change-skirt').onclick = () => {skirt = (skirt+1)%colors.length; dress()}

  const disc = get('label')
  let palette = 0
  for(let i=0;i<12;i++){
    const petal = document.createElementNS(disc.namespaceURI,'path')
    petal.setAttribute('d','M180 180Q111 9 180 8Q249 9 180 180')
    petal.setAttribute('transform','rotate('+ i*30 +' 180 180)')
    get('petals').append(petal)
  }
  function updateLabel(){
    const title = get('cd-name').value.trim() || 'My Mix'
    keepsakes.write('cd-title',get('cd-name').value)
    keepsakes.write('cd',palette)
    get('cd-title').textContent = title
    get('cd-title').setAttribute('font-size', Math.min(30, 243/(title.length*.8)))
    disc.querySelector('path').setAttribute('fill',palettes[palette][0])
    get('petals').setAttribute('fill',palettes[palette][1])
    const svg = new XMLSerializer().serializeToString(disc)
    get('save').href = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
  }
  get('cd-name').oninput = updateLabel
  get('recolor').onclick = () => {palette = (palette+1)%palettes.length; updateLabel()}
  function refreshRoom(event){
    if(event.persisted) map.controller?.refresh()
    const badge = keepsakes.sticker()
    decorateDiary(stickers.find(item => item.querySelector('use').getAttribute('href') === '#'+badge))
    top = keepsakes.color('top')
    skirt = keepsakes.color('skirt',1)
    dress()
    palette = keepsakes.color('cd')
    get('cd-name').value = keepsakes.read('cd-title','Malibu Mix').slice(0,16)
    updateLabel()
    restore()
  }
  window.addEventListener('pageshow',refreshRoom)
})()
