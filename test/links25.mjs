// Reproduce consumer failures at the point an effect would run, including
// separate bundles and a child that changes while the parent is rendering.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium, firefox, webkit } from 'playwright'

const consumer = process.env.PLAYROOM_CONSUMER
const pkg = consumer ? resolve(consumer, 'node_modules/playroom-theme') : process.cwd()
const script = name => ({ path: resolve(pkg, 'dist', name + '.js') })
const menus = '<select data-pr-link="episode"><option>a</option><option>b</option></select>' +
  '<select data-pr-link="episode"><option>b</option><option>a</option></select>' +
  '<output data-pr-output="episode"></output>'
const abc = '<pr-picker data-pr-link="n"><button data-key="a">A</button><button data-key="b">B</button>' +
  '<button data-key="c">C</button></pr-picker>'
const abcMenu = '<select data-pr-link="n"><option>a</option><option>b</option><option>c</option></select>'

const requested = process.argv.slice(2)
for (const engine of requested.length ? requested : ['chromium', 'firefox', 'webkit']) {
  const browser = await { chromium, firefox, webkit }[engine].launch()
  try {
    for (const run of [startup, updateChild, panels, duplicate, rotate, explicitMap, fallbackOrder, movedInput, lateForm,
      codeSelect, codeSelectByHand, partnerHeard]) {
      const p = await browser.newPage({ viewport: { width: 840, height: 480 } })
      const errors = []
      p.on('pageerror', e => errors.push(e.message))
      p.setDefaultTimeout(4500)
      await run(p)
      assert.deepEqual(errors, [], run.name)
      await p.close()
    }
    console.log(engine, 'links 25 · readiness, cascading choices, scope boundaries, one owner and frame changes')
  } finally { await browser.close() }
}

// A keyed framework update can retain one option and reinsert others around it.
// The browser's transient field value must not become a cross-engine preference.
async function fallbackOrder(p) {
  await setup(p, '<pr-picker data-pr-link="flavor"><button data-key="plum">Plum</button>' +
    '<button data-key="mint">Mint</button></pr-picker>' +
    '<select data-pr-link="flavor"><option>mint</option><option selected>plum</option></select>' +
    '<output data-pr-output="flavor"></output>')
  await p.addScriptTag(script('elements'))
  const result = await p.evaluate(async () => {
    const links = Playroom.autoLinks(root, { onChange: e => events.push(e.value) })
    const picker = $('pr-picker'), menu = $('select')
    await new Promise(resolve => links.whenReady('flavor', resolve))
    const before = $('output').value
    picker.firstChild.remove()
    picker.insertAdjacentHTML('afterbegin', '<button data-key="berry">Berry</button>')
    menu.lastChild.remove()
    menu.add(new Option('berry', 'berry'))
    menu.value = 'mint'
    const changed = links.refresh('flavor')
    await new Promise(requestAnimationFrame)
    return [before, changed.value, menu.value, $('output').value, picker.controller.index, events]
  })
  assert.deepEqual(result, ['plum', 'berry', 'berry', 'berry', 0, []])
}

async function movedInput(p) {
  for (const move of [true, false]) {
    await setup(p, '<section id="left" data-pr-scope>' + menus +
      '</section><section id="right" data-pr-scope><output data-pr-output="episode"></output></section>')
    const result = await p.evaluate(async move => {
      const controls = Playroom.autoLinks(root, { onChange: d => events.push(d.scope.id) })
      const [menu, partner] = root.querySelectorAll('select')
      if (move) $('#right').append(menu)
      else menu.remove()
      menu.value = 'b'
      menu.dispatchEvent(new Event('change', { bubbles: true }))
      const immediate = partner.value
      await new Promise(requestAnimationFrame)
      const after = partner.value
      if (move) {
        menu.value = 'a'
        menu.dispatchEvent(new Event('change', { bubbles: true }))
      }
      controls.destroy()
      return [immediate, after, events]
    }, move)
    assert.deepEqual(result, ['a','a',move ? ['right'] : []])
  }
}

