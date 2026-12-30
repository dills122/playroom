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
  // Playroom animates the door panels and camera. Sector V supplies the
  // artwork, cue points and mechanical sounds.
  const api=window.Playroom;
  const shutters=api?.coverEffect?.('transit',{effect:'split',enabled:animating});
  if(shutters) shutters.cover.firstElementChild.innerHTML='<b>Sector <i>V</i></b>';
  let zoom;
  function clear() {
    html.classList.remove('departing','arriving','diving','sealed','revealing');
    shutters.reset();
    zoom?.reset();
    zoom=null;
  }
  const marker=link=>link.dataset.trip+(link.matches('.enter-pin')?'.pin':'.menu');
  addEventListener('pageshow',event=>{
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
    if (!animating()) {
      shutters?.finish();
      zoom?.finish();
    }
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
  if (shutters && api.zoomTo) api.travel?.(document, {
    key:'sv.arrival',
    label:'Opening room…',
    cover:shutters.cover,
    returnKey:link=>link.matches('.enter-pin,.enter-room') ? marker(link) : undefined,
    returnTarget:key=>[...document.querySelectorAll('.enter-pin,.enter-room')].find(link=>marker(link)===key),
    enabled:()=>animating() && !!Element.prototype.animate,
    onState(state) {
      if (state==='leaving') html.classList.add('departing');
      if (state==='arriving') html.classList.add('arriving');
    },
    async leave({link,signal}) {
      snap();
      const target=document.querySelector('.door[data-door="'+link.dataset.trip+'"] > g');
      const camera=document.querySelector('.camera');
      const dive=!!(target && camera);
      if(dive) {
        zoom=api.zoomTo(camera,target,{holdDrawing:true, enabled:animating, signal});
        html.classList.add('diving');
      }
      await shutters.leave({signal,duration:dive?390:310,delay:dive?375:0});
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
        await shutters.arrive({signal,duration:430});
      }
    },
    reset:clear,
  });
  return {snap,latch,session,animating};
})();
