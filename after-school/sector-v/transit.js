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
  const passage=api?.coverEffect?.('passage',{effect:'fade',enabled:animating});
  const light=shutters && api.coverEffect(shutters.cover,{effect:'fade',enabled:animating});
  if(shutters) {
    shutters.cover.firstElementChild.innerHTML='<b>Sector <i>V</i></b>';
    passage.cover.append(shutters.cover);
  }
  // The tree disappears before the camera can land on the miniature room.
  // Light the closed doors only after the last 60 ms of the flight in darkness.
  const flight=600;
  const darken={delay:230,duration:310};
  const close={duration:275,easing:'cubic-bezier(.46,0,.72,.76)'};
  const reveal={duration:360,easing:'cubic-bezier(.42,0,.58,.96)'};
  let zoom;
  function clear() {
    html.classList.remove('diving','sealed','revealing');
    passage.reset();
    light.reset();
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
      passage?.finish();
      light?.finish();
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
    cover:passage.cover,
    returnKey:link=>link.matches('.enter-pin,.enter-room') ? marker(link) : undefined,
    returnTarget:key=>[...document.querySelectorAll('.enter-pin,.enter-room')].find(link=>marker(link)===key),
    enabled:()=>animating() && !!Element.prototype.animate,
    async leave({link,signal}) {
      snap();
      const target=document.querySelector('.door[data-door="'+link.dataset.trip+'"] > g');
      const camera=document.querySelector('.camera');
      const dive=!!(target && camera);
      if(dive) {
        zoom=api.zoomTo(camera,target,{duration:flight, holdDrawing:true, enabled:animating, signal});
        html.classList.add('diving');
        await Promise.all([
          passage.leave({signal,...darken}),
          light.leave({signal,delay:flight,duration:160,easing:'ease-out'}),
        ]);
      } else {
        // Direct room links have no camera approach.
        await shutters.leave({signal,...close});
      }
      if(signal.aborted) return;
      html.classList.add('sealed');
      if(!animating()) return;
      strike(1.5);
      // The old document owns the impact and second catch at +45 ms.
      // Give both a short beat before navigation can cut off its audio.
      await Promise.all([frame(),new Promise(resolve=>setTimeout(resolve,75))]);
    },
    async arrive({signal}) {
      // Reveal after the room has a painted frame. A slow font may catch up later.
      await frame();
      await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,350))]);
      await frame();
      if(!signal.aborted && animating()) {
        html.classList.add('revealing');
        await shutters.arrive({signal,...reveal});
      }
    },
    reset:clear,
  });
  return {snap,latch,session,animating};
})();
