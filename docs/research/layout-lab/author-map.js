// The editor, standalone download and Astro page run the same map. Keep this
// function self-contained so exported files need only public Playroom helpers.
function mountPicture(root, data, { connected, safePlacement }, edit = {}) {
  const picture = root.querySelector('.picture')
  const cove = root.querySelector('.cove')
  const menu = root.querySelector('.menu')
  const pin = root.querySelector('.pin')
  const read = root.querySelector('.read')
  const targets = data.regions.filter(r => r.kind === 'target')
  const spots = data.regions.filter(r => r.kind === 'spot')
  const place = key => targets.find(r => r.id === key)
  let selected = place(edit.key) || targets[0]

  cove.style.aspectRatio = data.width + ' / ' + data.height
  const image = cove.querySelector('img')
  if (data.art && image.getAttribute('src') !== data.art) image.src = data.art
  menu.replaceChildren(...targets.map(({ id, label }, i) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'pr-button'
    button.dataset.tone = 'paper'
    button.dataset.key = id
    button.textContent = (i + 1) + '. ' + label
    return button
  }))
  const project = {
    format: 'playroom-connected', version: 1, title: data.title,
    selected: selected.id, value: 0, parameter: 'Visit',
    wide: {
      width: data.width, height: data.height,
      layers: data.regions.filter(r => r.kind !== 'spot').map(r => ({
        key: r.id, label: r.label, type: r.kind === 'target' ? 'control' : 'art',
        obstacle: r.kind === 'protect', shape: 'box', bare: true, caption: '',
        x: data.width * (r.x + r.w / 2) / 100, y: data.height * (r.y + r.h / 2) / 100,
        width: data.width * r.w / 100, height: data.height * r.h / 100,
      })),
    },
  }
  function choose(key) {
    selected = place(key)
    pin.textContent = read.textContent = 'Visit ' + selected.label
    edit.choose?.(key)
  }
  choose(selected.id)
  pin.hidden = false
  pin.onclick = read.onclick = event => {
    if (selected.to && edit.visit) {
      edit.visit(data, selected, event.currentTarget === read ? '.read' : '.pin')
      return
    }
    const dialog = document.createElement('dialog')
    dialog.className = 'pr-window cove-note'
    dialog.setAttribute('aria-label', selected.label)
    const title = document.createElement('h2')
    title.className = 'pr-window-title'
    title.textContent = selected.label
    const body = document.createElement('div')
    body.className = 'pr-stack pr-window-body'
    const note = document.createElement('p')
    note.textContent = selected.note
    const close = document.createElement('button')
    close.type = 'button'
    close.className = 'pr-button'
    close.textContent = 'Back to map'
    close.onclick = () => dialog.close()
    body.append(note)
    if (selected.link) {
      const link = document.createElement('a')
      link.href = selected.link
      link.textContent = 'Open page in a new tab ↗'
      link.className = 'pr-button'
      link.dataset.tone = 'blue'
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      body.append(link)
    }
    body.append(close)
    dialog.append(title, body)
    dialog.onclose = () => dialog.remove()
    document.body.append(dialog)
    dialog.showModal()
  }
  return connected(picture, project, {
    directory: { root: menu },
    activate: choose,
    change: edit.change,
    attachments: [{
      element: pin,
      offsetY: .42,
      placement: safePlacement({
        alternatives: spots.map(r => ({ name: r.id, x: r.x / 100, y: r.y / 100 })),
        fallback: read,
        onChange: edit.placement,
      }),
    }],
  })
}

