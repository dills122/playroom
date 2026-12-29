(() => {
  const get = id => document.getElementById(id)
  const form = document.querySelector('[data-pattern]')
  const state = keepsakes
  const decal = document.querySelector('.my-decal use')
  const fallback = decal?.getAttribute('href')
  // Copy the chosen artwork into the print itself so the saved SVG stands alone.
  function drawSticker(group, name) {
    const symbol = get(name)
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('viewBox',symbol.getAttribute('viewBox'))
    svg.setAttribute('width','48')
    svg.setAttribute('height','48')
    svg.setAttribute('color',name === 'flower' ? 'white' : '#ff65bd')
    for(const shape of symbol.children) svg.append(shape.cloneNode(true))
    group.replaceChildren(svg)
  }
  function refresh(){
    const {sticker} = state.data
    if(decal) decal.setAttribute('href',sticker ? '#'+sticker : fallback)
    document.querySelectorAll('.pattern').forEach(svg=>{
      const id = svg.dataset.project
      const key = id==='cd-cover' ? 'cd' : id
      const palette = state.data[key] ?? 0
      const cycle = form?.querySelector('pr-sequence')?.controller
      if(cycle && cycle.index !== palette) cycle.select(palette)
      const [dark,pale] = state.palettes[palette]
      const outfit = id==='paper-pocket' && /^#outfit=([0-3]),([0-3])$/.exec(location.hash)
      const top = outfit ? Number(outfit[1]) : state.data.top
      const skirt = outfit ? Number(outfit[2]) : state.data.skirt
      const inks = {dark,pale,top:state.colors[top][1],bottom:state.colors[skirt][1]}
      for(const node of svg.querySelectorAll('[data-ink]')) node.setAttribute('fill',inks[node.dataset.ink])
      if(id==='photo-strip') drawSticker(svg.querySelector('[data-decal]'),sticker || 'sticker')
      const title = state.data[key+'-title'] ?? svg.querySelector('[data-title]').textContent
      if(form) get('caption').value = title
      else if(title.trim()) fitTitle(svg,id,title.trim())
    })
    if(form) render()
  }
  function fitTitle(svg,id,title){
    const name = svg.querySelector('[data-title]')
    name.textContent = title
    name.removeAttribute('textLength')
    name.removeAttribute('lengthAdjust')
    const max = {'cd-cover':365,'paper-pocket':295,'photo-strip':176}[id]
    if(name.getComputedTextLength() > max){
      name.setAttribute('textLength',String(max))
      name.setAttribute('lengthAdjust','spacingAndGlyphs')
    }
  }
  function render(){
    const svg = form.querySelector('.pattern')
    fitTitle(svg,form.dataset.pattern,get('caption').value.trim() || get('caption').defaultValue)
    const text = new XMLSerializer().serializeToString(svg)
    get('download').href='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(text)
  }
  if(form){
    form.classList.add('editable')
    const key = form.dataset.pattern==='cd-cover' ? 'cd' : form.dataset.pattern
    get('caption').oninput = () => {
      state.write(key+'-title',get('caption').value)
      render()
    }
    const cycle = form.querySelector('pr-sequence')
    if(cycle) cycle.options = {
      items:state.palettes, initial:state.data[key] ?? 0, next:get('colors'), end:'wrap',
      change([dark,pale],index){
        if(index===state.data[key]) return
        state.write(key,index)
        form.querySelector('[data-ink="dark"]').setAttribute('fill',dark)
        for(const dot of form.querySelectorAll('[data-ink="pale"]'))dot.setAttribute('fill',pale)
        render()
      }
    }
    get('print').onclick = () => window.print()
  }
  refresh()
  if(form?.dataset.pattern==='paper-pocket') window.addEventListener('hashchange',refresh)
  window.addEventListener('pageshow',event=>{
    if(event.persisted) state.refresh()
    refresh()
  })
})()
