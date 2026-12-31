function astroSceneSource(mode) {
  return `import { defineConnected } from 'playroom-theme/elements'
import { bindScene } from 'playroom-theme/scene-links'
import { worlds } from 'playroom-theme/worlds'
import project from '../project.json'

const site = document.querySelector('main')
const drawing = document.getElementById('drawing')
const notice = document.getElementById('destination')
const stops = project.destinations ?? []

function show(message) {
  notice.textContent = message
  notice.hidden = false
}

const activities = Object.fromEntries(stops
  .filter(stop => stop.kind === 'activity')
  .map(stop => [stop.id, () => show(stop.title + ' · ' + stop.text)]))

site.addEventListener('pr:room', () => { notice.hidden = true })
const tour = worlds(site, {
  history: false,
  destinations: stops,
  activities,
  returnTarget: () => drawing.querySelector('button[aria-pressed="true"]')
})

drawing.addEventListener('pr-activate', event => {
  notice.hidden = true
  const {label, destination} = event.detail.layer
  if (!stops.length && destination) show(label + ' → ' + destination)
})
bindScene(drawing, {
  project: { ...project, destinations: stops },
  root: site,
  world: stops.length ? tour : undefined,
  breakpoint: 550,
  mode: '${mode === 'presentation' ? 'presentation' : 'interactive'}',
  onDiscover(_, state) {
    const progress = site.querySelector('[data-pr-progress]')
    if (progress) progress.dataset.prFound = state.keys.slice().sort().join(' ')
  },
  onSelect: sign => show(sign.label + ' selected'),
  onError: show
})
defineConnected()
`
}

// Keep user-authored text, artwork and addresses entirely in data. No project
// value is interpolated into JS, CSS, markup, filenames or install commands.
async function astroFiles(project, mode, bundle = true) {
  const encode = s => new TextEncoder().encode(s)
  const files = {}
  const archive = 'playroom-theme.tgz'
  if (bundle && location.protocol !== 'file:') {
    try {
      const response = await fetch('../../../starters/' + archive)
      if (response.ok) {
        const data = new Uint8Array(await response.arrayBuffer())
        if (data[0] === 31 && data[1] === 139) files[archive] = data
      }
    } catch {
      // A registry install is still available when the packaged copy is offline.
    }
  }
  const embedded = !!files[archive]
  const manifest = {
    name: 'my-playroom-site',
    private: true,
    type: 'module',
    scripts: { dev:'astro dev', build:'astro build', preview:'astro preview' },
    dependencies: { astro:'7.5.3', 'playroom-theme': embedded ? 'file:' + archive : '0.25.0' },
  }
  files['package.json'] = encode(JSON.stringify(manifest, null, 2) + '\n')
  files['project.json'] = encode(JSON.stringify(project, null, 2) + '\n')
  files['README.md'] = encode(`# Your illustrated site

Start with Node.js 24 and npm. Run these commands from the unzipped folder.

    npm install
    npm run dev

Open the local URL Astro prints. Run npm run build to make the static site in dist/.
Run npm run preview to check it. Use a web server to serve dist/.

${embedded ? 'The included Playroom 0.25.0 archive installs alongside Astro. Keep it next to package.json.' : 'This download needs playroom-theme@0.25.0 from npm. Download again from the hosted editor for the bundled package.'}

## Make it yours

- Open project.json in Layout Lab. Edit your drawing or its links, then export Project JSON and replace project.json here.
- The page in src/pages/index.astro supplies the controls and the reading fallback.
- src/scene.js connects the drawing to Playroom Worlds. Notice panels use an activity with a local handler.
- src/site.css sets the colors and layout. The geometry and illustrations live in project.json.
- New web links open in this page. Add any local pages you linked to before publishing.
- The discovery count tracks the drawing’s interactive stops. Keep discovery keys unique in each frame.

Playroom is MIT licensed. Check permission to publish any illustrations or other assets separately.
`)
  files['src/pages/index.astro'] = encode(`---
import 'playroom-theme/playroom.css'
import 'playroom-theme/elements.css'
import 'playroom-theme/connected.css'
import '../site.css'
import project from '../../project.json'

const stops = project.destinations ?? []
---
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>{project.title}</title>
  </head>
  <body data-playroom="shelf">
    <main>
      <section id="home" data-pr-room aria-label="Main drawing">
        <h1 class="pr-banner pr-display">{project.title}</h1>
        <pr-connected id="drawing" role="group" aria-label={project.title}></pr-connected>
        <div class="pr-cluster controls">
          <label>
            {project.parameter}
            <input type="range" class="pr-range" min="0" max="100" value={project.value} data-pr-parameter="drawing" />
          </label>
          {stops.length > 0 && <output data-pr-progress="drawing" data-pr-unit="found"></output>}
        </div>
      </section>
      <p id="destination" class="pr-card" role="status" hidden></p>
      {stops.length > 0 && <nav class="pr-cluster" data-pr-directory aria-label="Site directory"></nav>}
      <noscript>
        {stops.map(stop => (
          <details class="pr-card">
            <summary>{stop.title}</summary>
            {stop.kind === 'link' ? <a href={stop.href}>{stop.href}</a> : <p>{stop.text}</p>}
          </details>
        ))}
      </noscript>
    </main>
    <script src="../scene.js"></script>
  </body>
</html>
`)
  files['src/scene.js'] = encode(astroSceneSource(mode))
  files['src/site.css'] = encode(`body { background: var(--pr-sky); min-height: 100svh; padding: .75rem; }
main { max-width: 62rem; margin: auto; }
h1 { text-align: center; padding: .6rem; font-size: clamp(1.7rem, 5vw, 3rem); }
#drawing { margin: auto; border-radius: 1rem; background: white; }
#drawing:empty + .controls { display: none; }
.controls, nav { justify-content: center; margin-block: .8rem; }
.controls label { display: flex; align-items: center; gap: .8rem; }
.controls input { width: min(15rem, 48vw); }
[data-pr-generated], #destination {
  max-width: min(90vw, 34rem);
  background: var(--pr-paper);
  color: var(--pr-navy);
  margin: auto; padding: 1.2rem;
  border: 3px solid; border-radius: 1rem;
  overflow-wrap: anywhere;
}
[data-pr-generated] h2 { font: 700 1.7rem var(--pr-display); }
[data-pr-generated] p { white-space: pre-wrap; margin-block: 1rem; }
dialog::backdrop { background: #092351a6; }
:is(nav, [data-pr-generated]) :is(a, button) {
  cursor: pointer; display: inline-block; color: var(--pr-navy);
  background: var(--pr-gold); padding: .65rem .95rem;
  border: 2px solid; border-radius: .8rem;
  font: 700 1rem var(--pr-display); text-decoration: none;
}
nav [aria-current] { color: white; background: var(--pr-navy); }
nav [data-pr-visited]:not([aria-current])::before { content: '★ '; }
`)
  return files
}

async function exportAstro(project, key, mode) {
  const files = await astroFiles(project, mode)
  downloadZip(files, key + '-astro.zip')
  return !!files['playroom-theme.tgz']
}
