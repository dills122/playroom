// Shared by the copy panel, the element index and the browser tests.
// Each exercise has markup plus optional setup for an app-owned data source or action.
const elementExamples = (() => {
  const pair = '<button>North</button> <button>South</button>'
  const pins =
    '<button class="pr-anchor" data-key="a">Gate</button>\n  <button class="pr-anchor" data-key="b">Pond</button>'
  const moon =
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="midnightblue"/><circle cx="80" cy="45" r="25" fill="gold"/></svg>'
    )
  const image = '<img width="160" height="90" src="' + moon + '" alt="Golden moon">'
  const scene =
    image + '<button class="pr-hotspot" data-key="0" style="left:50%;top:50%">Moon</button>'
  const open = '<button id="launch">Open</button>\n'
  const examples = {
    actions: [
      '<button data-key="light">Light</button>',
      "{ commands: { light: { action: 'toggle' } } }",
    ],
    activity: [
      '<button>Start</button><output>Ready</output>',
      "{ start: part.querySelector('button'), change: state => part.querySelector('output').textContent = state }",
    ],
    arch: ['Moon Post'],
    atlas: [
      scene,
      '',
      "part.addEventListener('pr-change', event => {\n    document.querySelector('output').textContent = 'Found object ' + (event.detail.value + 1)\n  })",
      '',
      '<output>Find the moon</output>',
    ],
    catalog: [
      '<ul><li>Night birds</li></ul>',
      `{
    items: [{ name: 'Owl' }, { name: 'Nightjar' }],
    render: item => Object.assign(document.createElement('li'), { textContent: item.name })
  }`,
    ],
    command: [
      '<dialog aria-label="Commands"><input type="search" aria-label="Find"><button data-command="save">Save</button><span role="status"></span></dialog>',
      "{ run: name => document.querySelector('output').textContent = name }",
      'open()',
      open,
      '<output></output>',
    ],
    composition: [pins],
    connect: [pins, '', '', '', '', ' class="pr-composition" data-arranged'],
    connected: [
      '',
      `{
    project: {
      format: 'playroom-connected', version: 1, title: 'Sky', parameter: 'Time', value: 0,
      wide: { width: 800, height: 500, layers: [
        { type: 'control', key: 'star', label: 'Star', x: 40, y: 40, width: 72, height: 54 }
      ] }
    }
  }`,
    ],
    data: [
      '<table><caption>Birds</caption><thead><tr><th data-sort>Bird</th></tr></thead>\n  <tbody><tr><td>Robin</td></tr><tr><td>Crane</td></tr></tbody></table>',
    ],
    dialog: [
      '<dialog aria-label="Mail"><p>One letter arrived.</p><form method="dialog"><button>Close</button></form></dialog>',
      '',
      'open()',
      open,
    ],
    direction: [
      pins,
      `{
    wide: { kind: 'free', ratio: 150, links: { a: { x: 20, y: 20 }, b: { x: 80, y: 80 } } }
  }`,
      '',
      '',
      '',
      ' class="pr-composition"',
    ],
    directory: [
      '',
      "{ board: document.querySelector('#map'), toggle: document.querySelector('#list') }",
      '',
      '<div id="map">' + pins + '</div>\n<button id="list">List stops</button>\n',
    ],
    drawer: [
      '<dialog aria-label="Mail"><h2></h2><div data-body></div><form method="dialog"><button>Done</button></form></dialog>',
      '',
      "show('Mail', 'One letter arrived.')",
      open,
    ],
    favorite: ['<button>Favorite</button>'],
    'fit-screen': ['<main class="pr-card">A room that fits</main>'],
    grid: [pair, '', '', '', '', ' columns="2"'],
    guide: ['<output>Follow the light.</output>', '', "say('You found the moon!')", open],
    inspector: [pair],
    match: ['<button data-pair="moon">Moon</button> <button data-pair="moon">Luna</button>'],
    movable: ['<button>Move me</button>', '', '', '', '', ' style="position:absolute"'],
    pages: ['<div data-page>One</div><div data-page>Two</div><button data-next>Next</button>'],
    path: [pair],
    pattern: [
      '<button>Blue</button><button>Gold</button>',
      `{
    items: part.querySelectorAll('button'), start: document.querySelector('#start'),
    screen: document.querySelector('output'), message: document.querySelector('#hint')
  }`,
      '',
      '<button id="start">Start</button><output></output><p id="hint"></p>\n',
    ],
    picker: [pair],
    picture: [image],
    place: [
      '',
      "{ items: [document.querySelector('#stamp')] }",
      '',
      '<button id="stamp">' + image + 'Stamp</button>\n',
      '',
      ' style="position:relative;height:12rem"',
    ],
    question: [
      '<dialog aria-label="Quiz"><h2></h2><div data-body></div><p role="status"></p><button data-dismiss>Done</button></dialog>',
      "{ title: 'Quiz', lesson: ['Which is odd?', ['1','2'], 0, 'Try again', 'Correct'] }",
      'open()',
      open,
    ],
    route: [pins],
    routes: [
      '<a href="#home">Home</a> <a href="#moon">Moon</a>\n  <div data-page="home" id="home">Home base</div><div data-page="moon" id="moon">Moon base</div>',
    ],
    scene: [scene],
    'scene-dial': ['<button data-station>Day</button><button data-station>Night</button>'],
    sequence: [
      '<button>Next</button><output></output>',
      "{ items: ['Gate', 'Pond'], end: 'wrap', next: part.querySelector('button'), caption: part.querySelector('output') }",
    ],
    split: [
      '<div>Map</div><div role="separator" tabindex="0" aria-label="Resize"></div><div>Notes</div>',
    ],
    storyboard: [
      '<button>Add moon</button>',
      `{
    image: document.querySelector('img'), caption: document.querySelector('figcaption'),
    frames: [[document.querySelector('img').src, 'Moon', 'Night']],
    play: document.querySelector('#play'), reset: document.querySelector('#reset'),
    strip: document.querySelector('#strip'), message: document.querySelector('output')
  }`,
      '',
      '<figure>' + image + '<figcaption>Sky</figcaption></figure>\n',
      '<div id="strip"></div><button id="play">Play</button><button id="reset">Clear</button><output></output>',
    ],
    tabs: [
      '<div class="pr-tabs" role="tablist" aria-label="Sky">\n    <button role="tab" id="dayTab" aria-controls="day" aria-selected="true">Day</button>\n    <button role="tab" id="nightTab" aria-controls="night" aria-selected="false">Night</button>\n  </div>',
      '',
      '',
      '',
      '<section id="day" role="tabpanel" aria-labelledby="dayTab">Sun</section>\n<section id="night" role="tabpanel" aria-labelledby="nightTab" hidden>Moon</section>',
    ],
    thread: [
      '<div data-pr-root data-arranged style="position:relative;display:flex;justify-content:space-between">' +
        pins +
        '</div>',
    ],
    toast: ['', '', "push('Letter saved')", open],
    viewer: [
      '<dialog aria-label="Preview"><h2 data-view="title"></h2><p data-view="hint"></p><div><iframe title="Preview"></iframe></div><a data-view="launch">Visit</a><button data-view="close">Close</button></dialog>',
      "{ items: [{ name: 'Example' }], url: () => 'about:blank' }",
      'select(0)',
      open,
    ],
    viewport: ['<iframe title="Map" srcdoc="<h1>Moon map</h1>"></iframe>'],
  }
  function render(tag, palette, base) {
    const id = tag.slice(3)
    const spec = kit.catalog.elements[tag]
    if (!spec || !examples[id]) return ''
    const [body, options, action, before = '', after = '', attrs = ''] = examples[id]
    const sheets = new Set([
      'playroom.css',
      'elements.css',
      ...kit.catalog.guides[spec.guide].css,
      spec.style,
    ])
    if (['direction', 'connect'].includes(id)) sheets.add('composition.css')
    const classes =
      !spec.native && spec.class && id !== 'thread' ? ' class="' + spec.class + '"' : ''
    const inner =
      spec.native && spec.class && id !== 'tabs'
        ? body.replace(/^<(\w+)/, '<$1 class="' + spec.class + '"')
        : body
    const js = []
    if (options) js.push('part.options = ' + options)
    if (action)
      js.push(
        before === open
          ? "document.querySelector('#launch').onclick = () => part.controller." + action
          : action
      )
    return (
      [...sheets].map((file) => '<link rel="stylesheet" href="' + base + file + '">').join('\n') +
      '\n<script defer src="' +
      base +
      'elements.js"></script>\n' +
      '<section data-playroom="' +
      palette +
      '">\n' +
      before +
      '<' +
      tag +
      classes +
      attrs +
      '>' +
      inner +
      '</' +
      tag +
      '>\n' +
      after +
      '\n</section>' +
      (js.length
        ? "\n<script>\n  const part = document.querySelector('" +
          tag +
          "')\n  " +
          js.join('\n  ') +
          '\n</script>'
        : '')
    )
  }
  return { examples, render }
})()
