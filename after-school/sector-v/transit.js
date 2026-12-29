/* Native links carry the navigation. The shutters only cover a normal in-tab trip. */
const Transit = (() => {
  const html = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const session = {
    get(key) { try { return sessionStorage.getItem('sv.'+key) } catch {return null} },
    set(key,value) { try { sessionStorage.setItem('sv.'+key, value) } catch {} }
  };
  function motion() {
    const choice = session.get('motion');
    const on = choice ? choice==='on' : !reduced.matches;
    html.classList.toggle('still', !on);
    html.classList.toggle('enabled', on);
    const button = document.getElementById('motion');
    if (button) {
      button.setAttribute('aria-pressed',String(on));
      button.textContent = on ? 'Motion on' : 'Motion off';
    }
  }
  const animating = () => !html.classList.contains('still');
  motion();
  reduced.addEventListener('change',()=>{session.set('motion','');motion()});
  let context;
  let audioOn=session.get('audio')==='on';
  function snap(delay=0) {
    if(!audioOn || !window.AudioContext) return;
    try {
      context ??= new AudioContext();
      if(context.state==='suspended') context.resume().catch(()=>{});
      const start=context.currentTime+delay;
      const data=context.createBuffer(1,Math.floor(.072*context.sampleRate),context.sampleRate);
      const channel=data.getChannelData(0);
      for(let i=0;i<channel.length;i++) channel[i]=Math.random()*2-1;
      const source=context.createBufferSource();
      source.buffer=data;
      const filter=context.createBiquadFilter();
      filter.type='bandpass';
      filter.frequency.setValueAtTime(1700,start);
      filter.frequency.exponentialRampToValueAtTime(270,start+.062);
      const gain=context.createGain();
      gain.gain.setValueAtTime(.12,start);
      gain.gain.exponentialRampToValueAtTime(.001,start+.07);
      source.connect(filter).connect(gain).connect(context.destination);
      source.start(start);
    } catch { /* The station works without audio. */ }
  }
  function audio() {
    const button=document.getElementById('sound');
    if(!button) return;
    button.hidden=!window.AudioContext;
    button.textContent=audioOn?'Sound on':'Sound off';
    button.setAttribute('aria-pressed', String(audioOn));
  }
  const arrival=session.get('arrive');
  if (arrival && Number(arrival)>Date.now()-4500 && animating()) html.classList.add('arriving');
  session.set('arrive','');
  // Mount before the first paint, even while deferred room scripts are loading.
  const gate=document.createElement('div');
  gate.className='transit';
  gate.setAttribute('aria-hidden','true');
  gate.innerHTML='<div><b>Sector <i>V</i></b></div><div></div>';
  if(document.body) document.body.prepend(gate);
  else {
    const observer=new MutationObserver(()=>{
      if(!document.body)return;
      observer.disconnect();
      document.body.prepend(gate);
    });
    observer.observe(html,{childList:true});
  }
  let timer, flight, arrivalTimer, backTimer, closing;
  function clear() {
    closing=null;
    clearTimeout(timer);
    clearTimeout(arrivalTimer);
    clearTimeout(backTimer);
    flight?.cancel();
    flight=null;
    html.classList.remove('departing','arriving','diving');
  }
  function uncover() {
    clearTimeout(arrivalTimer);
    arrivalTimer=setTimeout(()=>html.classList.remove('arriving'),620);
  }
  function zoomInto(drawing,target) {
    const p=target.getBoundingClientRect();
    const box=drawing.getBoundingClientRect();
    const x=p.left+p.width/2, y=p.top+p.height/2;
    const dx=innerWidth/2-x, dy=innerHeight/2-y;
    const origin=(x-box.left)+'px '+(y-box.top)+'px';
    const factor=Math.min(13,Math.max(innerWidth/p.width,innerHeight/p.height));

    // Ease the relative zoom speed, so even a small hatch grows smoothly.
    // Steer toward the room early, while we can still see the whole tree.
    const steps=48;
    const frames=Array.from({length:steps+1},(_,i)=>{
      const t=i/steps;
      const zoom=(1-Math.cos(Math.PI*t))/2;
      const pan=zoom*(2-zoom);
      return {
        transformOrigin:origin,
        transform:'translate('+dx*pan+'px,'+dy*pan+'px) scale('+Math.pow(factor,zoom)+')'
      };
    });
    return drawing.animate(frames,{duration:790,fill:'forwards'});
  }
  // Re-enter after a back/forward cache restoration without leaving an old zoom in place.
  addEventListener('pageshow',event=>{
    if (!event.persisted) return;
    clear();
    motion();
    audioOn=session.get('audio')==='on';
    audio();
    if(animating()) { html.classList.add('arriving'); uncover(); }
  });
  addEventListener('DOMContentLoaded',()=>{
    gate.classList.add('ready');
    if(html.classList.contains('arriving'))uncover();
    motion();
    audio();
    document.getElementById('motion')?.addEventListener('click',()=>{
      session.set('motion',animating()?'off':'on');
      motion();
      if(!animating())html.classList.remove('arriving');
    });
    document.getElementById('sound')?.addEventListener('click',()=>{
      audioOn=!audioOn;
      session.set('audio',audioOn?'on':'off');
      audio();
      if(audioOn)snap();
      else context?.suspend().catch(()=>{});
    });
  });
  document.addEventListener('click', e=>{
    const link=e.target.closest('a[data-trip]');
    if(!link||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||link.target||link.hasAttribute('download'))return;
    if(html.classList.contains('departing')){e.preventDefault();return;}
    snap();
    if(!animating() || !Element.prototype.animate) return;
    e.preventDefault();
    const url=link.href;
    html.classList.remove('arriving');
    const room = link.dataset.trip;
    const target = document.querySelector('.door[data-door="'+room+'"] > g');
    const drawing = document.querySelector('.paper');
    const dive = !!(target && drawing);
    if(dive) {
      flight=zoomInto(drawing,target);
      html.classList.add('diving');
    }
    html.classList.add('departing');
    snap(dive ? .75 : .25);
    // Wait for the shutters, even if a busy frame delayed their start.
    const panel=gate.firstElementChild.getAnimations?.()[0];
    function navigate() {
      if(closing!==navigate)return;
      closing=null;
      clearTimeout(timer);
      session.set('arrive',String(Date.now()));
      backTimer=setTimeout(clear,2500);
      location.assign(url);
    }
    closing=navigate;
    timer=setTimeout(navigate,panel?1500:0);
    panel?.finished.then(navigate,()=>{});
  });
  addEventListener('keydown',event=>{
    if(event.key==='Escape'&&html.classList.contains('departing')){event.preventDefault();clear();session.set('arrive','')}
  });
  return {snap,session,animating};
})();
