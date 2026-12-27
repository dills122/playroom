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