// Both Try map and the exported page use this small visit trail. It handles
// only destinations inside this drawing, without changing browser history.
function pictureWalk(root, project, { coverEffect }, render) {
  const cover = root.querySelector('.scene-cover')
  const back = root.querySelector('.back')
  const trail = []
  let active
  function cancel() {
    active?.fx?.reset()
    active = undefined
    cover.hidden = true
  }
  async function swap(scene, change) {
    cancel()
    const visit = active = {}
    const { effect, duration } = project
    try {
      // Keep the current scene visible until the next drawing is decoded.
      if (scene) {
        const image = new Image()
        image.src = scene.art
        await image.decode().catch(() => {})
        if (active !== visit) return
      }
      if (coverEffect && effect !== 'none' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        cover.dataset.effect = effect
        visit.fx = coverEffect(cover, { effect, duration })
        cover.hidden = false
        await visit.fx.leave()
        if (active !== visit) return
      }
      change()
      if (visit.fx) {
        const img = root.querySelector('.cove img')
        if (scene) await img.decode().catch(() => {})
        if (active === visit) await visit.fx.arrive()
      }
    } finally {
      if (active === visit) cancel()
    }
  }
  function go(scene, target, focus) {
    const next = project.scenes.find(s => s.id === target.to)
    if (!next) return
    swap(next, () => {
      trail.push({ scene, key: target.id, focus })
      open(next)
    })
  }
  function open(scene, key, focus) {
    const previous = trail.at(-1)
    back.hidden = !previous
    back.textContent = previous ? '← Back to ' + previous.scene.title : ''
    render(scene, key)
    const button = focus && root.querySelector(focus)
    ;(button && !button.hidden ? button : root.querySelector('.scene-title')).focus()
  }
  back.onclick = () => {
    const previous = trail.at(-1)
    if (previous) swap(previous.scene, () => {
      trail.pop()
      open(previous.scene, previous.key, previous.focus)
    })
  }
  return {
    go,
    preview: () => swap(null, () => {}),
    reset() {
      cancel()
      trail.length = 0
      back.hidden = true
    },
  }
}

function mountJourney(root, project, helpers) {
  let controller
  for (const scene of project.scenes) scene.art = project.pictures[scene.picture]
  const walk = pictureWalk(root, project, helpers, show)
  function show(scene, key) {
    controller?.destroy()
    root.querySelector('.scene-title').textContent = scene.title
    controller = mountPicture(root, scene, helpers, { key, visit: walk.go })
  }
  show(project.scenes.find(s => s.id === project.start))
  root.querySelector('.read').hidden = false
}

const pictureStyles = `
.cove { position:relative; isolation:isolate; }
.cove img, .cove .picture { position:absolute; inset:0; width:100%; height:100%; }
.scene-cover {
  position:absolute; inset:0; z-index:10; overflow:clip; display:flex;
  pointer-events:none;
}
.scene-cover[hidden] { display:none; }
.scene-cover[data-effect=split] { flex-direction:column; }
.scene-cover i {
  flex:1; background:repeating-linear-gradient(75deg,#193d77,#245690 8%,#153464 16%);
  border:3px solid var(--pr-gold); box-shadow:inset 0 0 0 5px #182941;
}
.scene-cover:is([data-effect=fade],[data-effect=wipe]) i+i { display:none; }
.cove .pin {
  position:absolute; top:var(--pr-y); left:var(--pr-x); translate:-50% -50%;
  --pr-control-pad:.4em .55em; --pr-button-size:var(--reading, 1rem);
  min-height:44px; width:max-content; max-width:100%; overflow-wrap:anywhere;
}
.cove .pr-hit-ring {
  display:block; stroke:#fffbe1; stroke-width:2; stroke-dasharray:5 6;
  filter:drop-shadow(0 1px 2px #182941);
}
.cove :is([data-active],[data-partner],:hover) > svg .pr-hit-ring {
  stroke:#ffdf49; stroke-dasharray:none; stroke-width:4;
}
.cove .pr-drawing-layer:focus-within .pr-hit-ring {
  stroke:white; stroke-dasharray:none; stroke-width:5; filter:drop-shadow(0 0 2px #172f50);
}
/* The visible menu is also the fallback when the drawing gets crowded. */
.cove .picture[data-directory] .pr-drawing { display:none; }
.cove-note { margin:auto; width:min(92vw,26rem); max-height:90dvh; overflow-y:auto; }
.cove-note::backdrop { background:#10294eb0; }
.cove-note p { white-space:pre-wrap; }
.cove-note, .read, .menu .pr-button { overflow-wrap:anywhere; }
`

const pageStyles = pictureStyles + `
body { margin:0; padding:1rem; }
h1, h2, p { margin:0; }
main { --pr-container-width:58rem; }
.cove { border-radius:var(--pr-radius); overflow:clip; }
.menu { justify-content:center; }
.read, .back { align-self:center; }
.back, h1, noscript { overflow-wrap:anywhere; }
h1 { text-align:center; }
`

function picturePage(project, astro, assets = '') {
  // No user-supplied markup. Astro receives strings through expressions and
  // classic scripts receive JSON with HTML delimiters escaped.
  const data = project.scenes.find(s => s.id === project.start)
  const { title: name, width, height } = data
  const pictures = [...new Set(project.scenes.map(s => s.art))]
  const scenes = project.scenes.map(({ art, ...scene }) => ({ ...scene, picture: pictures.indexOf(art) }))
  const json = JSON.stringify({ ...project, scenes, pictures }, null, 2).replaceAll('<', '\\u003c')
  const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
  const title = astro ? '{data.title}' : escape(name)
  const markup = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title}</title>
  ${assets}
  <style${astro ? ' is:global' : ''}>${pageStyles}</style>