async function lateForm(p) {
  await setup(p, '<select form="board" data-pr-link="radio"><option>a</option><option>b</option></select>' +
    '<pr-picker data-pr-link="radio"><button data-key="a">A</button><button data-key="b">B</button></pr-picker>' +
    '<output data-pr-output="radio"></output>')
  await p.addScriptTag(script('elements'))
  await p.evaluate(() => {
    window.links = Playroom.autoLinks(root, { onChange: e => events.push(e.value) })
    document.body.insertAdjacentHTML('beforeend', '<form id="board"><button type="reset">Clear</button></form>')
  })
  for (const replace of [false, true]) {
    if (replace) await p.evaluate(() => {
      $('form').id = 'gone'
      document.body.insertAdjacentHTML('beforeend', '<form id="other"><button type="reset">Clear</button></form>')
      $('#other').id = 'board'
    })
    await p.locator('[data-key=b]').press('Enter')
    await p.locator('#board button').press('Enter')
    await p.waitForFunction(() => $('output').textContent === 'a')
    assert.deepEqual(await p.evaluate(() => [
      $('select').value, $('[aria-pressed=true]').dataset.key, links.groups[0].value, events.splice(0)
    ]), ['a','a','a',['b','a']])
  }
}

// A call from the page moves its group. It is not a choice, so nothing reports one.
async function codeSelect(p) {
  await setup(p, abc + abcMenu + '<output data-pr-output="n"></output>')
  await p.addScriptTag(script('elements'))
  const result = await p.evaluate(async () => {
    const tick = () => new Promise(done => setTimeout(done, 40))
    const picker = $('pr-picker'), menu = $('select'), sources = []
    let redirect
    Playroom.autoLinks(root, {
      render: ({ source }) => sources.push(source?.localName ?? null),
      onChange: ({ value }) => {
        events.push(value)
        // The group is still painting here.
        if (value === redirect) picker.controller.select(2)
      },
    })
    await tick()
    root.addEventListener('pr-link-change', e => events.push('event ' + e.detail.value))
    picker.addEventListener('pr-change', () => events.push('pr-change'))
    const out = []
    const step = async (name, run) => {
      events.length = sources.length = 0
      run()
      await tick()
      out.push([name, menu.value, $('output').value, picker.controller.index, [...events], [...sources]])
    }
    await step('select', () => picker.controller.select(1))
    await step('selectKey', () => picker.controller.selectKey('c'))
    await step('missing key', () => picker.controller.selectKey('missing'))
    await step('cleared', () => picker.controller.select(-1))
    await step('press', () => $('[data-key=a]').click())
    redirect = 'b'
    await step('inside onChange', () => {
      menu.value = 'b'
      menu.dispatchEvent(new Event('change', { bubbles: true }))
    })
    return out
  })
  assert.deepEqual(result, [
    ['select', 'b', 'b', 1, [], [null]],
    ['selectKey', 'c', 'c', 2, [], [null]],
    ['missing key', 'c', 'c', 2, [], []],
    // A cleared picker has nothing to hand on.
    ['cleared', 'c', 'c', -1, [], []],
    ['press', 'a', 'a', 0, ['event a', 'a', 'pr-change'], ['pr-picker']],
    ['inside onChange', 'c', 'c', 2, ['event b', 'b'], ['select', null]],
  ])
}

