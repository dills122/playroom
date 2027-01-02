// Trace the actual rehearsal. Never persist DOM snapshots or refire a command to inspect it.
function installConnectionTrace(dialog, send, editSign, checkView) {
  const pane = dialog.querySelector('#rehearsalTrace')
  pane.innerHTML = `
    <label>Follow
      <select id="traceSource" aria-label="Connection to inspect">
        <option value="live">Latest action</option>
        <optgroup label="This run" id="traceHistory"></optgroup>
        <optgroup label="Drawing" id="traceDrawing"></optgroup>
      </select>
    </label>
    <div id="tracePath" role="status"></div>
    <div class="row">
      <button id="traceBack">↑ Preview</button>
      <button id="traceEdit">Edit sign</button>
      <button id="traceExample" aria-haspopup="dialog">HTML &amp; Astro</button>
    </div>`
  const code = document.createElement('dialog')
  code.id = 'traceCode'
  code.setAttribute('aria-labelledby', 'traceHeading')
  code.innerHTML = `
    <div class="row"><h2 id="traceHeading">Try one connection</h2><button id="traceClose">Back to trace</button></div>
    <label>Example <select id="traceFormat"><option value="html">HTML</option><option value="astro">Astro</option></select></label>
    <p id="traceInstructions"></p>
    <pre id="traceSnippet" data-snippet="markup" aria-label="Working connection example"></pre>`
  document.body.append(code)
  const $ = id => document.getElementById('trace' + id)
  const source = $('Source'), path = $('Path')
  const jumpTo = node => {
    node.focus({preventScroll:true})
    node.scrollIntoView({block:'center'})
  }
  $('Jump').onclick = () => jumpTo(source)
  $('Back').onclick = () => jumpTo(dialog.querySelector('#rehearsalWide:enabled') || dialog.querySelector('#rehearsalClose'))
  const names = {sign:'Drawing', directory:'Directory', room:'Room', dial:'Slider', resize:'Viewport', escape:'Escape', close:'Close'}
  const kinds = {room:'Room', dialog:'Dialog', activity:'Notice', link:'Link preview'}
  let draft, actions, records, current, active, saved, selected, route, selectedVariant
  const view = Playroom.autoLinks(dialog, {
    render({value}) {
      active = value === 'connections'
      dialog.toggleAttribute('data-tracing', active)
      checkView(value === 'checks')
      dialog.querySelector('#rehearsalTitle').textContent = active ? 'Connections' :
        value === 'checks' ? 'Interaction checks' : 'Rehearsal'
      if (draft) render()
    }
  })
  function line(title, message, cls = '') {
    const node = document.createElement('div')
    const tag = document.createElement('strong')
    node.className = cls
    tag.textContent = title
    node.append(tag, document.createTextNode(message))
    path.append(node)
  }
  function reset(drawing, restoring, compare) {
    draft = drawing
    saved = restoring
    // Keep both passes of Check both layouts in the selector.
    if (!compare) {
      records = []
      $('History').replaceChildren()
    }
    current = null
    actions = Playroom.sceneActions({...draft.project, destinations:draft.project.destinations ?? []})
    $('Drawing').replaceChildren()
    const listed = new Set()
    for (const sign of [...actions.wide, ...actions.tall]) {
      if (listed.has(sign.key)) continue
      listed.add(sign.key)
      $('Drawing').append(new Option(sign.label + ' · ' + sign.key, 'sign-' + sign.key))
    }
    source.value = 'live'
    render()
  }
  function render() {
    if (!active || !draft) return send('trace')
    const manual = source.value.startsWith('sign-')
    const sample = manual ? null : source.value === 'live' ? current : records[Number(source.value)]
    const {step, trace, after, focus, problem} = sample || {}
    const variant = sample?.variant || current?.variant || draft.variant
    const other = variant === 'wide' ? 'tall' : 'wide'
    const key = manual ? source.value.slice(5) : step?.key
    const sign = key && actions[variant].find(item => item.key === key)
    const alternate = key && actions[other].find(item => item.key === key)
    selected = sign || alternate
    selectedVariant = sign ? variant : other
    const visit = trace?.visits.at(-1)
    const id = visit?.id || step?.id || selected?.destination || trace?.before.dialog
    route = draft.project.destinations?.find(d => d.id === id)
    const peers = actions[variant].filter(a => a.destination === id && a.key !== key)
    $('Edit').hidden = !selected
    $('Example').hidden = !route && (!selected || !!id)
    send('trace', {key, id})
    path.replaceChildren()
    if (!step && !selected) {
      line(saved ? 'Saved rehearsal' : 'Follow a click', saved
        ? 'Press Replay to trace the saved steps against this drawing.'
        : 'Try a sign or a directory item. Watch the route, discovery and keyboard focus change here.')
      if ($('Drawing').childElementCount) {
        line('Explore', 'Choose a sign above to highlight it in red and related controls in blue.')
      } else line('Check', 'This drawing has no visible signs. Add a control in the editor.', 'issue')
      return
    }
    const origin = manual ? 'Sign' : names[step.type]
    const input = step?.keypress || (step?.method === 'pointer' ? 'Pointer' : '')
    line([origin, input].filter(Boolean).join(' · '), step?.label || selected.label, 'source')
    if (selected) line('Owner', '#home → #drawing → ' + selected.key + ' · ' + variant)
    else if (step.type === 'dial' || step.type === 'resize') {
      line('Owner', '#drawing · ' + variant + (trace.selected ? ' · selected ' + trace.selected : ''))
    } else line('Owner', '<main> · ' + (step.type === 'directory' ? '#map' : '#' + (trace.before.dialog || trace.before.room)))
    if (route) line(kinds[route.kind], route.title + ' · #' + id)
    else if (selected && !id) line('Selection', 'No destination. This sign only selects.')
    if (sample) {
      const {before, visits} = trace
      const change = after.count - before.count
      const progress = change > 0 ? '+' + change + (change === 1 ? ' discovery' : ' discoveries')
        : visits.length ? 'no new discovery' : 'no visit'
      const state = after.dialog ? 'dialog #' + after.dialog : 'room #' + after.room
      line('Result', state + ' · ' + (visits.length ? visits.length + ' × pr:visit · ' : '') + progress)
      if (visit) line('Visit', (visit.first ? 'First visit' : 'Return visit') +
        (visit.discovery ? ' · key ' + visit.discovery : ''))
      line('Focus', (before.focus || 'None') + ' → ' + (focus || 'None'))
      if (step.type === 'resize') line('Layout', 'Redraw only. No command was requested.')
      if (problem) line('Check', problem, 'issue')
      if (visits.length > 1) line('Check', 'Several visits from one action. Check for duplicate listeners.', 'issue')
    }
    if (selected && draft.project.tall && (!sign || !alternate))
      line('Check', 'Missing in ' + (sign ? other : variant) + '. Check the sign key and visibility.', 'issue')
    if (sign && alternate && (sign.destination !== alternate.destination || sign.discovery !== alternate.discovery))
      line('Check', 'In ' + other + ' this sign uses ' + (alternate.destination || 'selection only') +
        ' with discovery ' + (alternate.discovery || 'off') + '.', 'issue')
    if (id && id !== 'home' && !route) line('Check', 'No destination named ' + id + '. Link this sign to a room.', 'issue')
    if (route) {
      const peerLabels = peers.map(a => a.label + ' sign')
      if (step?.type !== 'directory') peerLabels.push('Directory')
      if (peerLabels.length) line('Also opens it', peerLabels.join(' · '), 'peers')
    }
    if (manual && selected.discovery) line('Discovery', selected.discovery)
  }
  $('Edit').onclick = () => editSign(selectedVariant, selected.key)
  source.onchange = render
  let example
  function showCode() {
    const astro = $('Format').value === 'astro'
    $('Instructions').textContent = (astro
      ? 'Install playroom-theme in Astro. Save this page as src/pages/trace.astro and open /trace.'
      : 'Run npm install playroom-theme. Save as trace.html beside node_modules and open it in a browser.') +
      ' This isolates one sign and its destination. Export the project from the editor for the full drawing.'
    $('Snippet').dataset.snippetLabel = astro ? 'Astro' : 'HTML'
    $('Snippet').textContent = connectionExample(example.sign, example.route, astro)
    $('Snippet').scrollTop = 0
  }
  $('Format').onchange = showCode
  $('Example').onclick = () => {
    // An ongoing replay can advance while the visitor switches code formats.
    example = {sign:selected, route}
    showCode()
    $('Example').focus({preventScroll:true})
    code.showModal()
  }
  $('Close').onclick = () => code.close()
  return {
    reset,
    show(tab) {
      Playroom.whenReady([dialog.querySelector('pr-picker')], () => {
        view.refresh()
        view.restore('view', tab)
      })
    },
    record(data, index) {
      current = data
      const title = [index + 1, data.variant, data.step.label].join(' · ')
      $('History').append(new Option(title, String(records.length)))
      records.push(data)
      source.value = 'live'
      render()
    },
    ready(variant) {
      draft.variant = variant || draft.variant
      render()
    },
    close() {
      code.close()
      $('Snippet').textContent = ''
      draft = actions = records = current = selected = route = example = null
      path.replaceChildren()
      $('History').replaceChildren()
      $('Drawing').replaceChildren()
    }
  }
}

