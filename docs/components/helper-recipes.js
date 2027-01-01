// Each bind function is copied into its own standalone page by recipeCode.
function addHelperRecipes(add, all) {
  const games = 'Activity controls'
  const tools = 'Application tools'
  const scenes = 'Scenes and navigation'
  const layouts = 'Layout primitives'
  const activity = ['activities.css', 'activities.js']
  const activities = ['activities.js']
  const picture = (color, shape) =>
    'data:image/svg+xml,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="${color}"/>${shape}</svg>`
    )
  const sun = picture('#ffe6a4', '<circle cx="40" cy="40" r="23" fill="#e77414"/>')
  const moon = picture(
    '#112457',
    '<path d="M44 12a28 28 0 1 0 24 39A29 29 0 0 1 44 12" fill="#ffeb91"/>'
  )

  function example(group, id, title, aliases, use, tip, check, files, html, bind) {
    if (all[id]) throw Error('Duplicate helper recipe ' + id)
    add(group, id, title, id + ' ' + aliases, use, check, {
      files,
      tip,
      render: () => html,
      bind,
    })
  }

  // Each of these examples is also the full-page export. Keep setup local to its markup.
  const elements = ['elements.css', 'elements.js']
  const mapped = ['connected.css', ...elements]
  example(
    'Illustrated worlds',
    'connected',
    'Connected map',
    'pr-connected picture menu hotspots directory key pair a picture with a menu',
    'Pair a picture with a text menu. Use the same key for a location in both views.',
    'Change a button label or move it in the menu. The picture uses its key and coordinates, so the two views stay together.',
    'Choose Pond on the map, then Gate in the menu. Both sets of buttons should mark the same place.',
    mapped,
    `<div class="pr-stack">
  <pr-connected id="park" role="group" aria-label="Park map"></pr-connected>
  <div class="pr-nav" id="places" role="group" aria-label="Choose a place">
    <button type="button" data-key="gate" data-x="94" data-y="58">Gate</button>
    <button type="button" data-key="pond" data-x="290" data-y="98">Pond</button>
  </div>
  <output id="place">Gate</output>
</div>`,
    function parkMap() {
      const menu = document.querySelector('#places')
      const layers = Array.from(menu.children, button => ({
        type: 'control', key: button.dataset.key, label: button.textContent,
        x: Number(button.dataset.x), y: Number(button.dataset.y),
        width: 148, height: 82, radius: 36,
      }))
      document.querySelector('#park').options = {
        project: {
          format: 'playroom-connected', version: 1, title: 'Park', parameter: 'Time',
          value: 0, selected: 'gate', wide: { width: 384, height: 156, layers },
        },
        directory: { root: menu },
        activate(key, layer) {
          document.querySelector('#place').textContent = layer.label
        },
      }
    }
  )

  example(
    'Form controls',
    'picker',
    'Button picker',
    'pr-picker choose one day night pressed button group selectKey restore choice',
    'Choose one of a few visible buttons. Restore a saved choice by key, even if the buttons change order.',
    'A press calls change, including a repeat press. Calling selectKey updates the pressed button silently. Render any text you own when restoring.',
    'Choose Night and then Day. Try Tab and Space. The field note should follow the pressed button.',
    elements,
    `<div class="pr-stack">
  <pr-picker id="shift" class="pr-nav" role="group" aria-label="Time of day">
    <button type="button" data-key="day">Day</button>
    <button type="button" data-key="night">Night</button>
  </pr-picker>
  <output id="clue">Look for a dragonfly.</output>
</div>`,
    function shiftPicker() {
      const clues = { day: 'Look for a dragonfly.', night: 'Listen for a frog.' }
      document.querySelector('#shift').options = {
        change(index, button) {
          document.querySelector('#clue').textContent = clues[button.dataset.key]
        },
      }
    }
  )

  example(
    games,
    'sequence',
    'Step through a sequence',
    'pr-sequence previous next steps counter slideshow captions restore silent',
    'Step through a list with Previous and Next. Keep the caption, counter and end buttons in sync.',
    'Use end: "wrap" to cycle. To restore the second stop without calling change, use controller.select(1, { silent: true }).',
    'Advance to the third stop and back. At each end, the button pointing past the list is disabled.',
    elements,
    `<pr-sequence class="pr-stack" id="walk">
  <output class="pr-heading">Start at the gate.</output>
  <div class="pr-cluster">
    <button class="pr-button" type="button" data-back>Previous</button>
    <span data-count></span>
    <button class="pr-button" type="button" data-next>Next</button>
  </div>
</pr-sequence>`,
    function walkSequence() {
      const walk = document.querySelector('#walk')
      walk.options = {
        items: ['Start at the gate.', 'Follow the stream.', 'Finish at the pond.'],
        caption: walk.querySelector('output'),
        position: walk.querySelector('[data-count]'),
        previous: walk.querySelector('[data-back]'),
        next: walk.querySelector('[data-next]'),
      }
    }
  )

  example(
    scenes,
    'link-controls',
    'Link controls',
    'linkControls autoLinks data-pr-link shared selection together sync connect controls composition nested scope hierarchy select picker data-key',
    'Choose a station by name or number. The buttons and menu use the same keys in different orders. Playroom keeps the choices together.',
    'Match each button data-key to an option value. Use render for the readout and onChange for work that should only run on a new choice. A repeat press redraws without adding to the count.',
    'Pick Acorn FM, then choose Channel 1 from the menu. Try swapping the two options in the downloaded HTML. The name should still match the channel.',
    [...elements, 'links.js'],
    `<div class="pr-card pr-stack">
  <pr-picker id="stations" class="pr-nav" role="group" aria-label="Station">
    <button type="button" data-key="pond">Pond Radio</button>
    <button type="button" data-key="acorn">Acorn FM</button>
  </pr-picker>
  <label>Channel
    <select id="channels" class="pr-input">
      <option value="acorn">Channel 2</option>
      <option value="pond" selected>Channel 1</option>
    </select>
  </label>
  <output id="now" class="pr-panel">Pond Radio · Birdwatch</output>
  <p>Station changes <strong id="tunes">0</strong></p>
</div>`,
    function radio() {
      const stations = document.querySelector('#stations')
      const channels = document.querySelector('#channels')
      const shows = { pond: 'Pond Radio · Birdwatch', acorn: 'Acorn FM · Story hour' }
      let changes = 0
      Playroom.linkControls({ station: [stations, channels] }, {
        render({ station }) {
          document.querySelector('#now').textContent = shows[station]
        },
        onChange() {
          document.querySelector('#tunes').textContent = String(++changes)
        },
      })
    }
  )

  example(
    scenes,
    'browse-results',
    'Browse search results',
    'catalog sequence drawer filter results search show details link components play together change callback',
    'Search the field notes, step through the matches and open a fact. The catalog supplies the list. Previous and Next read that list each time you move.',
    'Use change(rows) when one control produces new content. Here it replaces the reading list and returns to the first match. Use Link controls when two views share a fixed set of choices.',
    'Search for lake, go to the second match and open its fact. Press Escape, then search for moon. The old result should disappear and its button should be disabled.',
    ['collection.css', 'direction.css', ...elements],
    `<section id="fieldBook" class="pr-stack">
  <h2 class="pr-heading">Field notes</h2>
  <div id="reader" class="pr-stack" hidden>
    <label>Animal or habitat
      <input type="search" class="pr-input" placeholder="Try lake" id="query">
    </label>
    <pr-sequence class="pr-stack">
      <output class="pr-panel">No matches. Try another name.</output>
      <div class="pr-cluster">
        <button type="button" class="pr-button" data-back>Previous</button>
        <span data-count></span>
        <button type="button" class="pr-button" data-next>Next</button>
      </div>
    </pr-sequence>
    <button type="button" id="fact" class="pr-button" data-tone="blue">Open fact</button>
  </div>
  <pr-catalog>
    <ul class="pr-stack">
      <li><strong>Otter · Lake</strong><p>Look for tracks with five toes.</p></li>
      <li><strong>Owl · Woods</strong><p>Listen for a call at dusk.</p></li>
      <li><strong>Frog · Lake</strong><p>Watch the water for ripples.</p></li>
    </ul>
  </pr-catalog>
  <pr-drawer>
    <dialog class="pr-panel" aria-labelledby="animal">
      <h2 class="pr-heading" id="animal"></h2>
      <p data-body></p>
      <form method="dialog"><button class="pr-button">Close</button></form>
    </dialog>
  </pr-drawer>
</section>`,
    function fieldBook() {
      const find = selector => document.querySelector('#fieldBook ' + selector)
      const catalog = find('pr-catalog')
      const pages = find('pr-sequence')
      const drawer = find('pr-drawer')
      const title = find('output')
      const empty = title.textContent
      let matches = []
      pages.options = {
        items: () => matches, initial: false,
        previous: find('[data-back]'), next: find('[data-next]'), position: find('[data-count]'),
        change(item) { title.textContent = item.name },
      }
      catalog.options = {
        items: Array.from(catalog.querySelectorAll('li'), row => ({
          name: row.querySelector('strong').textContent, fact: row.querySelector('p').textContent,
        })),
        search: find('#query'), searchFields: ['name'],
        change(rows) {
          matches = rows
          if (!rows.length) title.textContent = empty
          find('#fact').disabled = !rows.length
          pages.controller?.select(0)
        },
      }
      function ready() {
        Playroom.whenReady([catalog, pages, drawer], () => {
          pages.controller.select(0)
          find('#fact').onclick = () => {
            const item = matches[pages.controller.index]
            if (item) drawer.controller.show(item.name, item.fact)
          }
          catalog.hidden = true
          find('#reader').hidden = false
        })
      }
      if (typeof Playroom !== 'undefined' && Playroom.whenReady) ready()
      else catalog.addEventListener('pr-ready', ready, { once: true })
    }
  )

  example(
    scenes,
    'trail-guide',
    'Build a trail guide',
    'combine components build a site whenReady multiple controls browser back history restore state deep link map and menu',
    'Connect a map, time picker and walking route. Each stop has one key, one position and two clues. A shared link opens the same stop at the same time of day.',
    'Change a stop in the HTML list. Its name, map button, menu and walking order come from that list. Keep each id unique and stable so saved links keep working.',
    'Choose Pond, switch to Night and press Next. Use Back to return to Pond at night. Download the HTML ZIP, edit a clue and reload.',
    [...mapped, 'links.js'],
    `<section class="pr-card pr-stack" id="trail">
  <h2 class="pr-heading">Pond Club nature trail</h2>
  <div class="pr-stack" id="tour" hidden>
    <pr-picker class="pr-nav" role="group" aria-label="Time of day">
      <button type="button" data-key="day">Day</button>
      <button type="button" data-key="night">Night</button>
    </pr-picker>
    <pr-connected role="group" aria-label="Trail map"></pr-connected>
    <div class="pr-nav" id="stops" role="group" aria-label="Trail stops"></div>
    <pr-sequence class="pr-stack">
      <output class="pr-panel"></output>
      <div class="pr-cluster">
        <button type="button" class="pr-button" data-back>Previous</button>
        <span data-count></span>
        <button type="button" class="pr-button" data-next>Next</button>
      </div>
    </pr-sequence>
  </div>
  <details open>
    <summary>All field notes · day and night</summary>
    <ol class="pr-stack">
      <li id="gate" data-x="68" data-y="120">
        <strong>Gate</strong>
        <p>Look for butterfly wings.</p><p>Watch for moths by the lamp.</p>
      </li>
      <li id="pond" data-x="202" data-y="52">
        <strong>Pond</strong>
        <p>Spot a turtle on a log.</p><p>Listen for tree frogs.</p>
      </li>
      <li id="oak" data-x="336" data-y="120">
        <strong>Oak</strong>
        <p>Find an acorn cap.</p><p>Listen for a hoot.</p>
      </li>
    </ol>
  </details>
</section>`,
    function natureTrail() {
      const trail = document.querySelector('#trail')
      const map = trail.querySelector('pr-connected')
      const time = trail.querySelector('pr-picker')
      const walk = trail.querySelector('pr-sequence')
      const menu = trail.querySelector('#stops')
      const notes = Array.from(trail.querySelectorAll('li'))
      const keys = notes.map(note => note.id)
      const layers = []
      for (const [i, note] of notes.entries()) {
        const label = note.querySelector('strong').textContent
        const button = document.createElement('button')
        button.type = 'button'
        button.dataset.key = note.id
        button.textContent = label
        menu.append(button)
        layers.push({
          type: 'control', key: note.id, label, radius: 34, width: 118, height: 78,
          x: Number(note.dataset.x), y: Number(note.dataset.y),
        })
        if (i) layers.unshift({ type: 'connector', key: 'path-' + i, label: 'Path',
          kind: 'curve', from: keys[i - 1], to: note.id })
      }
      map.options = {
        project: {
          format: 'playroom-connected', version: 1, title: 'Trail', parameter: 'Time',
          value: 0, wide: { width: 404, height: 174, layers },
        },
        directory: { root: menu },
      }
      walk.options = {
        items: keys, initial: false,
        previous: walk.querySelector('[data-back]'), next: walk.querySelector('[data-next]'),
        position: walk.querySelector('[data-count]'),
      }

      // The map and steps share a stop. Time is independent. Save both in the URL.
      Playroom.linkControls({ stop: [map, walk], shift: time }, {
        hash: 'trail',
        render({ stop, shift }) {
          const note = notes[keys.indexOf(stop)]
          walk.querySelector('output').textContent = note.querySelector('strong').textContent +
            ' · ' + note.querySelectorAll('p')[shift === 'night' ? 1 : 0].textContent
          if (trail.querySelector('#tour').hidden) {
            trail.querySelector('#tour').hidden = false
            trail.querySelector('details').open = false
          }
        },
      })
    }
  )

  example(
    games,
    'pattern',
    'Repeat the lights',
    'sequence memory game light pad pattern',
    'Play a growing sequence that a visitor can repeat one light at a time.',
    'Give each pad a number so color is optional. Change the prompts with messages and save scores in round.',
    'Start, then press the number you saw. Start again to add a second light. Try a wrong number.',
    activity,
    `<div class="pr-stack" id="lights">
  <div class="pr-cluster">
    <button class="pr-button" id="start">Start</button>
    <b id="screen">0</b>
  </div>
  <div class="pr-cluster">
    <button class="pr-anchor pr-button pr-light-pad">1</button>
    <button class="pr-anchor pr-button pr-light-pad" style="--light:var(--pr-mint)">2</button>
    <button class="pr-anchor pr-button pr-light-pad" style="--light:var(--pr-rose)">3</button>
  </div>
  <p role="status">Press Start, watch the numbers, then repeat them.</p>
  <p>Longest run <strong id="best">0</strong></p>
</div>`,
    function repeat() {
      const root = document.querySelector('#lights')
      const best = root.querySelector('#best')
      Playroom.pattern(root, {
        start: root.querySelector('#start'),
        screen: root.querySelector('#screen'),
        message: root.querySelector('[role=status]'),
        messages: { turn: 'Your turn. Repeat the numbers.' },
        round: ({ score }) => {
          best.textContent = Math.max(score, Number(best.textContent))
        },
      })
    }
  )

  example(
    games,
    'match',
    'Match a pair',
    'pairs memory game keyboard',
    'Let visitors pair two related controls and keep completed pairs out of the next turn.',
    'Use matching data attributes for the rule. Keep the reset button outside the set of pads.',
    'Match a sound to an animal with the keyboard. After both pairs, focus moves to Again.',
    activities,
    `<div id="pairs" class="pr-stack">
  <p role="status">Which animal makes each sound?</p>
  <div class="pr-cluster">
    <button class="pr-button" data-pair="cat">Cat</button>
    <button class="pr-button" data-pair="duck">Duck</button>
    <button class="pr-button" data-pair="duck">Quack</button>
    <button class="pr-button" data-pair="cat">Meow</button>
  </div>
  <button class="pr-button" id="again">Again</button>
</div>`,
    function pairs() {
      const root = document.querySelector('#pairs')
      const message = root.querySelector('[role=status]')
      const reset = root.querySelector('#again')
      reset.onclick = () => {
        message.textContent = 'Which animal makes each sound?'
      }
      Playroom.match(root, {
        items: root.querySelectorAll('[data-pair]'),
        reset,
        test: (a, b) => a.dataset.pair === b.dataset.pair,
        select: (a) => {
          message.textContent = 'Find the partner for ' + a.textContent + '.'
        },
        change(a, b, success, count) {
          message.textContent = success ? count + ' of 2 pairs found!' : 'Try another pair.'
        },
      })
    }
  )

  example(
    games,
    'place',
    'Place stickers',
    'decal move stamps undo redo',
    'Add a sticker to a picture, move it and undo the last edit.',
    'Give the canvas a size and position it relatively. Each sticker button needs a picture and a name.',
    'Choose a sticker and tap the sky. Focus the sky and move it with arrow keys, then try Undo.',
    activity,
    `<div class="pr-stack">
  <div class="pr-cluster" id="stickers">
    <button class="pr-button"><img alt="" width="26" height="26" src="${sun}">Sun</button>
    <button class="pr-button"><img alt="" width="26" height="26" src="${moon}">Moon</button>
  </div>
  <div id="sky" class="pr-panel" tabindex="0" role="group" aria-label="Sky. Use arrows to move your last sticker."
       style="position:relative;aspect-ratio:3/2;max-width:26rem;width:100%;background:var(--pr-sky)"></div>
  <div class="pr-cluster">
    <button class="pr-button" id="undo">Undo</button>
    <button class="pr-button" id="redo">Redo</button>
  </div>
</div>`,
    function stickers() {
      Playroom.place(document.querySelector('#sky'), {
        items: document.querySelectorAll('#stickers button'),
        undo: document.querySelector('#undo'),
        redo: document.querySelector('#redo'),
      })
    }
  )

  example(
    tools,
    'history',
    'Undo and redo',
    'history changes snapshot stack',
    'Keep a short history of edits for a drawing, counter or form.',
    'Push a fresh value after each edit. The change callback receives a copy plus the availability of Undo and Redo.',
    'Add two stars, undo once and add a new star. Redo should now be unavailable.',
    activities,
    `<div class="pr-stack" id="stars">
  <output>0 stars</output>
  <div class="pr-cluster">
    <button class="pr-button">Add a star</button>
    <button class="pr-button" disabled>Undo</button>
    <button class="pr-button" disabled>Redo</button>
  </div>
</div>`,
    function starHistory() {
      const root = document.querySelector('#stars')
      const [more, undo, redo] = root.querySelectorAll('button')
      const stack = Playroom.history(0, {
        change(n, back, forward) {
          root.querySelector('output').textContent = n + (n === 1 ? ' star' : ' stars')
          undo.disabled = !back
          redo.disabled = !forward
        },
      })
      more.onclick = () => stack.push(stack.value + 1)
      undo.onclick = stack.undo
      redo.onclick = stack.redo
    }
  )

  example(
    games,
    'timeline',
    'Timed steps',
    'sequence timeline countdown play stop',
    'Run a short sequence with a deliberate beginning and end.',
    'Use delay for a default pace or give each item a duration in milliseconds. Starting again cancels the previous run.',
    'Start the countdown, stop at two, then start again and wait for Liftoff.',
    activities,
    `<div class="pr-cluster" id="launch">
  <button class="pr-button">Start</button><button class="pr-button">Stop</button>
  <output>Ready</output>
</div>`,
    function launch() {
      const root = document.querySelector('#launch')
      const [start, stop] = root.querySelectorAll('button')
      const display = root.querySelector('output')
      const countdown = Playroom.timeline({
        delay: 1000,
        frame: (number) => {
          display.textContent = number
        },
        finish: () => {
          display.textContent = 'Liftoff!'
        },
      })
      start.onclick = () => countdown.play([3, 2, 1])
      stop.onclick = () => {
        countdown.stop()
        display.textContent = 'Stopped'
      }
    }
  )

  example(
    games,
    'storyboard',
    'Make a picture strip',
    'storyboard tickets scene sequence movie replay',
    'Let a visitor arrange pictures and play them back in order.',
    'Keep the frames in the same order as the ticket buttons. Pair each picture with alt text and a caption.',
    'Pick three tickets in any order, then press Play. Clear should return to the first picture and empty the strip.',
    activity,
    `<div id="strip-maker" class="pr-stack">
  <figure class="pr-cluster">
    <img id="picture" width="76" height="76" src="${sun}" alt="Bright sun">
    <figcaption>Make a day in three pictures.</figcaption>
  </figure>
  <div class="pr-cluster">
    <button class="pr-button pr-ticket pr-anchor">Day</button>
    <button class="pr-button pr-ticket pr-anchor" data-night="${moon}">Night</button>
    <button class="pr-button" id="play">Play</button>
    <button class="pr-button" id="clear">Clear</button>
  </div>
  <div id="strip" class="pr-cluster"></div>
  <p role="status">Choose your first ticket.</p>
</div>`,
    function project() {
      const root = document.querySelector('#strip-maker')
      const image = root.querySelector('#picture')
      Playroom.storyboard(root, {
        image,
        caption: root.querySelector('figcaption'),
        frames: [
          [image.src, 'Bright sun', 'Good morning!'],
          [root.querySelector('[data-night]').dataset.night, 'Crescent moon', 'Sweet dreams.'],
        ],
        play: root.querySelector('#play'),
        reset: root.querySelector('#clear'),
        strip: root.querySelector('#strip'),
        message: root.querySelector('[role=status]'),
      })
    }
  )

  example(
    scenes,
    'actions',
    'Scene actions',
    'toggle count messages actions',
    'Attach a counter or a toggle to a named object in a scene.',
    'Match each data-key to a command. A single status line can announce both controls.',
    'Switch the torch twice, then collect two shells. Listen for a different status after each press.',
    ['world.js'],
    `<div class="pr-stack" id="cove">
  <div class="pr-cluster">
    <button class="pr-button" data-key="torch">Torch</button>
    <button class="pr-button" data-key="shell">Collect shell</button>
  </div>
  <p role="status">Explore the shore.</p>
</div>`,
    function explore() {
      const cove = document.querySelector('#cove')
      Playroom.actions(
        cove,
        {
          torch: { action: 'toggle' },
          shell: { action: 'count', text: 'Shells' },
        },
        { status: cove.querySelector('[role=status]') }
      )
    }
  )

  example(
    scenes,
    'directory',
    'Text directory',
    'scene directory navigation index text only',
    'Offer a text version of a picture menu without duplicating its actions.',
    'Use direct children with data-key and an accessible name. The directory mirrors selection and forwards clicks.',
    'Select the cave, switch to Text only and choose the lighthouse. Both menus should share the current destination.',
    ['world.css', 'world.js'],
    `<div class="pr-stack">
  <button class="pr-button" id="plain">Text only</button>
  <div class="pr-cluster" id="island">
    <button class="pr-button pr-orb pr-anchor" data-key="cave" aria-label="Cave">▲</button>
    <button class="pr-button pr-orb pr-anchor" data-key="tower" aria-label="Lighthouse">☀</button>
  </div>
  <div class="pr-directory" role="group" aria-label="Island destinations"></div>
  <output>Choose a place.</output>
</div>`,
    function islandGuide() {
      const map = document.querySelector('#island')
      map.onclick = (event) => {
        const stop = event.target.closest('[data-key]')
        if (stop) document.querySelector('output').textContent = stop.getAttribute('aria-label')
      }
      Playroom.directory(
        map,
        document.querySelector('.pr-directory'),
        document.querySelector('#plain')
      )
    }
  )

  example(
    tools,
    'movable',
    'Move a panel',
    'movable drag drop keyboard arrows reposition',
    'Give a small floating panel a drag handle that also responds to arrow keys.',
    'Place an absolute panel inside a positioned parent. Keep the handle focusable and reserve touch dragging for that handle.',
    'Drag the handle to an edge. Use Shift and an arrow key for a large step or Home to reset.',
    ['direction.js'],
    `<div class="pr-panel" style="position:relative;height:13rem">
  <div class="pr-card" id="note" style="position:absolute;max-width:100%">
    <button class="pr-button" style="touch-action:none;cursor:move" aria-describedby="hint">Move me</button>
    <p id="hint">Drag or use arrows.</p>
  </div>
</div>`,
    function moveNote() {
      const note = document.querySelector('#note')
      Playroom.movable(note, note.querySelector('button'))
    }
  )

  example(
    layouts,
    'fit-screen',
    'Fit to screen',
    'fitScreen full screen viewport scale canvas',
    'Fit a canvas into a window and keep an unscaled switch within reach.',
    'Use --pr-screen-height for a bounded preview. Remove it for the full viewport. Smart mode returns to scrolling when controls would become too small.',
    'Toggle Fit to screen. The picture changes size while the switch keeps its original size.',
    ['direction.css', 'direction.js'],
    `<div class="pr-panel" id="viewer" style="--pr-screen-height:16rem">
  <section class="pr-card" style="min-height:14rem;text-align:center">
    <h2 class="pr-heading">Moon station</h2>
    <p>One small step</p>
    <p>320,000 km from home</p>
  </section>
  <footer><button data-fit-toggle>Fit to screen</button></footer>
</div>`,
    function fit() {
      const viewer = document.querySelector('#viewer')
      Playroom.fitScreen(viewer, { canvas: viewer.querySelector('section'), smart: true })
    }
  )

  example(
    scenes,
    'page-links',
    'Linked pages',
    'pages hash route history fragment navigation',
    'Switch between short sections with links that work with the browser’s Back button.',
    'Give each link a fragment matching a data-page value. For a long document, use ordinary anchor links instead.',
    'Choose Night and check focus on the heading. Use Back to return to Day.',
    ['progress.js'],
    `<div id="almanac" class="pr-stack">
  <nav aria-label="Time of day" class="pr-nav">
    <a href="#day">Day</a><a href="#night">Night</a>
  </nav>
  <section data-page="day"><h2 class="pr-heading">Day</h2>The bees are awake.</section>
  <section data-page="night"><h2 class="pr-heading">Night</h2>Listen for owls.</section>
</div>`,
    function almanac() {
      const book = document.querySelector('#almanac')

      Playroom.pages(book)
      if (location.pathname === 'srcdoc') {
        for (const link of book.querySelectorAll('a')) link.href = 'about:srcdoc' + link.hash
      }
    }
  )
}
if (typeof module === 'object') module.exports = addHelperRecipes
