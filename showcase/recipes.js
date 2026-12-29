// Each bind function is also copied as part of the standalone example.
const workshopRecipes = (() => {
  const hillside = `<svg viewBox="0 0 240 122" aria-hidden="true">
    <rect width="240" height="122" fill="#82d7f1"/>
    <circle cx="175" cy="48" r="31" fill="#ffe478" stroke="#814734" stroke-width="3"/>
    <path d="M165 43v4m19-4v4m-18 9q9 9 17 0" stroke="#5b301c" fill="none" stroke-width="4" stroke-linecap="round"/>
    <path d="M0 49Q60 42 130 75T240 63V122H0Z" fill="#56b897" stroke="#205c48" stroke-width="3"/>
    <path d="M0 122Q90 55 240 76V122Z" fill="#c2e878" stroke="#205c48" stroke-width="3"/>
    <path d="M73 110 110 54 150 110Z" fill="#f99f57" stroke="#682c33" stroke-width="4" stroke-linejoin="round"/>
    <path d="M97 110 110 83 124 110Z" fill="#682c33"/>
  </svg>`

  function selectPaint() {
    const buttons = document.querySelectorAll('#paints button')
    for (const item of buttons)
      item.onclick = () => {
        for (const other of buttons) other.setAttribute('aria-pressed', String(other === item))
        document.getElementById('paintName').textContent = item.getAttribute('aria-label')
      }
  }
  function openPass() {
    document.getElementById('getPass').onclick = () =>
      document.getElementById('campPass').showModal()
  }
  const entries = {
    scene: {
      files: ['playroom.js'],
      title: 'Scene',
      tip: 'Load playroom.js and call Playroom.scene after the image and links exist. At widths below 28rem the links sit below the picture. Replace the embedded illustration with your own file.',
      render: () => `<nav id="campScene" class="pr-scene" aria-label="Camp map">
  <img alt="A tent in a meadow under a smiling sun" src="data:image/svg+xml,${encodeURIComponent(
    hillside.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
  )}">
  <a class="pr-button pr-hotspot pr-signpost" href="#layouts" style="--pr-x:30%;--pr-y:68%">Layouts</a>
  <a class="pr-button pr-hotspot pr-signpost" href="#tokens" style="--pr-x:76%;--pr-y:70%">Colors</a>
</nav>`,
      bind: function mountMap() {
        Playroom.scene(document.getElementById('campScene'))
      },
    },
    world: {
      title: 'World',
      variants: ['classic', 'cockpit', 'theater', 'desktop', 'sidebar'],
      tip: 'Change the arrangement to move regions without changing the reading order. For a whole screen, add direction.css and call fitScreen from direction.js.',
      render: (
        mode
      ) => `<section class="pr-world" data-arrangement="${mode}" aria-label="Field journal">
  <h3 data-region="masthead" class="pr-heading">Sunrise Camp</h3>
  <div data-region="stage">${hillside}</div>
  <span data-region="rail" class="pr-chip">Day 2</span>
  <a data-region="dock" class="pr-button" href="#layouts">Layouts</a>
  <p data-region="readout">Clear skies over the valley.</p>
</section>`,
    },
    orb: {
      files: ['composition.css', 'direction.css', 'direction.js', 'world.js'],
      title: 'Orbit buttons',
      module: 'world',
      variants: ['dots', 'wire', 'railroad', 'beads'],
      tip: 'Include composition.css, direction.css, direction.js and world.js. Follow the numbers, then switch the route finish. The connector always follows the controls.',
      render: (
        mode,
        { size = 48 } = {}
      ) => `<section id="starPath" data-line="${mode}" class="pr-composition" aria-label="Star route" style="--pr-orb-size:${size}px;--pr-route:#ffb23d;--pr-track:#624269">
  <button class="pr-anchor pr-button pr-orb">1</button>
  <button class="pr-anchor pr-button pr-orb">2</button>
  <button class="pr-anchor pr-button pr-orb">3</button>
  <span class="pr-marker" hidden aria-hidden="true">★</span>
</section>
<div class="pr-toolbox"><button class="pr-button" id="retryStars">Reset</button><span role="status" id="starCount"></span></div>`,
      bind: function traceStars() {
        const root = document.getElementById('starPath')
        const layout = {
          kind: 'drawn',
          nodes: [
            [17, 60],
            [50, 32],
            [83, 60],
          ],
          ratio: 210,
        }
        const board = Playroom.direction(root, {
          wide: layout,
          phone: { ...layout, ratio: 140 },
          budget: 12,
        })
        const line = Playroom.connect(root, {
          material: root.dataset.line,
          marker: root.querySelector('.pr-marker'),
        })
        const route = Playroom.route(root, {
          connection: line,
          reset: document.getElementById('retryStars'),
          change(n) {
            document.getElementById('starCount').textContent =
              n === 3 ? 'All connected!' : 'Pick ' + (n + 1)
          },
        })
        return {
          destroy() {
            route.destroy()
            line.destroy()
            board.destroy()
          },
        }
      },
    },
    object: {
      files: ['motion.css', 'world.js'],
      title: 'Art button',
      module: 'world',
      variants: ['float', 'wobble', 'pulse', 'swing'],
      tip: 'The illustration moves inside a stationary button. Include world.js and motion.css. Press the scene to pause or resume. Reduced motion keeps the art still.',
      render: (
        effect
      ) => `<button id="campArt" aria-pressed="false" class="pr-object" style="width:min(100%,15rem)">
  <span data-motion="${effect}" style="display:block">${hillside}</span>
  <span data-label class="pr-chip">Pause motion</span>
</button>`,
      bind: function campMotion() {
        const target = document.getElementById('campArt')
        return Playroom.motion(target, target)
      },
    },
    composition: {
      files: ['composition.js'],
      title: 'Composition',
      variants: ['orbit', 'arc', 'free'],
      tip: 'Load composition.js. Each link stays in reading order when the layout gets too tight. Open the layout studio to position links and export a whole page.',
      render: (
        mode
      ) => `<nav id="sky" class="pr-composition" data-layout="${mode}" aria-label="Camp guide" style="--pr-hub-size:32%;--pr-ratio:1.7;--pr-start:${
        mode === 'arc' ? 180 : 0
      }deg">
 <div class="pr-center">${hillside}</div>
 ${['Colors', 'Tools', 'Layouts', 'Setup']
   .map(
     (name, i) =>
       `<a class="pr-button pr-anchor" href="#${
         ['tokens', 'controls', 'layouts', 'setup'][i]
       }" style="--pr-tilt:${i % 2 ? 6 : -6}deg${
         mode === 'free'
           ? ';--pr-x:' + [14, 45, 85, 57][i] + '%;--pr-y:' + [35, 14, 61, 85][i] + '%'
           : ''
       }">${name}</a>`
   )
   .join('\n')}
</nav>`,
      bind: function place() {
        return Playroom.composition(document.getElementById('sky'), { minWidth: 460 })
      },
    },
    stage: {
      title: 'Activity stage',
      variants: ['television', 'arcade', 'theater', 'storybook', 'laboratory', 'studio'],
      tip: 'Put an image, video, SVG or activity inside the screen. Set --pr-ratio on the screen for a fixed frame. Use aria-busy during loading and include a readable fallback.',
      render: (variant) => `<section class="pr-stage pr-stack" data-variant="${variant}">
 <h4 class="pr-stage-title">Welcome to Lantern Lake</h4>
 <div class="pr-screen">${hillside}</div>
 <div class="pr-controls"><span class="pr-led pr-readout">On air</span><a href="#layouts" class="pr-button">Explore</a></div>
</section>`,
    },
    console: {
      files: ['materials.css'],
      title: 'Control panel',
      module: 'stage',
      variants: ['metal', 'rubber', 'glass', 'velvet'],
      tip: 'The switches use native buttons and aria-checked. Load materials.css for surface finishes. Use data-axis="vertical" for a tool rack.',
      render: (mat) => `<div class="pr-console pr-controls" data-material="${mat}">
 <button id="lampSwitch" class="pr-tool-button" role="switch" aria-checked="false">Lamp</button>
 <span id="lampDisplay" class="pr-readout pr-led" role="status">Off</span>
</div>`,
      bind: function lamp() {
        const b = document.getElementById('lampSwitch')
        b.onclick = () => {
          const on = b.getAttribute('aria-checked') !== 'true'
          b.setAttribute('aria-checked', on)
          document.getElementById('lampDisplay').textContent = on ? 'On' : 'Off'
        }
      },
    },
    storybook: {
      files: ['sequence.js'],
      title: 'Storybook',
      module: 'stage',
      tip: 'Load sequence.js. Supply a list of pages, buttons and a caption. Choose replay, wrap or a finish callback.',
      render: () => `<article class="pr-storybook pr-stack">
 ${hillside}
 <p class="pr-caption" id="tale" aria-live="polite"></p>
 <div class="pr-pager"><button class="pr-button" id="prior">Back</button><span id="place"></span><button class="pr-button" id="turn">Next</button></div>
</article>`,
      bind: function read() {
        const byId = (id) => document.getElementById(id)
        return Playroom.sequence({
          items: [
            'A tent yawned on the hillside.',
            'The sun opened one eye.',
            '“Five more minutes,” said the tent.',
          ],
          caption: byId('tale'),
          previous: byId('prior'),
          next: byId('turn'),
          position: byId('place'),
          end: 'replay',
        })
      },
    },
    guide: {
      files: ['guide.js'],
      title: 'Guide and hints',
      module: 'stage',
      tip: 'Load guide.js. Announce the next clue politely and let readers repeat the instructions at any time.',
      render: () => `<div class="pr-guide pr-stack">
 <p class="pr-feedback pr-callout" id="cue">What makes the lake look blue?</p>
 <div class="pr-controls"><button class="pr-button" id="clue">Hint</button><button class="pr-button" id="again">Repeat</button></div>
</div>`,
      bind: function promptGuide() {
        return Playroom.guide(document.getElementById('cue'), {
          hint: document.getElementById('clue'),
          repeat: document.getElementById('again'),
          hints: ['Look up at the sky.', 'The surface reflects the blue sky.'],
        })
      },
    },
    start: {
      files: ['activity.js'],
      title: 'Start and results',
      module: 'stage',
      tip: 'Load activity.js. Playroom switches panels, returns focus and cancels pending timers. You decide the rules and rewards.',
      render: () => `<div id="round" class="pr-stage" data-variant="arcade">
 <p class="pr-start" data-state-view="ready">Find the sun in the morning sky.</p>
 <button class="pr-button" data-state-view="playing" id="sun" hidden>☀ Sun</button>
 <p class="pr-result" data-state-view="complete" role="status" hidden>Good morning! One star earned.</p>
 <button id="begin" class="pr-button">Start</button>
</div>`,
      bind: function game() {
        const sun = document.getElementById('sun')
        const run = Playroom.activity(document.getElementById('round'), {
          start: document.getElementById('begin'),
          focus: sun,
        })
        sun.onclick = () => run.finish()
        return run
      },
    },

    collectible: {
      files: ['materials.css'],
      title: 'Collectible',
      module: 'collection',
      variants: ['trading', 'sticker', 'specimen', 'portrait'],
      tip: 'Choose a frame for your artwork. Load materials.css for foil or die-cut edges. Change the artwork and write its name below.',
      render: (
        style
      ) => `<figure class="pr-collectible mx-auto" style="max-width:12rem" data-variant="${style}"${
        style === 'trading'
          ? ' data-material="foil" data-rarity="gold"'
          : style === 'sticker'
          ? ' data-material="sticker"'
          : ''
      }>
  ${hillside}
  <figcaption>Lantern Lake<br><small>Camp series · 01</small></figcaption>
</figure>`,
    },
    binder: {
      files: ['materials.css', 'collection.js'],
      title: 'Binder',
      module: 'collection',
      variants: ['wood', 'cork', 'notebook', 'plastic'],
      tip: 'Collect a keepsake to fill its slot. The ribbon unlocks when you have all three. Use collection.js and materials.css. This example starts fresh each visit.',
      render: (style) => `<div class="pr-stack">
  <div class="pr-binder grid-cols-3" id="keepsakes" data-material="${style}">
    <button type="button" class="pr-slot">Shell</button>
    <button type="button" class="pr-slot">Key</button>
    <button type="button" class="pr-slot">Map</button>
  </div>
  <p id="tally" role="status"></p>
  <div id="prize"><button type="button" class="pr-button" data-unlock="*" disabled>Ribbon · <span data-status="Claim">Locked</span></button></div>
  <p class="pr-ribbon" id="ribbon" role="status" hidden>Lake explorer</p>
</div>`,
      bind: function mountBinder() {
        const get = (id) => document.getElementById(id)
        const album = Playroom.collection(['shell', 'key', 'map'], {
          total: get('tally'),
          unit: 'keepsakes',
          rewards: get('prize'),
        })
        for (const button of get('keepsakes').children) {
          const name = button.textContent
          button.onclick = () => {
            if (!album.add(name.toLowerCase())) return
            button.className = 'pr-collectible justify-center'
            button.textContent = '✓ ' + name
            button.disabled = true
          }
        }
        get('prize').querySelector('button').onclick = () => {
          get('ribbon').hidden = false
          get('prize').hidden = true
          get('tally').textContent = 'Ribbon earned! Lake explorer.'
        }
      },
    },
    catalog: {
      files: ['collection.js'],
      title: 'Catalog',
      module: 'collection',
      tip: 'Choose Lake, then check Mammals to find the otter. A checked filter matches its value. Uncheck it to see all animals in that habitat.',
      render: () => `<div class="pr-stack">
  <div class="pr-filter-bar">
    <label>Search<input type="search" class="pr-input" id="findCritter"></label>
    <label>Habitat<select class="pr-input" id="habitat"><option value="">All</option><option>Lake</option><option>Woods</option></select></label>
    <label class="pr-choice"><input type="checkbox" id="mammals" value="mammal">Mammals</label>
  </div>
  <template id="critter"><li class="pr-list-item"><b data-field="name"></b> <small data-field="home"></small></li></template>
  <ul class="pr-catalog" id="critters"></ul>
  <p id="none" hidden>No animals found. Try a shorter name.</p>
  <output id="found"></output>
</div>`,
      bind: function mountCatalog() {
        const get = (id) => document.getElementById(id)
        Playroom.catalog(
          [
            { name: 'Otter', home: 'Lake', kind: 'mammal' },
            { name: 'Fox', home: 'Woods', kind: 'mammal' },
            { name: 'Frog', home: 'Lake', kind: 'amphibian' },
          ],
          {
            search: get('findCritter'),
            filters: { home: get('habitat'), kind: get('mammals') },
            template: get('critter'),
            list: get('critters'),
            total: get('found'),
            empty: get('none'),
          }
        ).update()
      },
    },
    inspector: {
      files: ['collection.js'],
      title: 'Inspector',
      module: 'collection',
      tip: 'Choose a subject or step through it with the arrows. Load collection.js. The preview copies static artwork, so keep interactive controls outside the picture.',
      render: () => `<section class="pr-inspector">
  <div class="pr-cluster" id="skyObjects" role="group" aria-label="Sky objects">
    <button class="pr-button" data-fact="Our closest star.">Sun</button>
    <button class="pr-button" data-fact="Our planet’s natural satellite.">Moon</button>
  </div>
  <div class="pr-panel" aria-live="polite"><h4 class="pr-heading" id="objectName"></h4><p id="objectFact"></p></div>
  <div class="pr-stat"><button class="pr-button" id="backOne">‹ Back</button><span id="pos"></span><button class="pr-button" id="nextOne">Next ›</button></div>
</section>`,
      bind: function mountInspector() {
        const get = (id) => document.getElementById(id)
        Playroom.inspector(get('skyObjects'), {
          title: get('objectName'),
          details: { fact: get('objectFact') },
          previous: get('backOne'),
          next: get('nextOne'),
          position: get('pos'),
        })
      },
    },
    award: {
      files: ['materials/foil.css'],
      title: 'Award',
      module: 'collection',
      variants: ['gold', 'silver', 'bronze'],
      tip: 'A double border doubles as a printable certificate. Choose a medal finish with materials/foil.css and explain what earned it in text.',
      render: (tone) => `<article class="pr-award">
  <b class="pr-badge" data-material="foil" data-rarity="${tone}" aria-hidden="true">★</b>
  <h4 class="pr-heading">Trail finder</h4>
  <p>You found all three trails at Lantern Lake.</p>
  <strong class="pr-ribbon">Camp field club</strong>
</article>`,
    },
    profile: {
      title: 'Profile',
      module: 'collection',
      tip: 'Pair the portrait with a status row and a clear next step. Supply your own link and totals from a save slot.',
      render: () => `<aside class="pr-profile mx-auto" style="max-width:18rem">
  <div class="pr-collectible mx-auto" data-variant="portrait" style="width:7rem">${hillside}</div>
  <h4 class="pr-heading">Camp Pip</h4>
  <p class="pr-stat">Trail stamps <b>2 of 3</b></p>
  <a href="#layouts" class="pr-button">Explore layouts ›</a>
</aside>`,
    },
    path: {
      files: ['progress.js'],
      title: 'Activity path',
      variants: ['explore', 'ordered'],
      tip: 'Visit each stop to stamp your trail. Choose Ordered to unlock stops in sequence. Load progress.js to keep your stamps on this device.',
      render: (variant) => `<section class="pr-window">
  <h4 class="pr-window-title">Trail passport <span id="trailTotal"></span></h4>
  <div class="pr-window-body pr-stack">
    <div class="pr-path" role="group" aria-label="Trail stops" id="trail" data-mode="${variant}">
      <button type="button">Dock</button>
      <button type="button">Woods</button>
      <button type="button">Camp</button>
    </div>
    <p role="status" class="font-bold" id="trailTip"></p>
    <p role="status" class="pr-notice" id="trailSave" hidden></p>
    <button type="button" class="pr-button" data-tone="paper" id="trailReset">Start over</button>
  </div>
</section>`,
      bind: function passport() {
        const get = (id) => document.getElementById(id)
        const root = get('trail')
        const ordered = root.dataset.mode === 'ordered'
        const slot = Playroom.saveSlot(
          'my-trail.' + root.dataset.mode,
          { stops: [] },
          {
            notice: get('trailSave'),
            validate: (data) => Playroom.indices(data.stops, 3),
          }
        )
        const trip = Playroom.path(root, {
          done: slot.data.stops,
          total: get('trailTotal'),
          ordered,
          onSelect(i) {
            if (trip.complete(i)) slot.save()
            trip.select(trip.next)
            update()
          },
        })
        function update() {
          get('trailTip').textContent =
            trip.done.length === 3
              ? 'All three stamps! Welcome to camp.'
              : trip.done.length
              ? 'Next stop · ' + root.children[trip.current].textContent
              : ordered
              ? 'Start at the dock.'
              : 'Pick a stop to begin.'
        }
        get('trailReset').onclick = () => {
          slot.reset()
          trip.reset()
          update()
          root.firstElementChild.focus()
        }
        update()
      },
    },
    character: {
      title: 'Guide',
      module: 'scene',
      variants: ['left', 'right', 'top', 'thought'],
      tip: 'Put the portrait first. Change data-side to point the bubble at the guide. Use an empty alt when the text already names the character.',
      render: (side) => `<div class="pr-character pr-notice" data-tone="guide" data-side="${
        side === 'thought' ? 'left' : side
      }">
  <svg aria-hidden="true" width="54" viewBox="0 0 90 90">
    <circle cx="45" cy="45" r="40" fill="#ffdc56" stroke="#6b3827" stroke-width="5"/>
    <path d="M30 31v6m30-6v6M26 54q19 20 38 0" stroke="#512e1e" stroke-linecap="round" stroke-width="6" fill="none"/>
  </svg>
  <p class="pr-speech" data-kind="${side === 'thought' ? 'thought' : 'speech'}">${
        side === 'thought' ? 'I wonder where the trail goes…' : 'Meet me by the tent!'
      }</p>
