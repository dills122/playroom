const get = id => document.getElementById(id);
const notes = {
  moon: {
    telescope: 'Look at the line between light and dark. Long shadows make the rims of the Moon’s craters stand out.',
    flyby: 'Those dark patches are seas of rock. Long ago, lava flooded low spots on the Moon and cooled into smooth plains.'
  },
  mars: {
    telescope: 'See a rusty dot? Iron in the dust on Mars has turned to rust. Its red glow can reach our eyes all the way here on Earth.',
    flyby: 'Fly over Olympus Mons, a volcano so wide and gently sloped that you might not know you were climbing it.'
  },
  jupiter: {
    telescope: 'Look for four dots in a line beside Jupiter. They’re moons! Check again tomorrow and see how they’ve moved.',
    flyby: 'That giant red oval in Jupiter’s cloudy stripes is a storm. It’s wide enough to fit Earth inside.'
  },
  saturn: {
    telescope: 'Zoom in on Saturn’s rings. Can you see a dark gap between the two brightest bands?',
    flyby: 'Up close, the rings break into countless bits of ice. Each one travels around Saturn on its own tiny journey.'
  },
  neptune: {
    telescope: 'Neptune is too faint to spot with your eyes alone. Through a big telescope, look for a tiny blue disk.',
    flyby: 'Those wispy white streaks are clouds of frozen methane. Winds on Neptune can race faster than a jet plane.'
  }
};

const map = get('map');
const menu = get('worlds');
const route = get('travel');
const layers = Array.from(menu.children, button => {
  const { key, x, y } = button.dataset;
  return { key, x: +x, y: +y, label: button.textContent, type: 'control',
    width: 218, height: 210, radius: 26, bare: true, caption: '' };
});
drawSky(layers);
map.options = {
  project: { format: 'playroom-connected', version: 1, title: 'Sky', parameter: 'View',
    value: 0, wide: { width: 800, height: 470,
      layers: layers.map(layer => ({ ...layer, y: layer.y + 16 }))
    } },
  directory: { root: menu }
};
route.options = {
  items: layers.map(layer => layer.key), initial: false, end: 'wrap',
  previous: get('prev'), next: get('next'), position: get('count')
};
const visit = Playroom.linkControls({ world: [map, route], lens: get('lens') }, {
  hash: 'orbit',
  render({ world, lens }) {
    get('world').textContent = layers.find(layer => layer.key === world).label;
    get('fact').textContent = notes[world][lens];
    get('portrait').setAttribute('transform', lens === 'flyby' ? 'scale(1.8)' : 'scale(1)');
    get('portrait').setAttribute('href', '#art-' + world);
    for (const { key } of layers) get('spot-' + key).classList.toggle('chosen', world === key);
    get('hunt').href = 'hunt.html#orbit/' + world + '/' + lens;
  }
});

const saved = Playroom.saveSlot('orbit-scouts.view', { world: '', lens: '' }, {
  validate: ({ world, lens }) => (world === '' && lens === '') ||
    (typeof world === 'string' && typeof lens === 'string' &&
     Object.hasOwn(notes, world) && Object.hasOwn(notes[world], lens))
});
function showSavedView() {
  const { world, lens } = saved.data;
  if (!world) return;
  const link = get('saved');
  link.href = '#orbit/' + world + '/' + lens;
  link.textContent = layers.find(item => item.key === world).label +
    ' · ' + (lens === 'flyby' ? 'Flyby' : 'Telescope');
  link.hidden = false;
  get('empty').hidden = true;
}
get('save').onclick = () => {
  Object.assign(saved.data, visit.value);
  if (saved.save()) showSavedView();
  else get('warning').hidden = false;
};
showSavedView();