</head>
<body data-playroom="shelf">
  <main class="pr-container pr-stack">
    <h1 class="pr-heading scene-title" tabindex="-1">${title}</h1>
    <div class="cove" style="aspect-ratio: ${width} / ${height}">
      <img alt="" src=${astro ? '{project.pictures[data.picture]}' : '"' + data.art + '"'}>
      <div class="picture"></div>
      <div class="scene-cover" aria-hidden="true" hidden><i></i><i></i></div>
      <button type="button" class="pr-button pin" hidden></button>
    </div>
    <div class="menu pr-cluster" role="group" aria-label="Places"></div>
    <button type="button" class="pr-button read" hidden></button>
    <button type="button" class="pr-button back" data-tone="paper" hidden></button>
    <noscript>${astro ? '{project.scenes.map(s => <section><h2>{s.title}</h2>{s.regions.filter(r => r.kind === "target").map(r => <p><strong>{r.label}</strong> {r.to ? "→ " + project.scenes.find(d => d.id === r.to)?.title : r.note} {!r.to && r.link && <a href={r.link}>Open page</a>}</p>)}</section>)}' :
        project.scenes.map(s => '<section><h2>' + escape(s.title) + '</h2>' +
          s.regions.filter(r => r.kind === 'target').map(r =>
            '<p>' + escape(r.label + ' · ' + (r.to ? '→ ' + project.scenes.find(d => d.id === r.to)?.title : r.note)) +
            (!r.to && r.link ? ' <a href="' + escape(r.link) + '">Open page</a>' : '') + '</p>').join('') +
          '</section>').join('')}</noscript>
  </main>`
  if (astro) return `---
import 'playroom-theme/native.css'
import 'playroom-theme/connected.css'

const project = ${json}
const data = project.scenes.find(s => s.id === project.start)!
---
${markup}
  <script type="application/json" id="map-data" set:html={JSON.stringify(project).replaceAll('<', '\\\\u003c')}></script>
  <script>
    import { connected } from 'playroom-theme/connected'
    import { safePlacement } from 'playroom-theme/placement'
    import { coverEffect } from 'playroom-theme/effects'

    ${mountPicture}
    ${pictureWalk}
    ${mountJourney}

    const root = document.querySelector('main')
    const project = JSON.parse(document.querySelector('#map-data').textContent)
    mountJourney(root, project, { connected, safePlacement, coverEffect })
  </script>
</body>
</html>`
  return `${markup}
  <script>
    ${mountPicture}
    ${pictureWalk}
    ${mountJourney}

    const root = document.querySelector('main')
    const project = ${json}
    mountJourney(root, project, Playroom)
  </script>
</body>
</html>`
}

// Fetch the current site's installed assets only when exporting. The result
// works with no server, network, CDN, copied folder or build step.
async function standaloneAssets() {
  const read = async path => {
    const result = await fetch('../../../' + path)
    if (!result.ok) throw Error(path)
    return result
  }
  const text = async file => (await read(file)).text()
  const [css, layout, engine, placement, effects, ...licenses] = await Promise.all([
    'dist/native.css', 'dist/connected.css', 'dist/connected.js', 'dist/placement.js', 'dist/effects.js',
    'LICENSE', 'fonts/fredoka-OFL.txt', 'fonts/nunito-OFL.txt', 'fonts/pixelify-sans-OFL.txt'
  ].map(text))
  let sheet = css
  for (const [token, file] of css.matchAll(/url\(["']?\.\.\/(fonts\/[\w.-]+\.woff2)["']?\)/g)) {
    const font = new Uint8Array(await (await read(file)).arrayBuffer())
    let binary = ''
    for (const byte of font) binary += String.fromCharCode(byte)
    sheet = sheet.replaceAll(token, 'url(data:font/woff2;base64,' + btoa(binary) + ')')
  }
  return '<style>' + sheet + layout + '</style>' +
    [engine, placement, effects].map(code => '<script>' + code.replace(/<\/script/gi, '<\\/script') + '</script>').join('\n') +
    '<script type="text/plain" id="licenses">' + licenses.join('\n\n').replace(/<\/script/gi, '<\\/script') + '</script>'
}