</div>`,
    },
    reactions: {
      files: ['playroom.js'],
      title: 'Reactions',
      variants: ['bounce', 'wiggle', 'pop', 'shake', 'float', 'sparkle', 'stamp'],
      tip: 'Choose a reaction, then press Replay. CSS plays it once. Replay uses playroom.js. Reduced motion keeps the message still.',
      render: (name) => `<div class="pr-cluster">
  <span class="pr-chip" data-reaction="${name}" id="badge">★ First trail complete!</span>
  <button type="button" id="replay" class="pr-button">Replay</button>
</div>`,
      bind: function replay() {
        const badge = document.getElementById('badge')
        document.getElementById('replay').onclick = () =>
          Playroom.react(badge, badge.dataset.reaction)
      },
    },
    meter: {
      files: ['playroom.js'],
      title: 'Stamps',
      module: 'scene',
      tip: 'Keep a visible count next to the stamp book. This example uses playroom.js to update the marks and the native progress bar together.',
      render: () => `<div class="pr-stack">
 <div class="pr-cluster">
   <div class="pr-meter" id="trailMarks"></div>
   <output class="pr-counter" id="trailCount"></output>
 </div>
 <progress class="pr-progress pr-meter" aria-label="Trails walked" id="trailMeter" max="4" value="1" style="--pr-segments:4"></progress>
 <button type="button" class="pr-button" id="walk">Walk a trail</button>