// A complete small page with the authored key, destination and discovery. Keep
// next-room links and artwork in the full export. Never interpolate user HTML.
function connectionExample(sign, route, astro) {
  const layer = {
    type:'control', key:sign?.key || route.id, label:sign?.label || route.title,
    x:160, y:80, width:240, height:64,
    destination:route?.id, discovery:sign?.discovery || undefined,
  }
  const project = {
    format:'playroom-connected', version:1, title:'Connection', parameter:'Position', value:0,
    wide:{width:320, height:160, layers:[layer]},
    destinations: route ? [route.kind === 'link'
      ? {id:route.id, title:route.title, kind:'link', href:route.href}
      : {id:route.id, title:route.title, kind:route.kind, text:route.text || ''}] : [],
  }
  const data = JSON.stringify(project, null, 2).replaceAll('<', '\\u003c')
  const dist = './node_modules/playroom-theme/dist/'
  const style = astro ? `---
import 'playroom-theme/native.css'
import 'playroom-theme/elements.css'
import 'playroom-theme/connected.css'
---` : `<!doctype html>`
  const imports = astro ? `import { defineConnected } from 'playroom-theme/elements'
import { worlds } from 'playroom-theme/worlds'
import { bindScene } from 'playroom-theme/scene-links'
import type { ConnectedProject } from 'playroom-theme/connected'` : `const { worlds, bindScene } = Playroom`
  return `${style}
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width" />
  <title>One connection</title>${astro ? '' : `
  <link rel="stylesheet" href="${dist}native.css" />
  <link rel="stylesheet" href="${dist}elements.css" />
  <link rel="stylesheet" href="${dist}connected.css" />`}
</head>
<body data-playroom="shelf">
  <main data-pr-scope class="pr-panel pr-stack" style="max-width:36rem;margin:2rem auto">
    <section id="home" data-pr-room aria-label="Drawing">
      <pr-connected id="drawing" style="display:block;max-width:320px"></pr-connected>
      <output data-pr-progress="drawing"></output>
    </section>
    <nav class="pr-cluster" data-pr-directory aria-label="Destinations"></nav>
    <p id="message" role="status"></p>
  </main>${astro ? '' : `
  <script src="${dist}elements.js"></script>
  <script src="${dist}worlds.js"></script>
  <script src="${dist}scene-links.js"></script>`}
  <script>
${imports}
const project = ${data}${astro ? ' satisfies ConnectedProject' : ''}
const site = document.querySelector('main')${astro ? '!' : ''}
const drawing = document.getElementById('drawing')${astro ? '!' : ''}
const show = (text${astro ? ': string' : ''}) => {
  document.getElementById('message')${astro ? '!' : ''}.textContent = text
}
const world = worlds(site, {
  history: false,
  destinations: project.destinations,${route?.kind === 'activity' ? `
  activities: {
    [project.destinations[0].id]: () => show(project.destinations[0].text || project.destinations[0].title)
  },` : ''}
})
bindScene(drawing, {
  root: site, project, world,
  onSelect: sign => show(sign.label + ' selected'),
  onError: show
})${astro ? '\ndefineConnected()' : ''}
  </script>
</body>
</html>`
}