// The same for a link made by hand, where the address belongs to the visitor.
async function codeSelectByHand(p) {
  await setup(p, '<pr-connected style="display:block;width:480px"></pr-connected>' + abc + abcMenu)
  await p.addStyleTag({ path: resolve(pkg, 'dist/connected.css') })
  await p.addScriptTag(script('elements'))
  await p.addScriptTag(script('links'))
  const result = await p.evaluate(async () => {
    const tick = () => new Promise(done => setTimeout(done, 40))
    const map = $('pr-connected'), picker = $('pr-picker'), menu = $('select')
    map.options = { project: { format: 'playroom-connected', version: 1, title: 'Bay', parameter: 'Day', value: 0,
      wide: { width: 480, height: 180, layers: ['a', 'b', 'c'].map((key, i) => ({
        type: 'control', key, label: key, x: 80 + i * 160, y: 90, width: 90, height: 70,
      })) } } }
    await tick()
    const link = Playroom.linkControls({ n: [map, picker, menu] }, {
      hash: 'trail', onChange: value => events.push(value.n),
    })
    await tick()
    const out = []
    const step = async (name, run) => {
      events.length = 0
      run()
      await tick()
      out.push([name, link.value.n, map.controller.report.selected, picker.controller.index,
        menu.value, location.hash, [...events]])
    }
    await step('map select', () => map.controller.select('c'))
    await step('picker select', () => picker.controller.select(1))
    // The last call wins.
    await step('two calls', () => { map.controller.select('c'); picker.controller.select(1) })
    await step('map cleared', () => map.controller.select(''))
    await step('map press', () => map.querySelector('[data-key=a]').click())
    // A hand-made link refuses a choice that is off, from code too.
    picker.control.querySelector('[data-key=b]').disabled = true
    await step('disabled', () => picker.controller.select(1))
    link.destroy()
    return out
  })
  assert.deepEqual(result, [
    ['map select', 'c', 'c', 2, 'c', '', []],
    ['picker select', 'b', 'b', 1, 'b', '', []],
    ['two calls', 'b', 'b', 1, 'b', '', []],
    ['map cleared', 'b', undefined, 1, 'b', '', []],
    ['map press', 'a', 'a', 0, 'a', '#trail/a', ['a']],
    ['disabled', 'a', 'a', 0, 'a', '#trail/a', []],
  ])
}

async function partnerHeard(p) {
  await setup(p, abc + abcMenu)
  await p.addScriptTag(script('elements'))
  const result = await p.evaluate(async () => {
    const tick = () => new Promise(done => setTimeout(done, 40))
    const picker = $('pr-picker'), menu = $('select')
    Playroom.autoLinks(root, { onChange: d => events.push('onChange ' + d.value) })
    await tick()
    const heard = from => d => events.push(from + ' ' + d.value + ' from ' + d.source.localName)
    const life = new AbortController()
    const stop = Playroom.onHost(picker, 'pr-link-change', heard('picker'))
    Playroom.onHost(menu, 'pr-link-change', heard('menu'), { signal: life.signal })
    for (const node of [root, document])
      node.addEventListener('pr-link-change', e => events.push(node.localName || 'document'), node === document)
    const out = []
    const step = async (run) => {
      events.length = 0
      run()
      await tick()
      out.push([...events])
    }
    const choose = value => () => {
      menu.value = value
      menu.dispatchEvent(new Event('change', { bubbles: true }))
    }
    await step(choose('b'))
    await step(() => $('[data-key=c]').click())
    stop()
    await step(choose('a'))
    life.abort()
    await step(choose('b'))
    return out
  })
  // A capture listener on the document hears it once, as a parent does.
  assert.deepEqual(result, [
    ['document', 'menu b from select', 'main', 'picker b from select', 'onChange b'],
    ['document', 'picker c from pr-picker', 'main', 'menu c from pr-picker', 'onChange c'],
    ['document', 'menu a from select', 'main', 'onChange a'],
    ['document', 'main', 'onChange b'],
  ])
}

async function setup(p, html) {
  await p.setContent('<main id="root">' + html + '</main>')
  await p.addScriptTag(script('auto-links'))
  await p.evaluate(() => {
    window.$ = s => document.querySelector(s)
    window.root = $('main')
    window.events = []
  })
}

async function startup(p) {
  await setup(p, '<pr-picker data-pr-link="part"><button data-key="a">A</button>' +
    '<button data-key="b">B</button></pr-picker><output data-pr-output="part"></output>')
  await p.evaluate(() => {
    window.links = Playroom.autoLinks(root, { onChange() { events.push('effect') } })
    links.whenReady('part', () => events.push('canceled'))()
    links.whenReady('part', group => {
      events.push([group.status, group.value, links.restore('part', 'b')])
    })
  })
  assert.equal(await p.evaluate(() => links.refresh('part').status), 'waiting')
  await p.addScriptTag(script('elements'))
  await p.waitForFunction(() => $('output').textContent === 'b')
  assert.deepEqual(await p.evaluate(() => {
    links.whenReady('part', group => events.push(group.value))
    $('pr-picker').refresh()
    links.refresh()
    links.whenReady('later', () => events.push('dangling'))
    links.destroy()
    root.append($('pr-picker').cloneNode(true))
    return [events, links.refresh('part').message]
  }), [[['ready', 'a', true], 'b'], 'This link owner was destroyed.'])
}