</div>`,
      bind: function walk() {
        const marks = document.getElementById('trailMarks')
        const meter = document.getElementById('trailMeter')
        const button = document.getElementById('walk')
        const names = ['Lake', 'Cabin', 'Meadow', 'Ridge']
        function update() {
          Playroom.stamps(marks, names, names.map((_, i) => i).slice(0, meter.value))
          document.getElementById('trailCount').textContent = meter.value + ' of 4'
          button.textContent = meter.value === 4 ? 'Start over' : 'Walk a trail'
        }
        button.onclick = () => {
          meter.value = (meter.value + 1) % 5
          update()
        }
        update()
      },
    },
    reward: {
      title: 'Reward',
      module: 'scene',
      tip: 'Pair the success color with a text explanation. For live updates, change the message inside the status region.',
      render: () =>
        `<p role="status" class="pr-notice pr-reward">★ You earned the Trail Scout patch!</p>`,
    },
    signpost: {
      title: 'Signposts',
      module: 'scene',
      tip: 'Use ordinary links to connect destinations. The filled marker and check mark indicate a visited stop.',
      render: () => `<nav class="pr-cluster" aria-label="Workshop trail">
  <a class="pr-button pr-signpost" data-earned href="#controls">Workshop ✓</a>
  <a class="pr-button pr-signpost" href="#layouts">Layouts</a>
  <a class="pr-button pr-signpost" href="#setup">Setup</a>
