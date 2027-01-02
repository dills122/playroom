# Connected layouts

Start with [Bubble Bay](research/layout-lab/connected.html#bubble-bay) or [Cloud Nine](research/layout-lab/connected.html#cloud-nine). [Edit a sign and try the result](lab63.md), then [connect the scene to a slider and progress](scene-links.md) in your project.

[Open Layout Lab 6.7](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#tree) and select the first twig in Idea Tree. Drag its yellow tip to a different leaf. Move the leaf and try **Reach**. The line follows the button because it references the button’s key.

| Starter | Try this |
| --- | --- |
| [Planet Play](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#orbit) | Change the **system** pivot and sweep **Tilt**. The labels stay upright. |
| [Sky Lift](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#lift) | Select **cable**. Move its two middle points, then change the range of **Sag**. |
| [Clockwork](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#gears) | Change the angle endpoints on **wheel1** to reverse its direction. |
| [Bloom Box](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#garden) | Drag a flower. Its stem begins at a socket on the planter. |
| [Hive Mind](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#hive) | Turn on **Wireframe** to see the hexagonal targets. Select a cell to redirect the dotted line. |
| [Idea Tree](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#tree) | Switch a branch from a curve to an elbow and try the tall layout. |

## Follow a press

A control in a drawing and its directory button can open the same dialog. Keep the actual button so focus can go back to it. Here’s a project with a ticket sign and a native dialog that has its own close button.

```js
const info = document.querySelector('#ticket-info')
const board = Playroom.connected(document.querySelector('#drawing'), project, {
  directory: { root: document.querySelector('#list') },
  tallWhen: '(orientation: portrait)',
  activate(key, layer, { opener, source, method, variant }) {
    if (key !== 'ticket') return
    console.log(layer.label, source, method, variant)
    opener.focus({ preventScroll: true })
    info.showModal()
  },
})
```

Use the same options with `<pr-connected>`. Its `pr-activate` event exposes `detail.context` alongside `key` and `layer`. Source is `drawing` or `directory`. Method is a hint for keyboard, mouse, pen, touch or programmatic input. Some browsers report touch as mouse. Keep every action usable with every input.

The default breakpoint follows container width. Use `tallWhen` for a viewport media query, or force `variant` for an editor preview. An explicit variant takes precedence. Boards refresh automatically on viewport changes. Call `board.destroy()` on unmount.

For a development check, set `debug: true` or supply `debug(message, { code, keys, width, variant })`. A warning about an undersized control includes its rendered target size. Repeated refreshes stay quiet until the issue clears or you switch layouts. See [Direction diagnostics](direction-024.md) and [rehearsing a visit](lab65.md).

## Test an illustrated map

[Compare targets](research/layout-lab/targets.html) measures the controls of six running examples in paired frames. Choose Sector V and increase extra space to see the first pair that would overlap. Try the bedroom at 314 and 313 px to watch its picture turn into text links. The TV shows how its five buttons fit around a changing screen. These are CSS pixel measurements of the original frame. Rotated shapes can have overlapping bounding boxes even when the visible shapes are separate.

[Choose a map](choosing-a-map.md) follows one door across six ways to position a link. [Moonlight Post](../starters/doorway/index.html) shows what happens after the visitor opens it.

## Pair a picture with a menu

[Try a working map](https://dills122.github.io/playroom/docs/components/#connected) for a complete project with two buttons. [Build a trail guide](https://dills122.github.io/playroom/docs/components/#trail-guide) adds a picker, a sequence and browser history. To work offline, open `docs/components/index.html#trail-guide` from a checkout and choose **Download HTML ZIP**.

Keep the text route in the HTML. Give each item a unique `data-key` matching a control in the project. A picture and its directory can use different reading orders.

```html
<nav id="rooms" aria-label="Rooms">
  <button type="button" data-key="studio">Open the studio</button>
  <button type="button" data-key="loft">Open the loft</button>
</nav>
<div class="pr-composition" data-arranged>
  <pr-connected id="map"></pr-connected>
  <a id="enter" class="pr-anchor pr-button" hidden>Enter</a>
</div>
```

With the elements bundle, the base, Connected and composition stylesheets, and an existing project containing both controls, set the options before upgrade.

```js
const enter = document.querySelector('#enter')
const destinations = new Map([['studio', 'studio.html'], ['loft', 'loft.html']])
document.querySelector('#map').options = {
  project,
  directory: { root: document.querySelector('#rooms') },
  attachments: [{ element: enter, offsetY: 0.3 }],
  activate(key) {
    if (!destinations.has(key)) return
    enter.href = destinations.get(key)
    enter.hidden = false
  }
}
```

**Choosing a room.** The default directory mode mirrors `aria-pressed` on buttons. Both inputs call `activate` on each press. Use `controller.select('')` to clear without another activation. Hover and keyboard focus set `data-partner` on corresponding items. When the picture falls back, focus follows the key to the matching menu item. After changing the directory itself, call `controller.refresh()`.

**Following a link.** For a permanent directory of anchors and dialog buttons, use `directory: { root: nav, mode: 'commands' }`. Picture links mirror the authored anchors so visitors can open them in a new tab. Buttons forward activation to the matching command. The site owns its destinations. See [the bedroom](../after-school/barbie/room.js).

**Labels and attached controls.** Use `hints: overlay` to create decorative `span[data-spot]` labels inside a positioned, pointer-transparent overlay. An attachment writes `--pr-x` and `--pr-y` relative to the picture. Offsets are fractions of the target box from its center. Add `key` to follow a fixed target. Without a target or in fallback, `connected.css` hides the attachment via `data-pr-detached`. By default an attachment follows its target even when space is tight. The [treehouse](../after-school/sector-v/plans.js) opts into a measured fallback on the lawn. Inspect both placements in [Compare targets](research/layout-lab/targets.html).

When the map sits over a `pr-screen`, give the overlay `data-region="overlay" data-inset="screen"` and set `--pr-screen-edge` on their common parent. Both layers use the same edge width, initially 5px.

## Keep an attached link reachable

Use this when an action moves with an illustration and may cover another button. [Test it in Layout Lab 6](research/layout-lab/interactions.html). The map and its paired directory need the same keys. Keep a separate native link available if no overlay fits.

```js
import { safePlacement } from 'playroom-theme/placement'

// Add this entry to the Connected options.attachments array above.
const attachment = {
  element: enter,
  offsetY: 0.3,
  placement: safePlacement({
    gap: 4,
    alternatives: [
      { name: 'above', offsetY: -0.85 },
      { name: 'lawn', x: 0.81, y: 0.82 },
    ],
    fallback: document.querySelector('#text-link'),
    onChange(result) {
      console.log(result.name, result.attempts)
    },
  }),
}
```

For classic scripts load `dist/placement.js` before your setup code and call `Playroom.safePlacement`. Keep the link and `pr-connected` over the same artwork, as in [the treehouse](../after-school/sector-v/index.html). The link needs `pr-anchor` inside a `pr-composition` with `data-arranged`, or equivalent positioning with `left: var(--pr-x)`, `top: var(--pr-y)` and `translate: -50% -50%`. Load `connected.css` to hide detached controls.

1. Playroom measures the link and tries the original offset first. The gap is extra clearance in CSS pixels. It protects the selected center and checks the link against other target outlines, including padding, protected art, earlier safe attachments and board edges.
2. Give each alternative a unique name. Offsets are fractions of the target’s box relative to its center. A fixed point uses fractions of the entire board measured from the top left. List the most desirable position first. A fallback does not move the underlying artwork.
3. Read `data-pr-placement` for `follow`, the chosen name, `pending` while the element is still hidden by the page, or `detached`. Each attempt reports the center and size in CSS pixels, the reason and any blocking key. The first clear position wins.
4. On failure `data-pr-detached` hides the link. If it had focus, the configured focus fallback or the matching directory control receives it. A decorative label can stay hidden. After changing any application-specific transforms call `controller.refresh()`. Resize, font load and label changes are observed. Destroying the board releases the observers and restores the original position.

This policy runs after the main layout pass. It does not resize the primary targets, judge the content of an image or guarantee touch comfort. Mark faces and important drawings as obstacles and test the real labels at multiple widths. The original follow-only behavior remains available without the extra import.

## Editing

Wide and tall frames have independent layer stacks. Match control keys between frames to preserve selection and focus. Edits affect the displayed frame. The slider name and value are shared. Each starter saves a draft in this browser when local storage is available. Use **Drafts** to recover a saved version. A shared link opens separately from your saved work. Use **Export → Project JSON** to keep a portable backup. **Open JSON** accepts the connected format. The [scene editor](research/layout-lab/index.html) still opens earlier Playroom scene files.

- In Layers, use the eye to toggle visibility and the padlock to lock a layer. Select a control to move it or type its offsets. Arrows reorder siblings. Earlier layers draw underneath later layers. Reordering track members also changes their order on the track.
- Add a group, then choose it as the parent of a free layer. Set a pivot, rotation, mirrors and independent scales. Track members share the track’s parent. Detach a control with **Free placement** before assigning it elsewhere.
- Add a joint for a shared branch point. Use **From** and **To** on a connector to choose controls, groups, artwork or joints. Port coordinates are percentages within the target. Drag a yellow endpoint to attach it to a control.
- **Slider links** sets the property values at 0 and 100. A descending range reverses motion. Press **Play** to scrub back and forth. The exported page starts at the saved value and never autoplays.
- Fit checks use the drawing’s available width and height. Set a custom size or choose a preset. **Test slider range** samples 101 positions including both ends. Choose a warning to inspect the layer at that value. The wireframe canvas always uses compact presentation mode.
- Fit checks also list controls visible in only one layout. For example, Clockwork has an extra gear button in wide mode. If that button leads to a page, make sure people using the tall layout have another way to reach it.

**Offline HTML** embeds the rendering code, data, font and license text. **Starter ZIP** keeps the files separate and includes a copy of the project JSON. Re-export after editing the project. The HTML contains its own data for local use without a server. Artwork stays separate from the MIT library, as described in [ASSETS.md](../ASSETS.md).

## Link rooms and compare layouts

[Build an eight-room site](research/layout-lab/connected.html#orbit?rooms=1) or read the [worlds API and export walkthrough](interactive-worlds.md). Use **Link rooms** to edit each stop and **Try site** to try the visitor view. Next stops can open a room, a native pop-up or a web page.

```js
import { auditFrames, copyLayerFields } from 'playroom-theme/connected'

const report = auditFrames(project, { destinations: ['home', 'moon', 'library'] })
console.table(report.changes)
console.table(report.missing)
if (report.orderChanged) console.log(report.order.wide, report.order.tall)

// Planet Play has planet0 in both frames.
const next = copyLayerFields(project, 'wide', 'planet0', ['label', 'destination'])
```

`compareFrames` still lists keys. `auditFrames` also compares visible controls by label, action and destination. The optional list of destination IDs checks availability. The order check compares the keyboard sequence of shared keys, leaving one-layout controls in their own report. Different orders can be intentional. `action` is an optional name for host behavior. The engine never evaluates it as code.

In the inspector, **Copy to tall** or **Copy to wide** selectively copies names, actions or attachments. This returns a new project and leaves the source unchanged. Locked targets and invalid attachments fail before the new layout is applied.

To carry an illustration along a curve, place a control or joint on a trail and set an art layer’s `follow` to its key. A follower shares the anchor’s parent and adds its own local X and Y offsets. It can be clickable or reserve space. It follows the center without adding an extra stop to the track. Hide the anchor to hide its follower. Use a group for shared rotation or scaling. An attachment cannot itself be an anchor.

The live controller exposes `report.fallbackReasons` with issue codes and layer keys. Interactive mode changes to a list for overlap, obstruction, outside bounds or a target under 44 px. Presentation mode keeps the drawing and reports the same reasons. Choose **Preview move** for a proposed placement before applying it. The editor checks all 101 slider positions and rejects a move that leaves attached art in conflict.

## Interactive pictures

In [Idea Tree](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#tree) choose **＋ Add → Picture**. The star starts on top of a button. Choose **Find free space** to search for a clear spot across the whole slider, then try **Undo**. **Import picture** embeds a PNG, JPEG or WebP up to 1.4 MB in the project. Keep the exported JSON under 8 MB. Use **Wireframe** to see the hit outlines and reserved areas.

| Picture role | Layer fields | Effect |
| --- | --- | --- |
| Decoration | `type: 'art'` | Draws without affecting placement or focus. |
| Reserve space | `type: 'art', obstacle: true` | Warns when a button touches the protected area. |
| Clickable | `type: 'art', interactive: true` | Adds a native button, including keyboard focus and selection. |

Choose the hit shape to match the artwork. Hit checks use that outline, including padding. Transparent pixels in an image still count inside the outline. An interactive picture is already a target and takes precedence over `obstacle`. Prefer short badge text. Keep the full accessible name in `label`, extra instructions in `description` and any visible picture text in `caption`.

You can use the [MIT example](../connected-example.json) as `project` below. Its moving Sky picture has the same key in both frames.

```js
import { connected } from 'playroom-theme/connected'
import 'playroom-theme/connected.css'

const pages = new Map([['sky', '/sky/']])
const board = connected(document.querySelector('#map'), project, {
  // Add the obstacles option here if you also render a separate overlay.
  activate(key, layer) {
    const path = pages.get(layer.destination)
    if (path) location.assign(path)
  },
  decorate(button, layer) {
    button.title = layer.description || layer.label
  },
})
```

Both controls and pictures accept `badge`, `description` and `destination`. The destination is an opaque ID. The host chooses which IDs have routes. Choose **Link rooms** in Layout Lab to give it content. An unassigned ID still displays its name in the export. The `decorate` callback runs on every render, so set properties there and use `activate` for events. A button keeps its identity when the key and layer type stay the same. Keep decoration work small.

An overlay rendered outside the drawing can still participate in checks. Supply `obstacles` as an array of rectangles or shaped layers with unique keys, or a function of the current frame and slider value. Use center coordinates in drawing units. The same option works in `inspectRange` and as the fifth argument of `resolveConnected`. Call `board.refresh()` after the overlay moves.

```js
const obstacles = (frame, value) => [
  { key: 'flag', x: frame.width / 2, y: 70 + value, width: 92, height: 62 },
]
```

External obstacles appear in `report.obstacles` and have no rendered node. An intersection with reserved space produces `obstructed`. Two targets produce `overlap`. A deliberate exception such as `allowOverlap: ['flag']` on a control suppresses checks for that pair only. Verify both actions remain accessible. Drawing order still determines which button receives a pointer.

## Editing helpers

```js
import { inspectRange, findFreeSpace, moveLayer } from 'playroom-theme/connected'

const frame = project.wide
const sweep = inspectRange(frame, { selected: project.selected, obstacles })
const shift = findFreeSpace(sweep.samples, 'leaf')
if (shift && (shift.dx || shift.dy)) {
  const index = frame.layers.findIndex(layer => layer.key === 'leaf')
  const start = sweep.samples[0].controls.find(layer => layer.key === 'leaf')
  frame.layers[index] = moveLayer(frame.layers[index], start, shift.dx, shift.dy)
  board.update(project)
}
```

- `inspectRange(frame, options)` samples 0 through 100 inclusive. `step` defaults to 1 and always includes 100. Each grouped issue has an exact `values` array. Pass the display `scale` to include target-size warnings for a particular viewport. Range checks are for editing and testing. Use `resolveConnected` for a single redraw.
- `findFreeSpace(reportOrSamples, key, { step, rings })` searches a nearby grid in distance order. The default grid goes 32 steps of four drawing units in each direction. Zero shift means clear. A missing or locked item, or an exhausted search, returns `null`. For a sweep, the shift is in the first sample’s scene coordinates. This checks bounds and intersections. It cannot enlarge a small target or guarantee clearance between samples.
- `moveLayer(source, resolved, dx, dy)` returns a source layer with the move converted into parent coordinates. Bound offsets shift at both ends. Keep the old source for undo.
- `screenToScene(element, frame, clientX, clientY)` maps viewport points to drawing coordinates. Pass the fitted drawing element itself, excluding any letterbox margins.
- `compareFrames(project)` lists visible target keys in `shared`, `wideOnly` and `tallOnly`. Hidden groups are respected. Single-frame projects reuse wide for tall.

### Verification

Run `node test/wireframes.mjs --full` for 24 wireframes at four sizes and 101 positions. With a trusted local Studio checkout, `node test/studio-gallery.mjs /path/to/playroom-studio` loads the Studio 0.2 gallery offline (six starters and six freehand projects, including drawings on inner pages), checks picture destinations and compares host overlays with native picture layers. It tries repairs in memory and leaves the original projects alone. The public browser suite includes a partial overlap and a collision that occurs only at slider value 17.

The optional connected browser script and CSS together measure 11,541 gzip bytes in v0.14.0, up from 9,583 in v0.13.1. Their combined budget is 12 KiB. Pages using only the core theme load neither file.

## Using the package

To try the example below, download [connected-example.json](../connected-example.json) and choose **Open JSON** in [Layout Lab](research/layout-lab/connected.html). Move **Reach** to bend the branch. The file adds a tall layout and uses only shapes and text covered by the MIT license.

Import the optional module on an illustrated page. Give the mount element a width. The controller owns its contents and sets the aspect ratio.

```html
<div id="map"></div>
<label>Reach <input type="range" id="reach" value="50"></label>
```

```js
import { connected } from 'playroom-theme/connected'
import 'playroom-theme/connected.css'

const project = {
  format: 'playroom-connected', version: 1, title: 'Tree', parameter: 'Reach', value: 50,
  wide: {
    width: 600, height: 360,
    layers: [
      { key: 'stem', type: 'connector', label: 'Branch', kind: 'curve',
        from: 'root', to: 'leaf', branch: true },
      { key: 'root', type: 'control', label: 'Home', x: 300, y: 280, width: 132, height: 60 },
      { key: 'leaf', type: 'control', label: 'Sky', shape: 'circle',
        y: 86, width: 100, height: 100, bind: { x: [120, 480] } },
    ],
  },
}
const map = connected(document.querySelector('#map'), project, {
  activate(key) { console.log('Selected', key) },
})
document.querySelector('#reach').oninput = e => map.set(e.target.valueAsNumber)
// Call map.destroy() when unmounting.
```

For plain HTML load `dist/connected.css` and `dist/connected.js`, then call `Playroom.connected`. The script also supports CommonJS. The [type declarations](../src/showtime/connected.d.mts) describe every field. Existing direction, world and scene APIs are unchanged.

- `validateConnected(project)` checks the project format, dimensions, layer keys, bindings and group references. It returns the project or throws a TypeError.
- `resolveConnected(frame, value, selected, scale)` computes the drawing without mounting it. It uses browser SVG measurements and DOMMatrix. Report coordinates are in design units. The display scale only affects target size warnings.
- `connected(root, project, options)` accepts `variant`, `tallWhen`, `breakpoint`, `mode`, `debug`, `activate(key, layer, context)`, `decorate(button, layer)`, `obstacles` and `change(report)`. When available, the tall frame is used below 620 px of container width unless you set a variant. The viewer and offline exports choose the variant by available aspect ratio instead. The controller exposes `report`, `set(value)`, `select(key)`, `update(project, variant)`, `refresh()` and `destroy()`.
- **Interactive** is the default. The controller displays a button list if a control falls outside the frame, overlaps another target or reserved area, or measures below 44 CSS pixels. **Presentation** preserves the whole compact picture. Fit checks sample curved outlines and treat concave shapes conservatively. Inspect narrow or irregular shapes by hand as well.
- Units are design pixels, positive angles rotate clockwise, and position refers to a layer’s center. An orbit or arc uses its bounding width and height. A trail uses four cubic control points in drawing units. Set `track` to a track key to turn x and y into offsets. Set `upright` to follow a transformed center without inheriting the group’s rotation or scale.
- Connectors support `straight`, `elbow`, `curve`, `cable` and `stem`. Reference the current selection with `$selected`. Ports default to [50, 50]. Endpoint offsets `fx`, `fy`, `tx` and `ty` are in local units. A missing endpoint produces a warning and suppresses that line. `branch` highlights the path back to the root.
- Controls support box, circle, ellipse, polygon vertices in percentages or a local SVG path. Padding expands the hit region. The drawing uses native buttons, accessible labels, pressed state and a shape-following focus outline. For icons and artwork, `svg` accepts a subset of inline drawing primitives including paths, groups, circles and text. No external references, scripts or style elements are imported. Set `--ink`, `--blue` and `--tint` on the root to customize the drawing.

## How much custom code went away?

Run `npm run measure:connected` from a checkout with the v0.12.1 tag. Compare source bytes in the six removed builders and their CSS with the net change in shared viewer code, including the editor link styling and the assignment that loads the JSON. The six projects have no per-sketch rendering functions or selectors left.

| Source | v0.12.1 | v0.13.0 net custom code | Reduction |
| --- | ---: | ---: | ---: |
| JavaScript | 11,855 B | 1,611 B | 86.4% |
| CSS | 2,268 B | 401 B | 82.3% |

The [six projects](../wireframes/starters.js) include both frame definitions and the SVG drawings. They add 11,055 gzip bytes. In v0.13.0 the optional JS and CSS added 9,502 gzip bytes, bringing the total for the affected gallery code, styles, runtime and data from 23,086 to 40,173 compressed bytes. This excludes the Lab editor, existing shared assets and thumbnail images. Run the measurement again for the current build. Pages without the optional module pay no runtime cost.