async function updateChild(p) {
  await setup(p, '<select id="channel" data-pr-link="channel"><option>red</option><option>blue</option></select>' +
    '<output data-pr-output="channel"></output><section id="strip" data-pr-scope>' + menus +
    '</section><section id="other" data-pr-scope>' + menus + '</section>')
  await p.evaluate(() => {
    const strip = $('#strip')
    const [first, second] = strip.querySelectorAll('select')
    window.links = Playroom.autoLinks(root, {
      render({ name, source, value }) {
        if (name !== 'channel' || !source) return
        const options = value === 'blue' ? ['c','d'] : ['a','b']
        first.replaceChildren(...options.map(x => new Option(x,x)))
        second.replaceChildren(...options.reverse().map(x => new Option(x,x)))
      },
      onChange({ name, value, scope, signal }) {
        if (scope.id === 'other') window.otherWork = signal
        if (name !== 'channel') return
        const child = links.refresh('episode', strip)
        events.push([value, child.status, child.value, first.value, second.value, $('section output').value])
      },
    })
  })
  await p.selectOption('#other select:first-child', 'b')
  await p.selectOption('#strip select:first-child', 'b')
  await p.selectOption('#channel', 'blue')
  await p.selectOption('#channel', 'red')
  assert.deepEqual(await p.evaluate(() => [events, otherWork.aborted, $('#other output').value]), [[
    ['blue','ready','c','c','c','c'],
    ['red','ready','a','a','a','a'],
  ], false, 'b'])
  const report = await p.evaluate(() => {
    $('#strip option').value = 'bad'
    const child = links.refresh('episode', $('#strip'))
    const wrong = links.refresh('episode')
    $('#strip option').value = 'a'
    return [child.status, child.value, child.message, wrong.status, wrong.message,
      links.refresh('episode', $('#strip')).value, otherWork.aborted]
  })
  assert.equal(report[0], 'error')
  assert.equal(report[1], undefined)
  assert.match(report[2], /missing key "bad"/)
  assert.equal(report[3], 'waiting')
  assert.match(report[4], /scope/)
  assert.deepEqual(report.slice(5), ['a', false])
}

async function panels(p) {
  await setup(p, '<select data-pr-link="room"><option>a</option><option>b</option></select>' +
    '<output data-pr-output="room"></output><section data-pr-scope data-pr-panel="room" data-key="b" hidden>' +
    '<div>' + menus + '</div></section>')
  const result = await p.evaluate(() => {
    const links = Playroom.autoLinks(root)
    const panel = $('section')
    const wrong = links.refresh('room', panel)
    panel.removeAttribute('data-pr-scope')
    $('section div').setAttribute('data-pr-scope', '')
    links.refresh()
    const ok = links.restore('room', 'b')
    return [wrong.status, wrong.message, ok, panel.hidden]
  })
  assert.equal(result[0], 'waiting')
  assert.match(result[1], /Move data-pr-scope inside/)
  assert.deepEqual(result.slice(2), [true, false])
}