</nav>`,
    },
    spotlight: {
      title: 'Spotlight',
      module: 'scene',
      tip: 'Use --pr-art-width to change the split. Give the illustrated link a short heading.',
      render: () => `<a class="pr-spotlight" href="#layouts">
 ${hillside}
 <div class="p-2"><h4 class="pr-spotlight-title">Base camp</h4><b>See layouts →</b></div>
</a>`,
    },
    board: {
      files: ['playroom.js'],
      title: 'Button grid',
      module: 'scene',
      tip: 'Try the arrow keys, then Space to paint. Playroom.grid adds one Tab stop for a fixed grid of enabled native buttons. Load playroom.js for this example.',
      render: () =>
        `<div class="pr-board grid grid-cols-4" id="patches" role="group" aria-label="Use arrows to move and Space to paint"></div>`,
      bind: function board() {
        const patches = document.getElementById('patches')
        Playroom.buttons(
          patches,
          Array.from({ length: 8 }, (_, i) => i + 1),
          (_, cell) => {
            const pressed = cell.getAttribute('aria-pressed') !== 'true'
            cell.setAttribute('aria-pressed', pressed)
            cell.style.setProperty('--pr-swatch', pressed ? 'var(--pr-mint)' : 'var(--pr-surface)')
          },
          'min-h-pr-control'
        ).forEach((b) => b.setAttribute('aria-pressed', 'false'))
        Playroom.grid(patches, 4)
      },
    },

    window: {
      title: 'Window',
      variants: ['classic', 'inset', 'floating', 'frameless'],
      tip: 'Set --pr-window-edge to a full border such as 3px solid navy. The buttons inside keep their own borders. Frameless windows stay borderless.',
      render: (type) => `<section class="pr-window" data-variant="${type}">
  <h4 class="pr-window-title">Camp mailbox <span class="pr-chip">2 new</span></h4>
  <div class="pr-window-body">
    <strong>Meet at the boathouse</strong>
    <p>Bring your sketchbook. The herons are back!</p>
  </div>
