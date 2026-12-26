/* Each record owns its usage note, check, markup and file requirements.
   Existing workshop recipes stay executable on their own and in the sampler. */
const library = (() => {
  const original =
    typeof module === 'object'
      ? require('../../showcase/recipes.js').workshopRecipes
      : workshopRecipes
  const all = {}
  function add(group, id, title, aliases, use, check, recipe = original[id]) {
    if (!recipe || all[id]) throw Error('Invalid recipe ' + id)
    all[id] = { module: 'core', ...recipe, title, group, aliases, use, check }
    if (original[id]) all[id].module = recipe.module || id
  }
  const inputs = 'Form controls',
    worlds = 'Illustrated worlds'
  add(
    inputs,
    'select',
    'Select',
    'pr-input dropdown drop-down picker menu listbox',
    'Let someone pick one item from a long list. For a few options people need to compare, use a radio group.',
    'Tab to the field and use the arrow keys to change parks. Try the long name on a phone. The browser or operating system may draw the open menu.',
    {
      variants: ['standard', 'long labels', 'disabled', 'radio group'],
      tip: 'Keep the native select inside its label. Use the same name for all radios in a group. The disabled example keeps its current choice.',
      render(mode) {
        const parks = [
          'Lantern Lake',
          'Cedar Ridge',
          'Fox Hollow',
          'Pine Creek',
          'Moon Bay',
          'Otter Point',
        ]
        if (mode === 'radio group')
          return (
            '<fieldset class="pr-stack"><legend class="pr-heading">Where shall we camp?</legend>\n' +
            parks
              .slice(0, 3)
              .map(
                (park, i) =>
                  '  <label class="pr-choice"><input type="radio" name="park" value="' +
                  park +
                  '"' +
                  (i ? '' : ' checked') +
                  '> ' +
                  park +
                  '</label>'
              )
              .join('\n') +
            '\n</fieldset>'
          )
        if (mode === 'long labels') parks[0] = 'Lantern Lake Nature Preserve and Lookout Point'
        return (
          '<label class="pr-stack" style="width:min(100%,22rem)">\n  <span class="pr-heading">Where shall we camp?</span>\n  <select name="park" class="pr-input"' +
          (mode === 'disabled' ? ' disabled' : '') +
          '>\n' +
          parks.map((park) => '    <option>' + park + '</option>').join('\n') +
          '\n  </select>\n  <span>Choose one campsite for the weekend.</span>\n</label>'
        )
      },
    }
  )
  add(
    worlds,
    'object',
    'Art button',
    'pr-object illustration animation motion pause wobble',
    'Turn an illustration into a single action. For multiple places to explore inside one image, choose Scene.',
    'Tab to the picture. Press Space twice to pause and resume. The button stays still while its art moves. With reduced motion the picture stays still too.'
  )
  add(
    worlds,
    'orb',
    'Orbit buttons',
    'pr-orb pr-connection pr-marker connector railroad path route numbers',
    'Connect steps that belong in a sequence. A plain navigation list works better for unrelated destinations.',
    'Follow 1, 2 and 3 with Tab and Enter. Listen for the next step and the final message. Reset and try again at phone width.'
  )

  const scenes = 'Scenes and navigation',
    pages = 'Page elements',
    tools = 'Activity controls',
    collections = 'Collections',
    feedback = 'Progress and feedback',
    layouts = 'Layout primitives'
  const notes = [
    [
      scenes,
      'scene',
      'map pr-hotspot image links',
      'Use a few landmarks as destinations on one picture. Choose Composition for separate movable controls.',
      'Tab through both signs, then narrow the window. They should become a readable list under the picture.',
    ],
    [
      worlds,
      'world',
      'regions fit screen shell',
      'Arrange a masthead, stage and tools around one activity while preserving the reading order.',
      'Try Cockpit and Theater. Follow the dock link by keyboard in both.',
    ],
    [
      worlds,
      'composition',
      'pr-center pr-anchor arc radial orbit free links',
      'Place links around a drawing when their positions matter. Use a cluster for ordinary rows.',
      'Try the arc, then shrink the window. Check that all four links remain reachable in source order.',
    ],
    [
      tools,
      'stage',
      'pr-screen pr-stage-title pr-grille television',
      'Frame a single changing activity. For a multi-step story, add a Storybook.',
      'Compare the television and laboratory frames at the narrowest width. Keep the title outside the image.',
    ],
    [
      tools,
      'console',
      'materials switch lamp',
      'Group a switch with the readout it changes. Choose a toolbar for independent actions.',
      'Activate Lamp using Space. Check that the readout and switch change together.',
    ],
    [
      tools,
      'storybook',
      'slides sequence pager',
      'Present an ordered story in small steps with a visible position.',
      'Read all three pages using Next, then replay. Check the changing caption.',
    ],
    [
      tools,
      'guide',
      'hint clue repeat',
      'Offer an optional prompt that visitors can repeat while staying in the activity.',
      'Request a hint twice. The control should keep focus and announce a clue.',
    ],
    [
      tools,
      'start',
      'activity begin results replay',
      'Use separate start, play and results panels when a task has a definite end.',
      'Complete the activity, then start over. Watch where focus goes at each step.',
    ],
    [
      collections,
      'collectible',
      'sticker specimen portrait card',
      'Give each collectible a recognizable silhouette and a readable name.',
      'Compare the sticker and trading frames. Check that the name still identifies the object without its picture.',
    ],
    [
      collections,
      'binder',
      'album inventory scrapbook',
      'Show collected and missing items side by side. Use Catalog to search many items.',
      'Collect all three items in any order. Open the reward once it unlocks.',
    ],
    [
      collections,
      'catalog',
      'search filter collection',
      'Offer search and filtering when the whole set is too large to scan.',
      'Combine a search with a habitat filter. Clear both and confirm the whole set returns.',
    ],
    [
      collections,
      'inspector',
      'details preview selection',
      'Reveal more about a selected item without leaving the collection.',
      'Select two objects by keyboard. Confirm the subject and description change together.',
    ],
    [
      collections,
      'award',
      'certificate medal foil',
      'Mark a completed activity with a printable achievement.',
      'Switch the medal finish and preview the printed page. The reason for the award should remain legible without color.',
    ],
    [
      collections,
      'profile',
      'avatar totals',
      'Give a returning visitor a personal summary and a next step.',
      'Read the totals, then move to the link with Tab. Replace the sample totals with saved progress.',
    ],
    [
      feedback,
      'path',
      'stops trail saved progress',
      'Use a path to show completed steps that people can revisit.',
      'Choose Ordered, complete a step and reload. Use Start over to clear the current trail.',
    ],
    [
      scenes,
      'character',
      'mascot speech bubble thought',
      'Give a prompt a speaker without making the illustration essential to the message.',
      'Compare left, right and thought treatments. Check the bubble points toward the speaker.',
    ],
    [
      feedback,
      'reactions',
      'animation wiggle bounce',
      'Emphasize one change briefly. Keep a visible message when motion is disabled.',
      'Press Replay with reduced motion enabled. The label should still explain the result.',
    ],
    [
      feedback,
      'meter',
      'stamps tally',
      'Show individual marks when each step matters. A native progress bar works for a continuous task.',
      'Add marks and compare the written count with the progress bar.',
    ],
    [
      feedback,
      'reward',
      'prize completion',
      'Celebrate a milestone alongside a clear explanation of what was earned.',
      'Read the reward with the decorative image covered. The achievement should still be clear.',
    ],
    [
      scenes,
      'signpost',
      'wayfinding earned',
      'Point toward a small set of named destinations. Mark visited stops in text.',
      'Tab to each destination. Check that the earned marker stays distinguishable at small sizes.',
    ],
    [
      scenes,
      'spotlight',
      'pr-spotlight-title highlight feature',
      'Give one featured destination an illustrated entrance. Use tiles for several equal choices.',
      'Focus the entire feature with Tab and verify its destination has a readable name.',
    ],
    [
      tools,
      'board',
      'grid squares keyboard',
      'Use a two-dimensional grid when the relative positions of choices matter.',
      'Move between cells with arrow keys. Press Space to toggle one and verify the pressed state.',
    ],
    [
      pages,
      'window',
      'panel desktop chrome',
      'Group a short task in a framed window. Use Dialog if the task should take over focus.',
      'Compare frameless and inset treatments. Verify the heading still identifies the content.',
    ],
    [
      pages,
      'section-title',
      'divider heading',
      'Label a new section with a short landmark that stands out from body text.',
      'Switch tones. Keep the heading level consistent with the surrounding page.',
    ],
    [
      scenes,
      'nav',
      'menu navigation links',
      'Use ordinary links to move between sections. Give the active location a distinct state.',
      'Move through the links with Tab. Only one destination should be marked current.',
    ],
    [
      pages,
      'tile',
      'media card link icon',
      'Make the whole illustrated tile one destination when the image and text lead to the same place.',
      'Change the orientation. Tab once to focus the complete tile.',
    ],
    [
      pages,
      'list-item',
      'row',
      'Pair an item name with a short detail in a compact row.',
      'Check the row with a narrow window and make sure the label stays readable.',
    ],
    [
      inputs,
      'swatch',
      'paint color choice palette',
      'Offer a small set of colors with spoken names and a visible selection.',
      'Choose a color by keyboard and compare the displayed name with the selected button.',
    ],
    [
      feedback,
      'notice',
      'warning success danger hint',
      'Keep important feedback visible next to the task. Use a dialog only for a required response.',
      'Switch between the tones. Check that the text still communicates the result without color.',
    ],
    [
      pages,
      'dialog',
      'modal popup',
      'Ask for a focused response while keeping the original page in place.',
      'Open the pass, press Escape and check that focus returns to the opener.',
    ],
  ]
  for (const [group, id, aliases, use, check] of notes)
    add(group, id, original[id].title, aliases, use, check)
  const basics = typeof module === 'object' ? require('../../showcase/basics.js') : patterns
  for (const [group, id, position, title, terms, use, tip, check] of [
    [
      inputs,
      'choice',
      0,
      'Checkbox',
      'choices checkbox check input',
      'Let visitors select several independent things. Use radios if only one answer is valid.',
      'Wrap the entire label around its input for a larger target.',
      'Press Space on each choice. Both can be checked at once.',
    ],
    [
      inputs,
      'range',
      1,
      'Range input',
      'slider scale',
      'Adjust a number within a known range when approximate values are useful.',
      'Choose minimum, maximum and step together. Give the slider a meaningful unit.',
      'Use the arrow keys to change the value in steps of two.',
    ],
    [
      feedback,
      'progress',
      2,
      'Progress',
      'bar percent loading',
      'Show how much of a task is done. Use Meter for individual achievements.',
      'Set max to the actual total. Omit value only while the amount is unknown.',
      'Compare the label with the filled portion. Both describe three of four.',
    ],
    [
      inputs,
      'radio',
      3,
      'Radio group',
      'pr-choice single select option',
      'Keep a few mutually exclusive options visible for easy comparison.',
      'Use a fieldset and legend for the group and one shared name.',
      'Use the arrow keys inside the group. Exactly one choice stays selected.',
    ],
    [
      inputs,
      'button',
      4,
      'Button',
      'action disabled locked submit',
      'Trigger an action. For a change of location, use a link.',
      'These are visual states. Attach an action to a button or use type="submit" inside a form.',
      'Tab through the examples. The disabled button should be skipped.',
    ],
    [
      pages,
      'chip',
      5,
      'Labels',
      'tags chips',
      'Mark a short status next to an item. Keep the wording meaningful without color.',
      'Use a button for an interactive tag. A plain chip is a label.',
      'Check each label at narrow widths and with a second palette.',
    ],
    [
      inputs,
      'input',
      6,
      'Text input',
      'field nickname name',
      'Collect a short free-form response. For a list of known options, choose Select.',
      'Keep a visible label above the field even when a hint is present.',
      'Type a nickname. Check that the persistent label still identifies the field.',
    ],
    [
      pages,
      'panel',
      7,
      'Toolbox panel',
      'group tools',
      'Group controls and a short summary on an inset surface.',
      'Let the row wrap when the summary needs its own line.',
      'Shrink the screen and verify both the title and count remain readable.',
    ],
    [
      pages,
      'card',
      8,
      'Card and heading',
      'pr-heading pr-label article',
      'Give a short, independent piece of content its own boundary.',
      'Use a real heading and pick its level to fit the page.',
      'Read the label, title and description in order without relying on styling.',
    ],
    [
      pages,
      'banner',
      9,
      'Banner and title',
      'pr-display masthead',
      'Introduce a section or page with a prominent title.',
      'Keep the display title short and move longer details into body text.',
      'Compare palettes at small widths. No letter should be cut off.',
    ],
  ])
    add(group, id, title, terms, use, check, { tip, render: () => basics[position][1] })

  // Static recipes and small native interactions use the same export path as the sampler.
  function sample(group, module, id, title, use, tip, check, markup, more = {}) {
    add(group, id, title, more.aliases || '', use, check, {
      module,
      tip,
      render: typeof markup === 'function' ? markup : () => markup,
      ...more,
    })
  }
  const shelf = (...args) => sample(collections, 'collection', ...args)
  const control = (...args) => sample(tools, 'stage', ...args)
  const art = (...args) => sample(worlds, 'direction', ...args)
  const game = (...args) => sample(tools, 'activities', ...args)
  const layout = (...args) => sample(layouts, 'core', ...args)
  const toggle = function toggleChoice() {
    for (const b of document.querySelectorAll('button[aria-pressed]'))
      b.onclick = () =>
        b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'))
  }
  const pic =
    '<svg role="img" aria-label="Sunny hills" viewBox="0 0 300 132" width="300" height="132" style="width:100%;height:auto"><rect width="300" height="132" fill="#8adcfa"/><circle cx="200" cy="42" r="27" fill="#ffe271"/><path d="M0 124V62 Q75 35 161 84T300 73V132H0Z" fill="#329a81"/><path d="M0 122Q182 45 300 94V132H0Z" fill="#c3df75"/></svg>'
  const next = function changePage() {
    const count = document.getElementById('pageNumber')
    const buttons = document.querySelectorAll('.pr-pager button')
    let page = 1
    function update() {
      buttons[0].disabled = page === 1
      buttons[1].disabled = page === 3
      count.textContent = page + ' of 3'
    }
    buttons[0].onclick = () => {
      page--
      update()
    }
    buttons[1].onclick = () => {
      page++
      update()
    }
    update()
  }
  shelf(
    'filter-bar',
    'Filter bar',
    'Narrow a set of results while keeping the search term visible.',
    'Use the stacked version when a filter label needs more space. See Catalog for live filtering.',
    'Enter a word, then reset. The original values should return.',
    (v) =>
      `<form class="pr-filter-bar" data-layout="${v}"><label>Find a rock<input type="search" class="pr-input"></label><label>Color<select class="pr-input"><option>Any</option><option>Blue</option></select></label><button type="reset" class="pr-button">Reset</button></form>`,
    { variants: ['row', 'stack'] }
  )
  shelf(
    'slot',
    'Collection slot',
    'Reserve a spot for a missing object in a binder.',
    'State what is missing in text. Replace the slot with a Collectible once earned.',
    'Compare the slot and the earned item. The empty space has a name.',
    '<div class="pr-cluster"><span class="pr-slot">Find the key</span><span class="pr-collectible" data-state="owned">Shell ✓</span></div>'
  )
  shelf(
    'stat',
    'Stat',
    'Pair a label with a numeric total.',
    'Group related values in a description list.',
    'Compare the right edges of short and long totals.',
    '<dl class="pr-stack pr-card"><div class="pr-stat"><dt>Shells</dt><dd>12</dd></div><div class="pr-stat"><dt>Points</dt><dd>1,240</dd></div></dl>'
  )
  shelf(
    'badge',
    'Badge',
    'Mark a rank next to its written description.',
    'Set the rarity and keep the number short.',
    'Compare the medals without relying on color.',
    (v) =>
      `<div class="pr-cluster"><span class="pr-badge" data-rarity="${v}">${
        ['gold', 'silver', 'bronze'].indexOf(v) + 1
      }</span> ${v} medal</div>`,
    { variants: ['gold', 'silver', 'bronze'] }
  )
  shelf(
    'ribbon',
    'Ribbon',
    'Highlight a short award or milestone.',
    'Keep the text clear of the cut ends.',
    'Change the palette and read the award on the new background.',
    '<span class="pr-ribbon">First expedition</span>'
  )
  shelf(
    'favorite',
    'Favorite',
    'Mark an item to revisit.',
    'This toggle is local to the example. Use Playroom.collection for saved items.',
    'Press Space twice. The star should switch on and off.',
    '<button class="pr-favorite" aria-pressed="false" aria-label="Save this story">★</button>',
    { bind: toggle }
  )
  sample(
    feedback,
    'scene',
    'counter',
    'Counter',
    'Display a running total beside the action that changes it.',
    'Use output for the new total.',
    'Activate Collect twice and check for two shells.',
    '<div class="pr-cluster"><button class="pr-button">Collect</button><output class="pr-counter">0 shells</output></div>',
    {
      bind: function countShells() {
        let n = 0
        document.querySelector('button').onclick = () => {
          document.querySelector('output').textContent = ++n + (n === 1 ? ' shell' : ' shells')
        }
      },
    }
  )
  sample(
    scenes,
    'scene',
    'speech',
    'Speech bubble',
    'Place a hint beside a character or speaker.',
    'Keep the speaker in reading order before the message.',
    'Try the thought variant. The hint should still make sense without the bubble.',
    (v) =>
      `<div class="pr-character"><span>Sunny</span><p class="pr-speech" data-kind="${v}">Look near the lighthouse.</p></div>`,
    { variants: ['speech', 'thought'] }
  )
  control(
    'controls',
    'Control row',
    'Keep the actions for a single task together.',
    'Use a labelled group. Each tool here is a separate toggle.',
    'Try enabling both settings by keyboard.',
    '<div class="pr-controls" role="group" aria-label="Map settings"><button class="pr-tool-button" aria-pressed="true">Roads</button><button class="pr-tool-button" aria-pressed="false">Trails</button></div>',
    { bind: toggle }
  )
  control(
    'tool-button',
    'Tool button',
    'Toggle a tool that stays active between clicks.',
    'Use a stable label and update aria-pressed on activation.',
    'Press Space and check that the raised surface changes.',
    '<button class="pr-tool-button" aria-pressed="false">Compass</button>',
    { bind: toggle }
  )
  control(
    'readout',
    'Readout',
    'Show a short current setting on a console.',
    'Pair the light with text. Use an output element for computed values.',
    'Switch channels and confirm each has its own written label.',
    (v) => `<output class="pr-readout pr-led">Channel ${v}</output>`,
    { variants: ['01', '02', '03'], aliases: 'pr-led display' }
  )
  control(
    'caption',
    'Caption',
    'Keep a caption next to the picture it explains.',
    'Describe the detail that matters in the current scene.',
    'Read the figure and caption in sequence.',
    `<figure class="pr-stack">${pic}<figcaption class="pr-caption">Sunrise over Cedar Ridge</figcaption></figure>`
  )
  control(
    'pager',
    'Pager',
    'Move through a short, ordered series.',
    'Disable unavailable actions and keep a visible position.',
    'Reach the last page and go back. Both ends have a disabled button.',
    '<nav class="pr-pager" aria-label="Pages"><button class="pr-button">Back</button><output id="pageNumber">1 of 3</output><button class="pr-button">Next</button></nav>',
    { bind: next }
  )
  control(
    'result',
    'Result',
    'Finish a round with a result and a suggested next step.',
    'Use Start and results to connect this screen to a running activity.',
    'Read the result aloud. Make sure it explains what happened.',
    '<section class="pr-result pr-card"><h2 class="pr-heading">All aboard!</h2><p>You found all four tickets.</p></section>'
  )
  control(
    'scoreboard',
    'Scoreboard',
    'Keep several live totals together above the game.',
    'Give every number a label. Limit announcements to meaningful changes.',
    'Check the order on a small screen.',
    '<div class="pr-scoreboard"><span class="pr-readout">Round 2</span><span class="pr-readout">Stars 12</span></div>'
  )
  control(
    'feedback',
    'Feedback',
    'Explain an answer at the point where a choice was made.',
    'Set data-feedback and give the reader a clue for the next move.',
    'Change the state. Check that words communicate the difference.',
    (v) =>
      `<p role="status" class="pr-feedback" data-feedback="${v}">${
        {
          correct: 'Yes! A robin is a bird.',
          incorrect: 'Try again. Look for feathers.',
          hint: 'Which animal has a beak?',
        }[v]
      }</p>`,
    { variants: ['correct', 'incorrect', 'hint'] }
  )
  control(
    'callout',
    'Callout',
    'Draw attention to a useful fact inside an activity.',
    'Keep a single fact close to the relevant task.',
    'Check the line breaks on a phone.',
    '<aside class="pr-callout">A compass needle points toward magnetic north.</aside>'
  )
  art(
    'marquee',
    'Marquee',
    'Give an illustrated destination a bold, readable title.',
    'Use a short headline and a small secondary line.',
    'Change the palette and check the outline against the background.',
    '<div class="pr-card" style="background:var(--pr-sky)"><h2 class="pr-marquee">Sunny Bay<small>Field trips</small></h2></div>'
  )
  art(
    'drawer',
    'Drawer',
    'Open a short detail panel above a scene.',
    'Use showModal and an explicit close action.',
    'Open the notes and press Escape. Focus should return to the trigger.',
    '<button class="pr-button" id="openNotes">Field notes</button><dialog class="pr-drawer pr-panel" aria-labelledby="notes"><h2 class="pr-heading" id="notes">Cloud shapes</h2><form method="dialog"><button class="pr-button">Close</button></form></dialog>',
    {
      bind: function notes() {
        document.getElementById('openNotes').onclick = () =>
          document.querySelector('dialog').showModal()
      },
    }
  )
  art(
    'frame',
    'Frame',
    'Give artwork a strong edge and clip it to rounded corners.',
    'Keep focusable controls outside clipped corners.',
    'Look at all four corners after resizing.',
    `<figure class="pr-frame">${pic}</figure>`
  )
  art(
    'illustration',
    'Illustration',
    'Keep artwork and its annotations in one coordinate system.',
    'Put each label inside the illustration wrapper.',
    'Resize the picture and watch the caption follow it.',
    `<figure class="pr-illustration">${pic}<figcaption class="pr-chip pr-overlay" style="--pr-y:72%">Cedar Ridge</figcaption></figure>`
  )
  art(
    'overlay',
    'Overlay',
    'Position a label relative to the artwork beneath it.',
    'Set percentage coordinates on a child of a positioned parent.',
    'Compare the two positions and check that the label stays inside the picture.',
    (v) =>
      `<div class="pr-illustration">${pic}<span class="pr-chip pr-overlay" style="--pr-x:${
        v === 'east' ? 68 : 32
      }%">${v}</span></div>`,
    { variants: ['east', 'west'] }
  )
  art(
    'sign',
    'Sign',
    'Make one destination feel like a hand-painted sign.',
    'Set a small tilt while keeping a normal link.',
    'Move focus onto the sign and check the outline.',
    (v) =>
      `<a class="pr-button pr-sign" style="--pr-tilt:${
        v === 'left' ? -4 : 4
      }deg" href="#layouts">Camp sites</a>`,
    { variants: ['left', 'right'] }
  )
  art(
    'print-sheet',
    'Print sheet',
    'Prepare a standalone activity for printing.',
    'Keep the sheet directly inside main. Print rules hide its buttons.',
    'Open the full page, choose Print and inspect the page before printing.',
    '<article class="pr-print-sheet pr-card pr-stack"><h2 class="pr-heading">Today’s field trip</h2><p>Draw one leaf you found.</p><button class="pr-button">Print</button></article>',
    {
      bind: function printPage() {
        document.querySelector('button').onclick = () => window.print()
      },
    }
  )
  art(
    'reserve',
    'Content reservation',
    'Keep the next action in place while a message changes length.',
    'Set --pr-reserve to the tallest expected message.',
    'Change the text length and compare the position of the divider.',
    (v) =>
      `<div><p class="pr-reserve" style="--pr-reserve:4lh">${
        v === 'short'
          ? 'Ready.'
          : 'Look for the spotted shell at the edge of the rock pool. Watch out for the little crabs!'
      }</p><hr>Field journal</div>`,
    { variants: ['short', 'long'] }
  )
  game(
    'light-pad',
    'Light pad',
    'Use a large illuminated target for an on or off action.',
    'Combine the light with a character or number for identification.',
    'Toggle each light and inspect the pressed state.',
    '<div class="pr-toolbox"><button class="pr-button pr-light-pad" aria-pressed="false" style="--light:var(--pr-mint)">A</button><button class="pr-button pr-light-pad" aria-pressed="false" style="--light:var(--pr-rose)">B</button></div>',
    { bind: toggle }
  )
  game(
    'dial',
    'Dial',
    'Frame a numeric readout in a round instrument.',
    'Keep the number visible while changing channels.',
    'Choose a channel and verify the display.',
    (v) => `<output class="pr-dial" style="color:white" aria-label="Channel">${v}</output>`,
    { variants: ['01', '02', '03'] }
  )
  game(
    'stamp',
    'Stamp',
    'Stamp a completed stop with a short label.',
    'Use a real button when a visitor applies the stamp.',
    'Activate the stamp twice to apply and remove it.',
    '<button class="pr-button pr-stamp" aria-pressed="false">Visited</button>',
    { bind: toggle }
  )
  game(
    'ticket',
    'Ticket',
    'Mark admission to an event with a torn-edge label.',
    'Keep the event name and date together.',
    'Read the complete ticket at phone width.',
    '<span class="pr-ticket">Night hike · Friday</span>'
  )
  game(
    'toolbox',
    'Toolbox',
    'Gather the tools used alongside a picture.',
    'Wrap the tools in a named group. Let them flow onto another line when needed.',
    'Turn each map layer on or off.',
    '<div class="pr-toolbox" role="group" aria-label="Map layers"><button class="pr-button" aria-pressed="true">Mountains</button><button class="pr-button" aria-pressed="false">Rivers</button></div>',
    { bind: toggle }
  )
  game(
    'message-strip',
    'Message strip',
    'Reserve a centered area for changing instructions.',
    'Choose the height with --pr-lines and use a status region for polite updates.',
    'Compare a short message with a longer hint.',
    (v) =>
      `<p class="pr-message-strip pr-panel" role="status">${
        v === 'hint' ? 'Turn left at the big oak and follow the trail.' : 'You made it!'
      }</p>`,
    { variants: ['hint', 'finish'] }
  )
  game(
    'marquee-light',
    'Marquee lights',
    'Outline a title with a row of bulbs.',
    'Use a contrasting label inside the dark panel.',
    'Try the Arcade palette and check readability.',
    '<h2 class="pr-marquee-light pr-heading" style="color:var(--pr-paper);text-align:center">Opening night</h2>'
  )
  game(
    'adaptive',
    'Adaptive layout',
    'Rearrange an activity on short landscape screens.',
    'Pair pr-adaptive with the adaptive fit mode. Place the play area before the side controls.',
    'Open the full page and try 844 × 390. The stage and instructions should sit side by side.',
    `<div data-fit-mode="adaptive"><section class="pr-adaptive"><div class="pr-composition">${pic}</div><h2 class="pr-heading">Ready to hike?</h2><p>Follow the trail.</p></section></div>`
  )
  game(
    'picture-card',
    'Picture card',
    'Present one illustration with a handwritten caption.',
    'Use a figure for a caption that belongs to the picture.',
    'Verify the caption stays below the image as the viewport narrows.',
    `<figure class="pr-picture-card">${pic}<figcaption>First light at camp</figcaption></figure>`
  )
  game(
    'card-fan',
    'Card fan',
    'Spread a handful of small cards on the table.',
    'Keep focus order the same as the order of the cards.',
    'Tab across the three cards. Each should lift into view.',
    '<div class="pr-card-fan">' +
      ['A', 'B', 'C']
        .map(
          (n, i) =>
            '<button class="pr-button" style="--pr-tilt:' +
            (i - 1) * 9 +
            'deg" aria-pressed="false">' +
            n +
            '</button>'
        )
        .join('') +
      '</div>',
    { bind: toggle }
  )
  for (const [id, title, use, tip, first, second] of [
    [
      'container',
      'Container',
      'Limit the width of the reading area.',
      'Change --pr-container-width to set the limit.',
      'Field guide',
      'Notes from the trail',
    ],
    [
      'stack',
      'Stack',
      'Arrange related items in a vertical sequence.',
      'Set --pr-gap once on the parent.',
      'Read the map',
      'Find the bridge',
    ],
    [
      'cluster',
      'Cluster',
      'Keep related items together in a wrapping row.',
      'Allow the line to break before items get squeezed.',
      'Lake',
      'Forest',
    ],
    [
      'collection',
      'Collection grid',
      'Present equal items in as many columns as fit.',
      'Control the minimum column width with --pr-item-min.',
      'Field notes',
      'Photos',
    ],
    [
      'sidebar',
      'Sidebar',
      'Give primary content the first position in reading order.',
      'The sidebar follows the main content at narrow widths.',
      'Journal',
      'Index',
    ],
    [
      'workspace',
      'Workspace',
      'Keep tools first and give the remaining width to the canvas.',
      'Set --pr-tool-width and --pr-content-min to control when tools stack.',
      'Tools',
      'Drawing',
    ],
  ])
    layout(
      id,
      title,
      use,
      tip,
      'Resize the page. Both items should remain readable and in source order.',
      (v) =>
        `<section class="pr-${id}" style="--pr-container-width:24rem;--pr-content-min:14rem;--pr-tool-width:9rem;--pr-item-min:10rem;--pr-gap:${
          v === 'compact' ? '.5' : '1.5'
        }rem;--pr-cluster-gap:var(--pr-gap)"><div class="pr-card">${first}</div><div class="pr-card">${second}</div></section>`,
      { variants: ['compact', 'spacious'] }
    )

  art(
    'adventure',
    'Adventure page',
    'Give an illustrated activity a centered page with a masthead and a way back.',
    'Set the page class on the body for a full-screen site. This embedded example limits the minimum height.',
    'Compare the heading at wide and narrow sizes. Keep a text destination below the art.',
    `<section class="pr-adventure" style="min-height:auto"><h2>Camp lookout</h2>${pic}<footer><a href="#layouts">More adventures</a></footer></section>`,
    { aliases: 'fit screen' }
  )
  game(
    'decal',
    'Decal',
    'Put a small seal on a picture without changing its dimensions.',
    'Keep the sticker decorative. Write any important information in the caption.',
    'Narrow the page and check that the seal stays inside the image.',
    `<figure style="position:relative">${pic}<span class="pr-decal" aria-hidden="true" style="right:5%;top:8%;display:grid;place-items:center;background:var(--pr-gold)">★</span><figcaption>My favorite campsite</figcaption></figure>`
  )
  const image =
    'data:image/svg+xml,' +
    encodeURIComponent(pic.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))
  art(
    'preview-card',
    'Preview card',
    'Pair an illustrated cover with a clear destination.',
    'Keep a useful text link beneath the picture. The gallery adds a favorite button and a live preview.',
    'Tab to the title and open the destination.',
    `<article class="pr-preview-card pr-card"><div data-cover><img alt="" src="${image}"></div><h3 class="pr-heading"><a href="#layouts">Trail maps</a></h3><p>Plan your next trip.</p></article>`
  )
  art(
    'viewer',
    'Preview viewer',
    'Show a trusted page at different widths without losing its state.',
    'The viewer helper controls a native dialog and an iframe. Replace the two data pages with trusted local URLs.',
    'Open a preview. Type into the field and switch device widths. Your text stays in place. Next opens another page.',
    `<button id="launchPreview" class="pr-button">Preview pages</button>
<dialog class="pr-dialog pr-viewer pr-stack" aria-label="Preview">
  <h2 data-view="title"></h2><span data-view="hint"></span>
  <div class="pr-cluster"><button class="pr-button" data-width="320">Phone</button><button class="pr-button" data-width="768">Tablet</button></div>
  <div class="pr-screen"><iframe title="Example"></iframe></div>
  <div class="pr-pager"><button data-view="prev" class="pr-button">Back</button><span data-view="position"></span><button class="pr-button" data-view="next">Next</button></div>
  <a data-view="launch" hidden></a><button class="pr-button" data-view="close">Close</button>
</dialog>`,
    {
      files: ['stage.css', 'viewer.js'],
      aliases: 'viewport iframe responsive',
      bind: function view() {
        const pages = [{ name: 'Morning' }, { name: 'Evening' }]
        const reel = Playroom.viewer(document.querySelector('dialog'), {
          items: () => pages,
          url: (item) =>
            'data:text/html,' +
            encodeURIComponent(
              '<body style="background:#ffefbe"><h1>' +
                item.name +
                '</h1><label>Notes <input></label></body>'
            ),
        })
        document.getElementById('launchPreview').onclick = () => reel.select(0)
      },
    }
  )
  sample(
    scenes,
    'scene',
    'atlas',
    'Image map',
    'Mark places as visited on an image. For a single destination, use Art button.',
    'Give each hotspot percentage coordinates with data-at. Keep a text alternative for the map.',
    'Visit Sun and Hill. Each gains a check mark. On smaller screens, find the choices below the picture.',
    `<div class="pr-scene" id="places"><img alt="The sun shines over the hills" src="${image}"><button class="pr-button pr-hotspot" data-at="64,30">Sun</button><button class="pr-button pr-hotspot" data-at="26,62">Hill</button></div>`,
    {
      files: ['atlas.js'],
      aliases: 'hotspot pr-hotspot',
      bind: function visitMap() {
        const visited = new Set()
        const map = Playroom.atlas(document.getElementById('places'), 'stop', (i) => {
          visited.add(i)
          map.mark([...visited], { suffix: ' ✓' })
        })
      },
    }
  )
  sample(
    tools,
    'core',
    'question',
    'Question',
    'Give a learner feedback and another try before moving on.',
    'Pass a prompt, possible answers, the zero-based correct index, a hint and an explanation.',
    'Choose Four and then Three. Read the hint and the explanation. Close the dialog with the keyboard.',
    `<button id="ask" class="pr-button">Take a quiz</button>
<dialog class="pr-dialog pr-stack" aria-labelledby="questionTitle"><h2 class="pr-heading" id="questionTitle"></h2><div data-body></div><p role="status"></p><form method="dialog"><button class="pr-button" data-dismiss="Close">Close</button></form></dialog>`,
    {
      files: ['question.js'],
      aliases: 'quiz retry',
      bind: function ask() {
        document.getElementById('ask').onclick = () =>
          Playroom.question(document.querySelector('dialog'), {
            title: 'Shape detective',
            lesson: [
              'How many sides does a triangle have?',
              ['Three', 'Four'],
              0,
              'A square has four sides. Try again.',
              'A triangle has three sides.',
            ],
          })
      },
    }
  )

  return all
})()
if (typeof module === 'object') module.exports = library
