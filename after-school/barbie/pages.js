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
    const sticker = state.sticker()
    if(decal) decal.setAttribute('href',sticker ? '#'+sticker : fallback)
    document.querySelectorAll('.pattern').forEach(svg=>{
      const id = svg.dataset.project
      const key = id==='cd-cover' ? 'cd' : id
      const [dark,pale] = state.palettes[state.color(key)]
      const inks = {dark,pale,top:state.colors[state.color('top')][1],bottom:state.colors[state.color('skirt',1)][1]}
      for(const node of svg.querySelectorAll('[data-ink]')) node.setAttribute('fill',inks[node.dataset.ink])
      if(id==='photo-strip') drawSticker(svg.querySelector('[data-decal]'),sticker || 'sticker')
      const title = state.read(key+'-title',svg.querySelector('[data-title]').textContent).slice(0,16)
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
    const key = form.dataset.pattern==='cd-cover' ? 'cd' : form.dataset.pattern
    get('caption').oninput = () => {
      state.write(key+'-title',get('caption').value)
      render()
    }
    if(get('colors')) get('colors').onclick = () => {
      const next = (state.color(key)+1)%state.palettes.length
      state.write(key,next)
      const [dark,pale] = state.palettes[next]
      form.querySelector('[data-ink="dark"]').setAttribute('fill',dark)
      for(const dot of form.querySelectorAll('[data-ink="pale"]'))dot.setAttribute('fill',pale)
      render()
    }
    get('print').onclick = () => window.print()
  }
  refresh()
  window.addEventListener('pageshow',refresh)
})()