</section>`,
    },
    'section-title': {
      title: 'Section title',
      variants: ['secondary', 'accent', 'primary'],
      tip: 'Use the heading level that fits your page. The title keeps the same treatment at any level.',
      render: (tone) => `<h4 class="pr-section-title" data-tone="${tone}">Today at camp</h4>`,
    },
    nav: {
      title: 'Navigation',
      tip: 'Use real links. Set aria-current on the current destination when the route changes.',
      render: () => `<nav class="pr-nav" aria-label="Workshop shortcuts">
  <a href="#components" aria-current="location">Components</a>
  <a href="#layouts">Layouts</a>
  <a href="#tokens">Colors</a>
</nav>`,
    },
    tile: {
      title: 'Media tile',
      variants: ['vertical', 'horizontal', 'icon'],
      tip: 'The first image or SVG follows the chosen layout. Use a link for a destination or a button for an action.',
      render: (layout) => `<a class="pr-tile" data-layout="${layout}" href="#layouts">
  ${hillside}
  <div><strong>Pitch a tent</strong><p>Explore layout recipes →</p></div>
</a>`,
    },
    'list-item': {
      title: 'List item',
      tip: 'A row can pair a thumbnail with a label, a score or an action. Use an ordinary list for a ranking.',
      render: () => `<ol class="pr-window">
  <li class="pr-list-item"><span class="pr-chip">1</span> Ruby <strong class="ml-auto">620</strong></li>
  <li class="pr-list-item"><span class="pr-chip" data-tone="mint">2</span> Fern <strong class="ml-auto">530</strong></li>
