(() => {
  const {definitions, logo, picture, map, place, flowers, ink} = Valley
  const $ = selector => document.querySelector(selector)
  document.body.insertAdjacentHTML('afterbegin', definitions)
  document.querySelectorAll('.logo').forEach(el => el.innerHTML = logo())
  if ($('.pr-scene')) setupMap()
  function setupMap(){
    const scene = $('.pr-scene')
    const hint = $('#hint')
    const homeHint = hint.textContent
    const landscape = $('#landscape')
    landscape.innerHTML = map()
    const stops = {
      bear: [177,322,274,291,239,'Bear in the Big Blue House','Visit Bear in the Big Blue House!'],
      heroes: [492,218,214,242,197,'Higglytown Heroes','Who helps out in Higglytown?'],
      circus: [791,296,285,277,228,'JoJo’s Circus','Step inside JoJo’s big top!'],
      einsteins: [737,519,363,245,173,'Little Einsteins','Travel with the Little Einsteins!'],
      post: [103,567,155,176,153,'Postcards','Make a postcard from the valley!'],
      duck: [224,522,101,108,76,'Duck pond','Who lives at the pond?'],
      sun: [86,70,122,122,61,'Switch to nighttime','What does the valley look like at night?']
    }
    for (const [id, [x,y,w,h,base,title,tip]] of Object.entries(stops)) {
      const routes = {bear:'bear',heroes:'higglytown',circus:'jojo',einsteins:'little-einsteins',post:'postcards',duck:'stanley'}
      const button = document.createElement(id==='sun'?'button':'a')
      if(id === 'sun'){
        button.type = 'button'
        button.addEventListener('click',nightfall)
      }else button.href=routes[id]+'.html'
      button.dataset.visit = id
      button.className = 'pr-hotspot'
      button.setAttribute('aria-label',title)
      button.style.cssText = `--pr-x:${x/10}%;--pr-y:${(y-base+h/2)/6.4}%;width:${w/10}%`
      button.innerHTML = picture(`${-w/2} ${-base} ${w} ${h}`,place(id,0,0,({bear:.89,heroes:.9,circus:.87,einsteins:.91,post:.87})[id] || 1))
      scene.append(button)
      const indicate = () => {hint.textContent = id === 'sun' && scene.classList.contains('night') ? 'Bring the sunshine back!' : tip}
      const reset = () => {hint.textContent = homeHint}
      button.addEventListener('mouseenter',indicate)
      button.addEventListener('focus',indicate)
      button.addEventListener('mouseleave',reset)
      button.addEventListener('blur',reset)
    }
    function nightfall(){
      const night = scene.classList.toggle('night')
      history.replaceState({...history.state,night},'')
      const light = $('[data-visit="sun"]')
      landscape.innerHTML = map(night)
      light.innerHTML = picture('-61 -61 122 122',place(night?'moon':'sun'))
      light.setAttribute('aria-label',night?'Switch to daytime':'Switch to nighttime')
      hint.textContent = night ? 'Good night, valley!' : 'Good morning, valley!'
    }
    if(history.state?.night) nightfall()
  }
  // Store card choices in this history entry only, so Back restores the picture.
  if ($('.postcard')){
    const select = (stamp, greeting) => {
      document.querySelectorAll('[data-stamp]').forEach((el,i)=>el.setAttribute('aria-pressed',i===stamp))
      document.querySelectorAll('[data-design]').forEach((el,i)=>el.hidden=i!==stamp)
      document.querySelectorAll('[data-greeting]').forEach((el,i)=>el.hidden=i!==greeting)
      history.replaceState({stamp, greeting},'')
    }
    select(history.state?.stamp ?? (location.hash==="#pond"?3:0),history.state?.greeting ?? 0)
    document.querySelectorAll('[data-stamp]').forEach((el,i)=>el.addEventListener('click',()=>select(i,history.state.greeting)))
    $('[data-change]').addEventListener('click',()=>select(history.state.stamp,(history.state.greeting+1)%4))
  }
  for(const ref of document.querySelectorAll('.colouring use')){
    const copy = $(ref.getAttribute('href')).cloneNode(true)
    copy.removeAttribute('id')
    copy.setAttribute('transform',ref.getAttribute('transform'))
    ref.replaceWith(copy)
  }
  $('[data-print]')?.addEventListener('click',()=>window.print())
})()
