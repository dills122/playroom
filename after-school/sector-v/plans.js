const rooms = [
  ['lookout','Lookout',340,63,216,150,'Scan for a meeting spot.'],
  ['command','Command center',303,227,258,158,'Choose your mission.'],
  ['bunks','Crew quarters',50,225,237,151,'Make an operative ID.'],
  ['hangar','Hangar',600,177,249,166,'Pick a getaway vehicle.'],
  ['workshop','2×4 workshop',151,408,232,159,'Build your own gadget.'],
  ['base','Secret basement',342,595,221,143,'Print your field file.']
].map(([key,label,left,top,width,height,note],i)=>({
  key,label,note,number:String(i+1),left,top,width,height,
}));
const byKey = key => rooms.find(r => r.key === key);
const find = selector => document.querySelector(selector);
const menu = find('.rooms');
const board = find('#pins');
const doors = [...document.querySelectorAll('.door')];
const lever = find('.lever');
let selected = '';
let interior = false;
const clickStop = Transit.snap;
const enter = find('.enter-room');
const flag = find('.enter-pin');
const start = new URLSearchParams(location.search);
const showMenu = () => {
  const r = byKey(selected);
  const open = r && isOpen(r.key);
  find('.memo h2').textContent = r ? r.label : 'Base online';
  find('.memo p').textContent = r ? (open ? r.note : 'Select the room again to reopen it.') :
    'Pick a room and choose Enter. Collect your field file in the basement.';
  for (const link of [enter,flag]) {
    link.hidden = !open;
    if (!open) {
      link.removeAttribute('href');
      link.removeAttribute('aria-label');
      continue;
    }
    link.href = r.key+'.html'+Sector.tag();
    link.dataset.trip = r.key;
    link.setAttribute('aria-label','Enter '+r.label);
  }
  if (open) {
    enter.textContent='Enter '+r.label+' ▶';
  }
  const params = new URLSearchParams();
  if (r) params.set('room',r.key);
  if (interior) params.set('cutaway','1');
  else if(r && !open) params.set('closed','1');
  const search = params.toString();
  try { history.replaceState(null,'',location.pathname+(search?'?'+search:'')+location.hash); } catch {}
  Transit.session.set('cutaway',interior?'1':'0');
  for(const item of menu.children)item.classList.toggle('packed',Object.hasOwn(Sector.data,item.dataset.room));
};
function isOpen(key) {
  return doors.some(d=>d.dataset.door===key && d.classList.contains('open'));
}
function drive(single, sweep) {
  find('.paper').classList.toggle('sweep',sweep);
  let changed = 0;
  for(const door of doors) {
    const open = interior || door.dataset.door===single;
    if(door.classList.contains('open')!==open) changed++;
    door.classList.toggle('open',open);
  }
  if(changed) clickStop();
  if(!document.documentElement.classList.contains('still')) {
    for(let n=0;n<(sweep?changed:Math.min(1,changed));n++)clickStop(.34+n*.083);
  }
}
function view(inside) {
  interior = inside;
  drive('',true);
  showMenu();
}

function mountPickers() {
  lever.options = {
    active: Number(interior),
    change: index => view(index === 1),
  };
  menu.options = {
    active: rooms.findIndex(room => room.key === selected),
    change: index => choose(rooms[index].key),
  };
}

function highlight(key) {
  for (const el of document.querySelectorAll('[data-room], [data-layer]')) {
    el.classList.toggle('lit', (el.dataset.room || el.dataset.layer) === key);
  }
}
function choose(key) {
  const wasOpen = isOpen(key);
  selected = key && key === selected && wasOpen ? '' : key;
  if (!interior) drive(selected, false);
  // A picture press has already selected its room. The index and Escape haven't.
  const layout = board.controller;
  if (layout && layout.report.selected !== selected) layout.select(selected);
  menu.controller?.(rooms.findIndex(room => room.key === selected));
  highlight('');
  showMenu();
}
function pair(button,key) {
  button.onpointerenter=()=>highlight(key);
  button.onpointerleave=()=>highlight('');
  button.onfocus=()=>highlight(key);
  button.onblur=()=>highlight('');
}
for (const {key,label,number} of rooms) {
  const item = document.createElement('button');
  item.type='button';
  item.dataset.room=key;
  item.setAttribute('aria-pressed','false');
  const n=document.createElement('b');
  n.textContent=number;
  const name=document.createElement('span');
  name.textContent=label;
  item.append(n, name);
  item.className='pr-button';
  item.dataset.tone='paper';
  n.className='pr-chip';
  pair(item,key);
  menu.append(item);
}
// Use the resolved layer, so a moved control carries the entry link with it.
function positionEnter({controls, selected, width, height}) {
  const layer = controls.find(control => control.key === selected);
  if (!layer) return;
  const y = layer.center.y + layer.height * (layer.key === 'base' ? .32 : .37);
  flag.style.setProperty('--pr-x', (100 * layer.center.x / width) + '%');
  flag.style.setProperty('--pr-y', (100 * y / height) + '%');
}

function setupMap() {
  const controls = [board, lever, menu];
  for (const element of controls) {
    element.addEventListener('pr-ready', () => {
      if (controls.every(control => control.controller)) {
        document.documentElement.classList.add('online');
      }
    }, { once:true });
  }
  const wide = {
    width:900, height:750,
    layers:rooms.map(({key,label,number,left,top,width,height})=>({
      key, type:'control', label:number+' · '+label, caption:'', bare:true,
      x:left+width/2, y:top+height/2, width,height, radius:32,
    })),
  };
  board.options = {
    project:{
      format:'playroom-connected', version:1, title:'Sector V', parameter:'View', value:0,
      selected:selected || undefined, wide
    },
    mode: 'presentation',
    activate: choose,
    change: positionEnter,
    decorate(button,{key}) {
      const layer=button.parentElement;
      if (!layer.querySelector('b')) {
        const pin = document.createElement('b');
        pin.className='pr-chip';
        pin.setAttribute('aria-hidden','true');
        pin.textContent = byKey(key).number;
        button.after(pin);
        pair(button,key);
      }
    },
  };
}
document.addEventListener('keydown', event => {
  if (event.key==='Escape' && selected && !event.defaultPrevented) choose('');
});

if (start.has('cutaway')) view(true);
if (byKey(start.get('room'))) choose(start.get('room'));
if (start.has('closed')) view(false);
setupMap();
mountPickers();
showMenu();
addEventListener('pageshow',event=>{ if(event.persisted){ Sector.sync();showMenu() } });
