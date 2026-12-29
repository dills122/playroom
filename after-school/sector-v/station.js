(() => {
  const $=s=>document.querySelector(s);
  const $$=s=>document.querySelectorAll(s);
  const page=document.body.dataset.page;
  const {rooms,ops,sites,rides,tips,motors,gear,patches,clean,defaults}=Sector;
  const {p,rect,text,g}=Art;
  const operation=()=> {
    const op=new URLSearchParams(location.search).get('op');
    return ['0','1','2'].includes(op)?Number(op):null;
  };
  if(Transit.session.get('cutaway')==='1') $('#return').search+='&cutaway=1';
  function status(message){ $('#notice').textContent=message; }
  function refresh() {
    const n=Object.keys(Sector.data).length;
    $('.kit span').textContent=n+'/5';
    for(const a of $$('nav [data-room]')){
      const done=Object.hasOwn(Sector.data,a.dataset.room);
      const room=rooms.find(([id])=>id===a.dataset.room);
      a.classList.toggle('done',done);
      a.setAttribute('aria-label',room[1]+(done?', saved':''));
      a.title=room[1];
    }
    // A visitor can start on any floor, or arrive straight from a briefing.
    const next=$('.next');
    if(next){
      const floor=rooms.findIndex(([id])=>id===page);
      const order=[...rooms.slice(floor+1,5),...rooms.slice(0,floor)];
      const missing=order.find(([id])=>!Object.hasOwn(Sector.data,id));
      next.href=(missing?missing[0]:'base')+'.html';
      next.textContent=(missing?'Next · '+missing[1]:'Open field file')+' ▶';
    }
    Sector.linkState();
  }
  function save(delta) {
    Sector.save(delta);
    Transit.snap();
    refresh();
  }
  function download(art,filename) {
    const link=document.createElement('a');
    const blob = new Blob([art],{type:'image/svg+xml;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    link.href=url;
    link.download=filename+'.svg';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function panel(current) {
    const pair=['workshop','bunks'].includes(page);
    let n=page==='bunks'?current[1]:pair?current[0]:current;
    let motor=page==='workshop'?current[1]:0;
    const labels = {
      command: ops.map((_, i) => 'Operation ' + (i + 1) + ' / ' + ops.length),
      lookout: ['Bearing N', 'Bearing E', 'Bearing W'],
      hangar: rides.map((_, i) => 'Bay 0' + (i + 1)),
      bunks: patches.map((_, i) => 'Patch ' + (i + 1) + ' / ' + patches.length),
      workshop: tips.map(([tool]) => 'Tool · ' + tool),
    };
    const value=()=>page==='bunks'?[clean($('#alias').value)||'AGENT PICKLE',n]:page==='workshop'?[n,motor]:n;
    if(page==='bunks'){
      const names=['AGENT PICKLE','CAPTAIN CRUMB','JELLY BEAN','TIN FOIL','SPY SOCK','NIGHT OWL','LIME RICKEY','LUNCH MONEY'];
      $('#alias').value=Sector.data.bunks?.[0]||'';
      $('#alias').oninput=()=>render(false);
      $('#roll').onclick=()=>{
        const pool=names.filter(name=>name!==value()[0]);
        $('#alias').value=pool[Math.floor(Math.random()*pool.length)];
        Transit.snap();
        render(true);
      };
    }
    function render(moving) {
      let title,sub,desc,art;
      if(page==='command'){
        [title,sub,desc]=ops[n];
        art=Art.poster(n);
        $('.read').href='briefing.html?op='+n;
        if(moving) {
          try {history.replaceState(null,'','?op='+n+location.hash)} catch {}
        }
      } else if(page==='lookout'){
        [title,sub,desc]=sites[n];
        art=Art.scope(n);
      } else if(page==='bunks'){
        title='Patch '+(n+1)+' · '+patches[n];
        sub='ID desk  /  Crew access';
        desc='Your code name and patch go on the cover of your field file.';
        art=Art.pass(...value());
      } else if(page==='hangar'){
        [title,sub,desc]=rides[n];
        desc+=' '+rides[n][3]+'.';
        art=Art.hangar(n);
      } else {
        title=gear(n,motor);sub='Prototype '+(n+1)+(motor+1);
        desc=tips[n][1]+' Powered by '+['an old leaf blower.','a salvaged bicycle crank.','one very sour pickle.'][motor];
        art=Art.bench(n,motor);
      }
      $('#name').textContent=title;
      $('.readout').textContent=sub;
      $('.description').textContent=desc;
      const scene=$('#illustration');
      if(page==='lookout' && scene.querySelector('.pan')) {
        $('.pan').style.transform='translateX(-'+n*640+'px)';
        scene.firstElementChild.setAttribute('aria-label',title);
        scene.querySelector('svg > text:last-child').textContent='0'+(n+1)+'/03';
      } else {
        scene.innerHTML=Art.stage(art,title);
        if(moving && Transit.animating()) {
          const target=scene.querySelector('.vehicle,.device')||scene.firstElementChild;
          const phase=page==='hangar'?'translateX(-110px)':page==='workshop'?'rotate(-6deg) scale(.85)':'scale(1.05)';
          target.animate([{transform:phase,opacity:.4},{opacity:1}],{duration:230,easing:'ease-out'});
        }
      }
      const saved=JSON.stringify(value())===JSON.stringify(Sector.data[page]);
      $('#save').dataset.tone=saved?'paper':'';
      status(saved?'✓ In your field file':Object.hasOwn(Sector.data,page)?'Your last choice is still on file.':'');
      refresh();
    }
    for(const dial of $$('pr-sequence')) {
      const previous=dial.querySelector('[data-step="-1"]');
      const isMotor=previous.hasAttribute('data-motor');
      dial.options={
        previous, next:dial.querySelector('[data-step="1"]'),
        items: isMotor ? motors.map(([, name]) => name) : labels[page],
        caption: dial.querySelector('.dial-label'),
        initial: isMotor ? motor : n,
        end: 'wrap',
        change(_, index) {
          // Initial selection and Back restore the picture without sound or motion.
          if(index===(isMotor?motor:n))return;
          if(isMotor)motor=index;
          else n=index;
          Transit.snap();
          render(true);
        }
      };
    }
    $('#save').onclick=()=>{
      if(page==='bunks'){
        if($('#alias').value && !clean($('#alias').value)){
          status('Use letters or numbers for a code name.');
          $('#alias').focus();
          return;
        }
        $('#alias').value=value()[0];
      }
      save({[page]:value()});
      $('#save').dataset.tone='paper';
      status('✓ '+Sector.label(page,value())+' saved.');
    };
    render(false);
  }
  function report() {
    const i=operation()??0;
    $('nav [data-room=command]').href='command.html?op='+i;
    const [name,call,summary,time,witness,plan,ps]=ops[i];
    document.title='Operation '+name+' · Sector V';
    $('.report').innerHTML=`
      <pr-stage class="pr-stage pr-stack" data-variant="laboratory">
        <figure class="pr-screen">${Art.stage(Art.poster(i),name)}</figure>
        <strong class="pr-readout">Time limit · ${time}</strong>
      </pr-stage>
      <article class="pr-card pr-stack">
        <p class="pr-label">Confidential / File 0${i+1}</p>
        <h2 class="pr-heading">Operation ${name}</h2>
        <p><b>${call}</b> ${summary}</p>
        <h3 class="pr-label">Intercepted message</h3><p>${witness}</p>
        <h3 class="pr-label">The plan</h3><p>${plan}</p><p>P.S. ${ps}</p>
        <pr-button><button id="take" class="pr-button w-full">Take this mission</button></pr-button>
        <p role="status" id="notice"></p>
        <nav class="pr-nav" aria-label="Briefing">
          <a data-trip href="briefing.html?op=${(i+1)%3}">Next file ▶</a>
          <a data-trip href="lookout.html">Scout a spot ▶</a>
        </nav>
      </article>`;
    $('#take').onclick=()=>{save({command:i});status('✓ '+name+' is on file.');};
    if(Sector.data.command===i) status('✓ In your field file');
  }
  function dossier() {
    const data=Sector.data;
    const total=Object.keys(data).length;
    const ready=total===5;
    const filled=k=>Object.hasOwn(data,k);
    const {lookout:l,command:i,hangar:v,workshop:w,bunks:b}=data;
    const face=(test,paint,x,y,scale)=>test?g('translate('+x+' '+y+') scale('+scale+')',paint()):text(x,y+11,'?',58,'#b6916b');
    const mark=(k,x,y,size=23)=>text(x,y,filled(k)?Sector.label(k,data[k]):'UNASSIGNED',size,filled(k)?'#14172b':'#987856');
    const art='<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Illustrated Sector V field file" width="1080" height="870" viewBox="0 0 720 580" '+Art.pen+'>'+
      rect(4,4,712,572,'#fff4cb',8)+rect(4,4,712,74,'#151827')+
      text(210,53,'SECTOR V   /   FIELD FILE',31,'white')+text(612,52,ready?'ISSUED':'DRAFT',30,ready?'#a6ed61':'#ffe458')+
      face(b,()=>Art.badge(b[1]),82,165,.78)+mark('bunks',286,161,b?Math.min(29,247/b[0].length):24)+text(286,195,'OPERATIVE',16)+
      g('translate(551 154) rotate(-5)',rect(-126,-52,251,112,'#f35830',7)+text(0,-16,'OPERATION',18)+mark('command',0,25,25))+
      p('M4 243H716M236 245V485M476 245V485M5 486H712')+
      face(filled('lookout'),()=>Art.place(l),120,368,.5)+face(filled('hangar'),()=>Art.ride(v),359,350,.433)+face(w,()=>Art.gadget(...w),594,350,.43)+
      ['MEETING SPOT','VEHICLE','GADGET'].map((t,j)=>text(119+j*238,275,t,18)).join('')+
      mark('lookout',119,459,20)+mark('hangar',357,459,20)+mark('workshop',595,459,20)+
      text(360,522,filled('lookout')?sites[l][3]:'Choose your rendezvous in the lookout.',22)+
      text(360,554,filled('command')?'TIME LIMIT   /   '+ops[i][3]:'Pick a mission in the command center.',18)+'</svg>';
    $('#output').innerHTML=art;
    $('progress').value=total;
    $('#complete').textContent=ready?'Ready to go!':total+' of 5 packed';
    $('.edits').innerHTML=rooms.slice(0,5).map(([key,title])=>'<a class="pr-list-item justify-between" data-trip href="'+key+'.html"><span>'+title+'</span><strong>'+(filled(key)?Sector.label(key,data[key]):'Choose')+' ›</strong></a>').join('');
    $('#fill').hidden=ready;
    $('.export').hidden=!ready;
    $('#fill').onclick=()=>{save({...defaults,...data});dossier();status('Empty slots filled. You can edit any choice.')};
    $('#download').onclick=()=>{download(art,'sector-v-field-file');status('Field file saved as an SVG illustration.')};
    $('#print').onclick=()=>window.print();
    refresh();
  }
  function boot() {
    if(page==='briefing')report();
    else if(page==='base') dossier();
    else panel((page==='command'?operation():null)??Sector.data[page]??defaults[page]);
    refresh();
  }
  // Keep the paper route available if registration fails or a dial cannot mount.
  const dials=[...$$('pr-sequence')];
  function ready() {
    if(dials.every(dial=>dial.controller)) document.documentElement.classList.add('online');
  }
  for(const dial of dials)dial.addEventListener('pr-ready',ready,{once:true});
  boot();
  ready();
  addEventListener('pageshow',event=>{if(event.persisted) {Sector.sync();boot()}});
})();
