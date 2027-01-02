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
let roomOpener;
const enter = find('.enter-room');
const flag = find('.enter-pin');
const start = new URLSearchParams(location.search);
let selected = byKey(start.get('room'))?.key ?? '';
let interior = start.has('cutaway') && !start.has('closed');
const showMenu = () => {
  const r = byKey(selected);
  const open = r && isOpen(r.key);
  const count = Sector.count;
  const saved = r && Object.hasOwn(Sector.data, r.key);
  const next = byKey(Sector.nextRoom()?.[0]);
  find('.file-status').hidden = Boolean(open);
  find('.file-status progress').value = count;
  find('.file-status span').textContent = count + '/5';
  find('.file-status a').href = 'base.html' + Sector.tag();
  find('.memo h2').textContent = r ? r.label : next ? 'Base online' : 'File complete';
  const hint = !next ? 'All packed! Print your field file in the basement.' :
    count ? 'Next stop: ' + next.label + '. ' + next.note :
    'Pick a number on the tree. Pack five items for your mission.';
  find('.memo p').textContent = !r ? hint :
    !open ? 'Pick this room again to reopen it.' :
    saved ? 'On file: ' + Sector.label(r.key, Sector.data[r.key]) : r.note;
  for (const link of [enter,flag]) {
    link.hidden = !open || (link === flag && !window.Playroom?.safePlacement);
    if (link.hidden) {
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
  const params = new URLSearchParams(location.search);
  for (const key of ['room','cutaway','closed']) params.delete(key);
  if (r) params.set('room',r.key);
  if (interior) params.set('cutaway','1');
  else if(r && !open) params.set('closed','1');
  const search = params.toString();
  try { history.replaceState(history.state,'',location.pathname+(search?'?'+search:'')+location.hash); } catch {}
  Transit.session.set('cutaway',interior?'1':'0');
  for(const item of menu.children)item.classList.toggle('packed',Object.hasOwn(Sector.data,item.dataset.room));
};
function isOpen(key) {
  return doors.some(d=>d.dataset.door===key && d.classList.contains('open'));
}
const hatches = window.Playroom?.coordinateMotion?.(find('.paper'), {
  groups: '.door', parts: '.flap', activeClass: 'open',
  onStop: ({ active }) => Transit.latch(active),
});
function drive(single, sweep) {
  const online = document.documentElement.classList.contains('online');
  const open = door => interior || door.dataset.door === single;
  // Give each latch its own beat while keeping a six-room sweep at 835 ms.
  if (hatches) hatches.update(open, { stagger: sweep ? 95 : 0, instant: !online || !Transit.animating() });
  else for (const door of doors) door.classList.toggle('open', open(door));
  if (online) Transit.snap();
}
function view(inside) {
  interior = inside;
  drive('',true);
  showMenu();
}

function choose(key, _control, activation) {
  // Return to the actual button before placement detaches the picture link.
  if (!key && [enter, flag].includes(document.activeElement)) roomOpener?.focus();
  const wasOpen = isOpen(key);
  selected = key && key === selected && wasOpen ? '' : key;
  roomOpener = selected ? activation?.opener : undefined;
  if (!interior) drive(selected, false);
  // The board owns the list too. Only Escape and a repeat press need to clear it.
  if (!selected) board.controller?.select('');
  showMenu();
  if (selected && activation?.method === 'keyboard') {
    const onMap = activation.source === 'drawing' && !flag.hidden && !flag.hasAttribute('data-pr-detached');
    (onMap ? flag : enter).focus();
  }
}
// The directory and connected drawing use the same six keys and labels.
menu.innerHTML = rooms.map(({key,label,number}) => `
  <button type="button" data-key="${key}" data-room="${key}" class="pr-button" data-tone="paper">
    <b class="pr-chip">${number}</b><span>${label}</span>
  </button>`).join('');
function setupMap() {
  lever.options = { change: (_, button) => view(button.dataset.key === 'inside') };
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
    directory: { root: menu },
    attachments: [{
      element: flag, offsetY: .3,
      placement: window.Playroom?.safePlacement?.({
        alternatives: [{ name: 'lawn', x: .81, y: .82 }],
        fallback: enter,
      }),
    }],
    decorate(button,{key}) {
      if (!button.nextElementSibling?.matches('.pr-chip')) {
        const pin = document.createElement('b');
        pin.className='pr-chip';
        pin.setAttribute('aria-hidden','true');
        pin.textContent = byKey(key).number;
        button.after(pin);
      }
    },
  };
}
document.addEventListener('keydown', event => {
  if (event.key==='Escape' && selected && !event.defaultPrevented) choose('');
});

// Start the drawing and lever in the saved pose without replaying any presses.
if (interior || (selected && !start.has('closed'))) drive(selected, false);
setupMap();
document.addEventListener('DOMContentLoaded', () => {
  window.Playroom?.whenReady?.([board, lever], (_, viewPicker) => {
    viewPicker.selectKey(interior ? 'inside' : 'outside');
    document.documentElement.classList.add('online');
  });
});
showMenu();
addEventListener('pageshow',event=>{ if(event.persisted){ Sector.sync();showMenu() } });