async function duplicate(p) {
  await setup(p, '<section data-pr-scope><pr-select data-pr-link="radio">' +
    '<select><option>a</option><option>b</option></select></pr-select>' +
    '<output data-pr-output="radio"></output></section>')
  // links.js and auto-links.js each bundle their own copy of linkControls.
  await p.addScriptTag(script('links'))
  await p.addScriptTag(script('worlds'))
  await p.evaluate(() => {
    window.life = new AbortController()
    window.first = Playroom.autoLinks(root, { signal: life.signal, onChange() { events.push('first') } })
    // The same root twice is a real duplicate. A nested root would own its own controls.
    window.second = Playroom.autoLinks(root, { onChange() { events.push('second') } })
  })
  assert.match(await p.evaluate(() => second.groups[0].message), /already linked/)
  const message = await p.evaluate(() => {
    const menu = $('select')
    const spare = menu.cloneNode(true)
    try { Playroom.linkControls({ station: [spare, menu] }) }
    catch (error) {
      // No leaked ownership from the first member of a rejected group.
      Playroom.linkControls({ independent: spare }).destroy()
      return error.message
    }
  })
  assert.match(message, /station.*already linked by "radio"/)
  await p.selectOption('select', 'b')
  assert.deepEqual(await p.evaluate(() => {
    life.abort()
    return [events, second.refresh('radio', $('section')).status]
  }), [['first'], 'ready'])
  await p.selectOption('select', 'a')
  assert.deepEqual(await p.evaluate(() => events), ['first','second'])
  assert.match(await p.evaluate(() => {
    second.destroy()
    const field = $('select')
    const clone = field.cloneNode(true)
    const a = Playroom.linkControls({ station: field }, { hash: 'radio' })
    try { Playroom.linkControls({ other: clone }, { hash: 'guide' }) }
    catch (error) {
      a.destroy()
      Playroom.linkControls({ other: clone }, { hash: 'guide' }).destroy()
      return error.message
    }
  }), /hash/)
}

async function mapPage(p, auto) {
  await setup(p, '<pr-connected style="display:block;width:480px" data-pr-link="station"></pr-connected>' +
    '<select data-pr-link="station"><option>a</option><option>b</option></select>')
  await p.addStyleTag({ path: resolve(pkg, 'dist/connected.css') })
  await p.addScriptTag(script('elements'))
  await p.addScriptTag(script('links'))
  await p.evaluate(() => {
    window.map = $('pr-connected')
    window.setKeys = keys => {
      const frame = ks => ({ width: 480, height: 180, layers: ks.map((key, i) => ({
        type: 'control', key, label: key, x: 120 + i*240, y: 90, width: 90, height: 70,
      })) })
      map.options = { tallWhen: '(orientation: portrait)', project: {
        format:'playroom-connected', version:1, title:'Bay', parameter:'Day', value:0,
        wide: frame(['a','b']), tall: frame(keys),
      }}
    }
    setKeys(['a','c'])
  })
  await p.waitForFunction(() => map.controller)
  await p.evaluate(auto => {
    root.addEventListener('pr-error', e => events.push(e.detail.error.message))
    window.links = auto
      ? Playroom.autoLinks(root, { onChange(d) { events.push(d.value); window.work = d.signal } })
      : Playroom.linkControls({ station: [map, $('select')] })
  }, auto)
  await p.selectOption('select', 'b')
}

async function rotate(p) {
  await mapPage(p, true)
  await p.setViewportSize({ width: 480, height: 840 })
  await p.waitForFunction(() => links.groups[0].status === 'error')
  assert.match(await p.evaluate(() => links.groups[0].message), /missing key "c"/)
  assert.deepEqual(await p.evaluate(() => [events, work.aborted]), [['b'], true])
  await p.setViewportSize({ width: 840, height: 480 })
  await p.waitForFunction(() => links.groups[0].status === 'ready')
  assert.deepEqual(await p.evaluate(() => [events, map.controller.report.selected, $('select').value]), [['b'], 'b','b'])
  await p.evaluate(() => setKeys(['b','a']))
  await p.waitForFunction(() => links.groups[0].status === 'ready')
  await p.selectOption('select', 'a')
  await p.setViewportSize({ width: 480, height: 840 })
  await p.waitForFunction(() => map.controller.report.variant === 'tall')
  assert.deepEqual(await p.evaluate(() => {
    links.refresh()
    return [events, work.aborted, links.groups[0].value, map.controller.report.selected]
  }), [['b','a'],false,'a','a'])
}

async function explicitMap(p) {
  await mapPage(p, false)
  await p.setViewportSize({ width: 480, height: 840 })
  await p.waitForFunction(() => events.length > 0)
  assert.match(await p.evaluate(() => events[0]), /changed keys/)
  assert.equal(await p.evaluate(() => links.restore({ station: 'a' })), false)
}