</ol>`,
    },
    swatch: {
      title: 'Swatch',
      tip: 'Try a paint. The check mark changes while the color stays put. The example includes the selection handler.',
      render: () => `<div class="pr-cluster" role="group" id="paints" aria-label="Paint color">
  <button type="button" class="pr-swatch" style="--pr-swatch:#ff9572" aria-label="Peach" aria-pressed="true"></button>
  <button type="button" class="pr-swatch" style="--pr-swatch:#78deb3" aria-label="Mint" aria-pressed="false"></button>
  <button type="button" class="pr-swatch" style="--pr-swatch:repeating-linear-gradient(45deg,#b9a4ee 0 6px,#fff 6px 12px)" aria-label="Lilac stripes" aria-pressed="false"></button>
  <output id="paintName">Peach</output>
</div>`,
      bind: selectPaint,
    },
    notice: {
      title: 'Notice',
      variants: ['info', 'hint', 'success', 'warning', 'danger'],
      tip: 'Always include the message in text. Add role="status" to a persistent region that receives live updates.',
      render: (tone) => {
        const message = {
          info: 'The nature walk starts at 10.',
          hint: 'Hint! Look for tracks near the lake.',
          success: 'You earned your first camp stamp!',
          warning: 'One picture left on your roll of film.',
          danger: 'The trail is closed today.',
        }
        return `<p class="pr-notice" data-tone="${tone}">${message[tone]}</p>`
      },
    },
    dialog: {
      title: 'Dialog',
      tip: 'Try the button, then press Escape. The browser handles focus and dismissal. Give each dialog a unique ID.',
      render: () => `<button type="button" class="pr-button" id="getPass">View camp pass</button>
