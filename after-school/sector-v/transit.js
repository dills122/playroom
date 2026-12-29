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
  // One short noise buffer supplies the switch, metal catch and sliding bolts.
  // The heavier stop adds a low, quickly falling impact under the catch.
  let noise;
  function strike(weight = 0, opening = false) {
    if (!audioOn || !window.AudioContext) return;
    try {
      context ??= new AudioContext();
      if (context.state === 'suspended') context.resume().catch(()=>{});
      if (!noise) {
        noise = context.createBuffer(1, Math.ceil(.3 * context.sampleRate), context.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      }
      const now = context.currentTime;
      function hit(source, output, delay, duration, volume) {
        const gain = context.createGain();
        const t = now + delay;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(volume, t + .004);
        gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
        output.connect(gain).connect(context.destination);
        source.start(t);
        source.stop(t + duration);
      }
      function metal(delay, pitch, duration, level) {
        const source = context.createBufferSource();
        source.buffer = noise;
        const filter = context.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(pitch, now + delay);
        filter.frequency.exponentialRampToValueAtTime(pitch / 3, now + delay + duration);
        source.connect(filter);
        hit(source, filter, delay, duration, level);
      }
      if (!weight) return metal(0, 1950, .067, .16);
      const body = context.createOscillator();
      body.frequency.setValueAtTime(opening ? 163 : 132, now);
      body.frequency.exponentialRampToValueAtTime(opening ? 61 : 43, now + .12);
      hit(body, body, 0, .28, .17 * weight);
      metal(0, 590, .19, .32 * weight);
      metal(.045, opening ? 2600 : 1800, .09, .17 * weight);
    } catch { /* The station works without audio. */ }
  }
  const snap = () => strike();
  const latch = opening => strike(opening ? .58 : .83, opening);
  function audio() {
    const button=document.getElementById('sound');
    if(!button) return;
    button.hidden=!window.AudioContext;
    button.textContent=audioOn?'Sound on':'Sound off';
    button.setAttribute('aria-pressed', String(audioOn));
  }
  // Playroom owns the actual trip. Sector V supplies just the two panels,
  // a camera path and an optional mechanical stop.
  const gate=document.createElement('div');
  gate.className='transit';
  gate.innerHTML='<div aria-hidden="true"><b>Sector <i>V</i></b></div><div aria-hidden="true"></div>';
  const panels=[...gate.children];
  const frozen=new Map();
  let animations=[], entry;
  function clear() {
    entry=null;
    html.classList.remove('departing','arriving','diving','sealed','revealing');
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
  // A fresh Back can rebuild the drawing after the browser has tried to
  // restore focus. Remember only the room key and which Enter link was used.
  const marker=link=>link.dataset.trip+(link.matches('.enter-pin')?'.pin':'.menu');
  addEventListener('pagehide',()=>{
    if(entry?.matches('.enter-pin,.enter-room') && html.classList.contains('sealed'))
      session.set('return',marker(entry));
  });
  addEventListener('pageshow',event=>{
    if(document.body.dataset.page==='tree') {
      const saved=session.get('return');
      session.set('return','');
      if(saved && !event.persisted && performance.getEntriesByType('navigation')[0]?.type==='back_forward'
        && document.activeElement===document.body) {
        const links=[...document.querySelectorAll('.enter-pin,.enter-room')];
        links.find(link=>marker(link)===saved)?.focus({preventScroll:true});
      }
    }
    if (!event.persisted) return;
    // History has already restored the right page. Don't close over it again.
    choice=session.get('motion');
    motion();
    audioOn=session.get('audio')==='on';
    audio();
  });
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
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
    document.getElementById('motion')?.addEventListener('click',()=>{
      setMotion(animating()?'off':'on');
    });
    document.getElementById('sound')?.addEventListener('click',()=>{
      audioOn=!audioOn;
      session.set('audio',audioOn?'on':'off');
      audio();
      if(audioOn)snap();
      else {
        context?.close().catch(()=>{});
        context = noise = null;
      }
    });
  });
  window.Playroom?.travel?.(document, {
    key:'sv.arrival',
    label:'Opening room…',
    cover:gate,
    enabled:()=>animating() && !!Element.prototype.animate,
    onState(state) {
      if (state==='leaving') html.classList.add('departing');
      if (state==='arriving') html.classList.add('arriving');
    },
    async leave({link,signal}) {
      entry=link;
      snap();
      const target=document.querySelector('.door[data-door="'+link.dataset.trip+'"] > g');
      const camera=document.querySelector('.camera');
      const dive=!!(target && camera);
      if(dive) {
        zoomInto(camera,target);
        html.classList.add('diving');
      }
      await shutters(false,dive);
      if(signal.aborted) return;
      if(animating()) strike(1.5);
      html.classList.add('sealed');
      await frame();
    },
    async arrive({signal}) {
      // Reveal after the room has a painted frame. A slow font may catch up later.
      await frame();
      await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,350))]);
      await frame();
      if(!signal.aborted && animating()) {
        html.classList.add('revealing');
        await shutters(true);
      }
    },
    reset:clear,
  });
  return {snap,latch,session,animating};
})();
