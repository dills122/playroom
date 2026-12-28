// Pure browser factory. Exercise every catalog entry with a little, explicit light DOM.
// A tag being registered says nothing about whether binding or teardown works.
export function createFixtures({ elements, preset, kind }) {
  const button = '<button type="button">One</button><button type="button">Two</button>'
  const art =
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="24"><circle cx="12" cy="12" r="10" fill="purple"/></svg>'
    )
  const img = '<img src="' + art + '" width="32" height="24" alt="Moon">'
  const anchors =
    '<button class="pr-anchor" data-key="a">A</button><button class="pr-anchor" data-key="b">B</button>'
  const scene = img + '<button class="pr-hotspot" data-key="0">A</button>'
  const html = {
    actions: '<button data-key="save">Save</button>',
    activity: button,
    arch: 'The Moon',
    atlas: scene,
    scene,
    composition: anchors,
    connect: anchors,
    direction: anchors,
    'fit-screen': '<main>Map</main>',
    movable: button,
    data: '<table><thead><tr><th data-sort>Bird</th></tr></thead><tbody><tr><td>Robin</td></tr><tr><td>Crane</td></tr></tbody></table>',
    catalog: '',
    command:
      '<dialog><input type="search" aria-label="Find"><button data-command="go">Go</button><span role="status"></span></dialog>',
    drawer: '<dialog><h2></h2><div data-body></div><button>Done</button></dialog>',
    dialog: '<dialog><button>Close</button></dialog>',
    question:
      '<dialog><h2></h2><div data-body></div><p role="status"></p><button data-dismiss>OK</button></dialog>',
    grid: button,
    guide: '<output></output>',
    inspector: button,
    match: '<button data-pair="a">One</button><button data-pair="a">Twin</button>',
    pages: '<div data-page>One</div><div data-page>Two</div><button data-next>Next</button>',
    path: button,
    pattern: button,
    picker: button,
    picture: img,
    route: anchors,
    storyboard: anchors,
    routes: '<div data-page="home" id="home">Home</div>',
    'scene-dial': '<button data-station>One</button><button data-station>Two</button>',
    split: '<div>Left</div><div role="separator" tabindex="0"></div><div>Right</div>',
    tabs: '<div role="tablist"><button role="tab" aria-controls="first">One</button><button role="tab" aria-controls="second">Two</button></div>',
    thread: anchors,
    toast: '',
    viewport: '<iframe title="Preview"></iframe>',
    viewer:
      '<dialog><div><iframe title="Viewer"></iframe></div><h2 data-view="title"></h2><p data-view="hint"></p><a data-view="launch">Show</a><button data-view="close">Close</button></dialog>',
    select: '<select aria-label="Choose"><option>A</option></select>',
    input: '<input aria-label="Name">',
    tile: '<a href="#first">First</a>',
    nav: '<nav><a href="#first">First</a></nav>',
    radio: '<label><input type="radio">A</label>',
    choice: '<label><input type="checkbox">A</label>',
    field: '<label>Text<input></label>',
    range: '<input aria-label="Slide" type="range">',
    label: '<label>Name<input></label>',
    'filter-bar': '<form><input aria-label="Search"></form>',
  }
  document.body.dataset.playroom = preset
  document.body.innerHTML =
    '<div id="first" role="tabpanel">First</div><div id="second" role="tabpanel">Second</div><main></main><aside></aside>'
  const add = (name = 'button') => document.createElement(name)
  const options = (id, host) => {
    switch (id) {
      case 'actions':
        return { commands: { save: { action: 'toggle' } } }
      case 'catalog':
        return {
          items: [{ id: 'a', name: 'One' }],
          render: (item) => Object.assign(add('span'), { textContent: item.name }),
        }
      case 'sequence':
        return { items: ['First', 'Second'] }
      case 'question':
        return { title: 'Quiz', lesson: ['Odd?', ['1', '2'], 0, 'Choose one', 'Correct'] }
      case 'viewer':
        return { items: [{ name: 'Home' }], url: () => 'about:blank' }
      case 'directory': {
        const board = add('div')
        board.innerHTML = anchors
        return { board, toggle: add() }
      }
      case 'direction':
        return {
          wide: { kind: 'free', ratio: 150, links: { a: { x: 20, y: 20 }, b: { x: 80, y: 80 } } },
        }
      case 'connected':
        return {
          project: {
            title: 'Map',
            format: 'playroom-connected',
            version: 1,
            parameter: 'Time',
            value: 0,
            wide: {
              width: 800,
              height: 500,
              layers: [
                {
                  type: 'control',
                  key: 'star',
                  label: 'Star',
                  x: 40,
                  y: 40,
                  width: 72,
                  height: 54,
                },
              ],
            },
          },
        }
      case 'pattern':
        return {
          start: add(),
          screen: add('output'),
          message: add('p'),
          items: host.querySelectorAll('button'),
        }
      case 'place':
        return { items: [Object.assign(add(), { innerHTML: img + 'Star' })] }
      case 'storyboard':
        return {
          image: add('img'),
          caption: add('p'),
          frames: [[art, 'Moon', 'Night']],
          play: add(),
          reset: add(),
          strip: add('div'),
          message: add('p'),
        }
      default:
        return {}
    }
  }
  return Object.entries(elements).map(([tag, spec]) => {
    const host = add(tag),
      id = tag.slice(3)
    const child = spec.native.split(',')[0]
    const fallback = child ? '<' + child + '>Text</' + child + '>' : 'Text'
    host.innerHTML =
      kind === 'empty'
        ? ''
        : kind === 'text'
          ? 'Text'
          : kind === 'wrong'
            ? '<span>Text</span>'
            : (html[id] ?? fallback)
    if (kind === 'valid') {
      if (id === 'viewport') host.style.height = '220px'
      const control = spec.native ? host.querySelector(spec.native) : host
      if (!control) throw new Error('Invalid fixture for ' + tag)
      if (spec.class) control.classList.add(spec.class)
      if (['orb', 'stamp', 'light-pad'].includes(id)) control.classList.add('pr-button')
      if (spec.binding) host.options = options(id, host)
    }
    document.querySelector('main').append(host)
    return host
  })
}