<dialog id="campPass" class="pr-dialog pr-stack" aria-labelledby="passTitle">
  <header class="pr-dialog-header">
    <h4 class="pr-heading" id="passTitle">Camp pass</h4>
    <span class="pr-chip" data-tone="mint">Admit one</span>
  </header>
  <p>Good for a full day of adventures at Lantern Lake.</p>
  <form class="pr-dialog-actions" method="dialog">
    <button class="pr-button">Close</button>
  </form>
</dialog>`,
      bind: openPass,
    },
  }
  return entries
})()

// The sampler and the standalone reference both consume the same templates.
function recipeFiles(id, entry) {
  const layer = entry.module || id
  const core = [
    'window',
    'section-title',
    'nav',
    'tile',
    'list-item',
    'swatch',
    'notice',
    'dialog',
    'core',
  ]
  return ['playroom.css', ...(core.includes(layer) ? [] : [layer + '.css']), ...(entry.files || [])]
}

function recipeCode(entry, variant, options) {
  if (entry.files?.includes('links.js')) {
    // Pasted snippets may run before deferred head scripts. An offline page loads them first.
    return entry.render(variant, options) + '\n<script>\n' + entry.bind.toString() +
      '\nif (window.Playroom?.linkControls) ' + entry.bind.name + '()' +
      "\nelse document.addEventListener('DOMContentLoaded', () => {" +
      '\n  if (window.Playroom?.linkControls) ' + entry.bind.name + '()\n}, { once: true })\n</script>'
  }
  return (
    entry.render(variant, options) +
    (entry.bind ? '\n<script>(' + entry.bind.toString() + ')()</script>' : '')
  )
}

if (typeof module === 'object') module.exports = { workshopRecipes, recipeFiles, recipeCode }
