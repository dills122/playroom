/* Native links carry the navigation. The shutters only cover a normal in-tab trip. */
const Transit = (() => {
  const html = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const session = {
    get(key) { try { return sessionStorage.getItem('sv.'+key) } catch {return null} },
    set(key,value) { try { sessionStorage.setItem('sv.'+key, value); return true } catch { return false } }
  };
  let choice=session.get('motion');
  function motion() {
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
  // Both documents paint the same closed, stationary panels. No clock
  // guesses how long it will take the browser to replace the document.
  const arrival=session.get('arrive');
  const canCover=session.set('arrive','') && !!Element.prototype.animate;
  const destination=location.pathname+location.search;
  if (arrival===destination && animating() && canCover) {
    html.classList.add('arriving');
  }
  const gate=document.createElement('div');
  gate.className='transit';
  gate.innerHTML='<div aria-hidden="true"><b>Sector <i>V</i></b></div><div aria-hidden="true"></div>';
  const panels=[...gate.children];
  const cancel=document.createElement('button');
  cancel.type='button';
  cancel.className='pr-button';
  cancel.textContent='Cancel trip';
  cancel.hidden=true;
  gate.append(cancel);
  // The script runs in the head. Put the cover in place before first paint,
  // even if the destination's deferred scripts are still downloading.
  if(document.body) document.body.prepend(gate);
  else {
    const observer=new MutationObserver(()=>{
      if(!document.body)return;
      observer.disconnect();
      document.body.prepend(gate);
    });
    observer.observe(html,{childList:true});
  }

  const frozen=new Map();
  let animations=[], waiting, pending=false;
  function clear() {
    clearTimeout(waiting);
    cancel.hidden=true;
    pending=false;
    html.classList.remove('departing','arriving','diving','sealed');
    for (const animation of animations) animation.cancel();
    animations=[];
    for (const [el,style] of frozen) {
      if (style===null) el.removeAttribute('style');
      else el.setAttribute('style',style);
    }
    frozen.clear();
  }
  function shutters(open, dive=false) {
    // Animate only transforms. When closing finishes, the underlying CSS
    // already describes the exact final frame, including on a slow connection.
    const pair=panels.map((panel,i)=>panel.animate([
      {transform:'translate3d(0,'+(i ? 101 : -101)+'%,0)'},
      {transform:'translate3d(0,0,0)'}
    ],{
      duration:open ? 430 : dive ? 390 : 310,
      delay:dive ? 375 : 0,
      direction:open ? 'reverse' : 'normal',
      easing:'cubic-bezier(.48,0,.37,1)',
      fill:'both'
    }));
    animations.push(...pair);
    return Promise.all(pair.map(a=>a.finished));
  }
  function zoomInto(camera,target) {
    const p=target.getBoundingClientRect();
    const box=camera.getBoundingClientRect();
    const x=p.left+p.width/2, y=p.top+p.height/2;
    const dx=innerWidth/2-x, dy=innerHeight/2-y;
    // Paused CSS animations still keep individual SVG layers alive. Hold
    // their current pose in the drawing, then composite the whole tree once.
    for (const a of camera.getAnimations?.({subtree:true}) || []) {
      if (!a.animationName || !a.commitStyles) continue;
      const el=a.effect.target;
      if (!frozen.has(el)) frozen.set(el,el.getAttribute('style'));
      a.commitStyles();
    }
    frozen.set(camera,camera.getAttribute('style'));
    camera.style.transformOrigin=(x-box.left)+'px '+(y-box.top)+'px';
    // Move the HTML layer as a unit. Scaling the live SVG to fill both
    // axes made some hatches grow to 13x, even behind the closed shutters.
    const factor=Math.min(4.5,innerWidth/p.width,innerHeight*.82/p.height);
    const frames=Array.from({length:33},(_,i)=>{
      const zoom=(1-Math.cos(Math.PI*i/32))/2;
      const pan=zoom*(2-zoom);
      return {transform:'translate3d('+dx*pan+'px,'+dy*pan+'px,0) scale('+Math.pow(factor,zoom)+')'};
    });
    animations.push(camera.animate(frames,{duration:750,fill:'forwards'}));
  }
  function abort() {
    if (pending) window.stop();
    session.set('arrive','');
    clear();
  }
  cancel.addEventListener('click',abort);
  addEventListener('keydown',event=>{
    if(event.key==='Escape' && html.classList.contains('departing')) {
      event.preventDefault();
      abort();
    }
  },true);
  addEventListener('pageshow',event=>{
    if (!event.persisted) return;
    // History has already restored the right page. Don't close over it again.
    clear();
    choice=session.get('motion');
    motion();
    audioOn=session.get('audio')==='on';
    audio();
  });
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  async function reveal() {
    // Let the room render behind the panels. A slow web font shouldn't
    // prevent entry, and a throttled tab must never skip the opening.
    await frame();
    await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,350))]);
    await frame();
    if (!html.classList.contains('arriving')) return;
    if (!animating()) return clear();
    try { await shutters(true); } catch { return; } // Canceled by another trip.
    clear();
  }
  function setMotion(value) {
    choice=value;
    session.set('motion',choice);
    motion();
    // A preference change should end motion without abandoning the link.
    if (!animating()) for (const a of animations) a.finish();
  }
  reduced.addEventListener('change',()=>setMotion(''));
  addEventListener('DOMContentLoaded',()=>{
    motion();
    audio();
    if(html.classList.contains('arriving')) reveal();
    document.getElementById('motion')?.addEventListener('click',()=>{
      setMotion(animating()?'off':'on');
    });
    document.getElementById('sound')?.addEventListener('click',()=>{
      audioOn=!audioOn;
      session.set('audio',audioOn?'on':'off');
      audio();
      if(audioOn)snap();
      else context?.suspend().catch(()=>{});
    });
  });
  document.addEventListener('click', async e=>{
    const link=e.target.closest('a[data-trip]');
    if(!link||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||link.target||link.hasAttribute('download'))return;
    if(html.classList.contains('departing')){e.preventDefault();return;}
    snap();
    // If we cannot pass the cover to the next page, follow the native link.
    if(!animating() || !canCover) return;
    e.preventDefault();
    const url=new URL(link.href);
    clear();
    const room=link.dataset.trip;
    const target=document.querySelector('.door[data-door="'+room+'"] > g');
    const camera=document.querySelector('.camera');
    const dive=!!(target && camera);
    if(dive) {
      zoomInto(camera,target);
      html.classList.add('diving');
    }
    html.classList.add('departing');
    snap(dive ? .72 : .27);
    try { await shutters(false,dive); } catch { return; } // Escape.
    // Present one fully covered frame before replacing the document.
    html.classList.add('sealed');
    await frame();
    if(!html.classList.contains('sealed'))return;
    session.set('arrive',url.pathname+url.search);
    pending=true;
    waiting=setTimeout(()=>{cancel.hidden=false},3000);
    location.assign(url.href);
  });
  return {snap,session,animating};
})();
