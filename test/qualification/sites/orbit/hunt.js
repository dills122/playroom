const get = id => document.getElementById(id);
const targets = ['moon','mars','jupiter','saturn','neptune'];
const [prefix, world, lens] = location.hash.split('/');
if (prefix === '#orbit' && targets.includes(world) && ['telescope','flyby'].includes(lens)) {
  get('back').href = 'index.html#orbit/' + world + '/' + lens;
}
const clues = [
  ['My rings look solid from Earth. Fly closer and you’ll find countless bits of ice. Who am I?',
    ['Mars', 'Saturn', 'Moon'], 1,
    'Look for the widest rings in the sky map.', 'Saturn’s rings are made mostly of ice.'],
  ['I’m home to a red storm big enough to swallow Earth. Which world is calling?',
    ['Jupiter', 'Neptune', 'Mars'], 0,
    'I’m the biggest planet.', 'Jupiter’s Great Red Spot is a huge, swirling storm.'],
  ['My dark seas are hard as rock. I travel around Earth. Where are you picking up this signal?',
    ['Saturn', 'Mars', 'Moon'], 2,
    'Look for lots of round craters.', 'The dark patches on the Moon are plains of hardened lava.'],
  ['I look like a tiny blue disk. Winds here can outrun a jet. Who am I?',
    ['Neptune', 'Moon', 'Saturn'], 0,
    'I’m the farthest planet from the Sun.', 'Neptune’s clouds zip along in very fast winds.'],
  ['My dust is rusty and I have a giant volcano called Olympus Mons. Where am I?',
    ['Jupiter', 'Mars', 'Neptune'], 1,
    'Find the rusty red world.', 'Mars looks red because there’s rust in its dust.']
];

const receivers = get('signals');
const slot = Playroom.saveSlot('orbit-scouts.hunt', { done: [] }, {
  validate: data => Playroom.indices(data.done, clues.length),
  notice: get('warning')
});
const positions = [[256,56],[470,210],[387,457],[123,457],[42,210]];
const order = [0, 2, 4, 1, 3];
function paint() {
  const count = slot.data.done.length;
  get('dots').innerHTML = order.map((i, j) => {
    const [x,y] = positions[i];
    return '<circle cx="' + x + '" cy="' + y + '" r="19" fill="' +
      (slot.data.done.includes(j) ? '#ffdc48' : '#4d4385') + '"/>';
  }).join('');
  const visible = order.slice(0,count).map(i => positions[i]);
  if (count === clues.length) visible.push(visible[0]);
  get('trace').setAttribute('points',visible.join(' '));
  get('prize').hidden = count !== clues.length;
  get('restart').hidden = count !== clues.length;
  get('tips').hidden = count === clues.length;
}
function ask(i) {
  Playroom.question(get('question'), {
    title: 'Signal ' + (i + 1),
    lesson: clues[i],
    complete() {
      if (receivers.controller.complete(i)) {
        slot.save();
        paint();
        const next = receivers.controller.next;
        if (next >= 0) receivers.controller.select(next);
        get('question').addEventListener('close', () => {
          const destination = next < 0 ? get('restart') : receivers.children[next];
          destination.focus();
        }, { once: true });
      }
      return 'Back to signals';
    }
  });
}
receivers.options = {
  done: slot.data.done, total: get('total'), unit: 'signals', progress: get('progress'),
  ordered: true, onSelect: ask
};
get('restart').onclick = () => {
  receivers.controller.reset();
  slot.save();
  paint();
  receivers.firstElementChild.focus();
};
paint();
