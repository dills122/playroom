const rooms = [
  ['lookout','Lookout',340,63,216,150,'The periscope can see three blocks past the school. Nobody’s figured out how to turn it the right way up.'],
  ['command','Command center',303,227,258,158,'One screen for missions. One for emergencies. The third is permanently tuned to Saturday morning cartoons.'],
  ['bunks','Crew quarters',50,225,237,151,'Five bunks in a salvaged ship. A rope bridge gets you to the briefing room without touching the ground.'],
  ['hangar','Hangar',600,177,249,166,'The whole nose cone opens up. Check the wind sock before attempting a launch.'],
  ['workshop','2×4 workshop',151,408,232,159,'Bike wheels, soup cans and a biscuit tin full of screws. Bring your own duct tape.'],
  ['base','Secret basement',342,595,221,143,'The little house is the disguise. Pull the fake book to reach the emergency candy supply.']
].map(([key,label,left,top,width,height,note],i)=>({
  key,label,note,number:String(i+1),left,top,width,height,
}));
const byKey = key => rooms.find(r => r.key === key);
const find = selector => document.querySelector(selector);
const menu = find('.rooms');
const board = find('#pins');
const drawings = document.querySelectorAll('.drawing');
const switches = document.querySelectorAll('[data-view]');
let selected = '';
let interior = false;
const outsideNote = 'Pick a number on the tree. Flip to Cutaway to see what’s behind the walls.';
const insideNote = 'The walls are off. Pick a room to read the crew’s notes.';
function describe() {
  const r = byKey(selected);
  find('.memo h2').textContent = r ? r.label : 'Field notes';
  find('.memo p').textContent = r ? r.note : interior ? insideNote : outsideNote;
}
function view(inside) {
  interior = inside;
  drawings[0].hidden = inside;
  drawings[1].hidden = !inside;
  switches.forEach(button => button.setAttribute('aria-pressed', String((button.dataset.view === 'inside') === inside)));
  if (!selected) describe();
}
switches.forEach(button=>button.addEventListener('click',()=>view(button.dataset.view==='inside')));
let layout;
function highlight(key) {
  for (const el of document.querySelectorAll('[data-room], [data-layer]')) {
    el.classList.toggle('lit', (el.dataset.room || el.dataset.layer) === key);
  }
}
function choose(key) {
  selected = key === selected ? '' : key;
  layout?.select(selected);
  for (const button of menu.children) {
    button.setAttribute('aria-pressed', String(button.dataset.room === selected));
  }
  highlight('');
  describe();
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
  item.append(n, label);
  item.addEventListener('click',()=>choose(key));
  pair(item,key);
  menu.append(item);
}
if (window.Playroom?.connected) {
  const wide = {
    width:900, height:750,
    layers:rooms.map(({key,label,number,left,top,width,height})=>({
      key, type:'control', label:number+' · '+label, caption:'', bare:true,
      x:left+width/2, y:top+height/2, width,height, radius:32,
    })),
  };
  layout = Playroom.connected(board, {
    format:'playroom-connected', version:1, title:'Sector V', parameter:'View', value:0, wide
  }, {
    mode:'presentation',
    activate:choose,
    decorate(button,{key}) {
      const layer=button.parentElement;
      if (!layer.querySelector('b')) {
        const pin = document.createElement('b');
        pin.setAttribute('aria-hidden','true');
        pin.textContent = byKey(key).number;
        layer.insertBefore(pin,button);
        pair(button,key);
      }
      button.setAttribute('aria-pressed',String(key===selected));
      layer.classList.toggle('picked',key===selected);
    },
  });
}
document.addEventListener('keydown', event => {
  if (event.key==='Escape' && selected) choose(selected);
});
