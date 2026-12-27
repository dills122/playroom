# Placing controls around artwork

Start with actual links or buttons in the order people should reach them with Tab. Give each a durable `data-key`. Load the Playroom theme, `composition.css`, `direction.css` and `direction.js`. A module build can import `direction` from `playroom-theme/direction`.

[Explore 24 interactive wireframes](https://dills122.github.io/playroom/wireframes/#all) to compare the placements. Press **G** to reveal control centers and bounds, then move the slider to see how the layout changes.

## A radio with working controls

Open [Radio Club in Layout Lab](research/layout-lab/index.html#radio) to try the [five experiments](research/where-links-live/index.html#ideas) from the kids’ website study. These features first shipped in `playroom-theme@0.12.0`. [Play the finished scene](v0.12/index.html).

Three different coordinate systems share one navigation order. **AM**, **FM** and **DX** sit on details in the original illustration. The upper signs follow a broken orbit. The example below changes the lower frame from a row to a column. The playable version uses two rows on phones and offers a **Switch layout** button. All nine remain children of the same navigation element.

```html
<nav id="radio" class="pr-composition" aria-label="Radio Club">
  <div class="pr-center"><img src="radio.svg" alt="Club radio" style="display:block;width:100%;height:auto"></div>
  <a class="pr-anchor pr-button" data-key="news" href="#news">News</a>
  <a class="pr-anchor pr-button" data-key="live" href="#live">On air</a>
  <a class="pr-anchor pr-button" data-key="quiz" href="#quiz">Quiz</a>
  <a class="pr-anchor pr-button" data-key="am" href="#am">AM</a>
  <a class="pr-anchor pr-button" data-key="fm" href="#fm">FM</a>
  <a class="pr-anchor pr-button" data-key="dx" href="#dx">DX</a>
  <a class="pr-anchor pr-button" data-key="studio" href="#studio">Studio</a>
  <a class="pr-anchor pr-button" data-key="vote" href="#vote">Vote</a>
  <a class="pr-anchor pr-button" data-key="mail" href="#mail">Mail</a>
</nav>
<button id="plain" class="pr-button" type="button" hidden>Text only</button>
<nav id="index" class="pr-directory" aria-label="Directory"></nav>
```

Use your own drawing and destinations. Include the theme and the composition, direction and world styles. The browser bundles `direction.js` and `world.js` expose the same helpers under `Playroom`.

```js
import { direction } from 'playroom-theme/direction'
import { directory } from 'playroom-theme/world'

const root = document.querySelector('#radio')
const links = {
  am: { socket: [23, 70] }, fm: { socket: [50, 70] }, dx: { socket: [77, 70] },
  studio: { panel: 1 }, vote: { panel: 1 }, mail: { panel: 1 }
}
const crop = { height: 57, fit: 'cover', safe: [5, 3, 95, 96], focus: [50, 50] }
const controller = direction(root, {
  threshold: 585, gap: 5, budget: 22,
  wide: {
    kind: 'orbit', ratio: 155, cy: 49, rx: 39, ry: 39, reserve: [4, 46],
    spacing: 'labels', artSize: 60, ay: 49, protect: 85, crop, links,
    panels: [{ kind: 'row', x: 14, y: 80, width: 72, height: 16 }]
  },
  phone: {
    ratio: 60, wrapEarly: true, artSize: 94, ay: 38, protect: 85,
    crop: { ...crop, height: 36 },
    links: { ...links, news: { panel: 2 }, live: { panel: 2 }, quiz: { panel: 2 } },
    panels: [
      { kind: 'column', x: 10, y: 58, width: 80, height: 40 },
      { kind: 'row', x: 1, y: 1, width: 98, height: 14 }
    ]
  }
})
const menu = directory(root, document.querySelector('#index'), document.querySelector('#plain'))
// When removing the scene, call menu.destroy() and controller.destroy().
```

### Choosing the right coordinates

| Intent | Setting | What stays fixed |
| --- | --- | --- |
| Keep a button on a painted knob | `socket: [23, 70]` | The point 23% across and 70% down the uncut picture. A socket may overlap its own artwork. Other signs, protected zones and board edges still count. |
| Leave room for a heading | `reserve: [4, 46]` | One interval in percent of the measured path length. On a loop, `[92, 12]` crosses the seam. It applies to automatic placements on this path. Other paths, pins and manual offsets can use the opening. Use a protected zone for a physical obstacle. |
| Move a group together | `panel: 1` | One-based position in `panels`. Each frame starts at its top-left corner in board percentages. Offsets inside are percentages of that frame. Rows, columns, arcs and orbits support one level of nesting. The board still checks all collisions. |
| Keep the important part of a picture visible | `crop` | `artSize` and `crop.height` give the frame width and height in board percentages. `safe` gives left, top, right and bottom in picture percentages. The focus point is a preferred center. Cover can zoom out to protect the safe region and attached controls. Contain always fits the full drawing. |
| Offer the same places in text | `directory(root, list, toggle)` | The scene owns the links, button actions and current destination. A named directory mirrors them, including focus highlights. The text-only toggle switches which representation is in the Tab order. |

Use one placement per sign. Keep the center illustration a single image or SVG with a stable aspect ratio. Paint optional scenery separately. The crop affects the picture alone. An extreme crop or a long translation can still leave too little room for the controls, so check the list fallback. See `controller.report.art.visible` for the actual painted region in design pixels, `crop-limited` for a constrained zoom, and `no-path-space` for an exhausted route.

The directory reads the direct keyed anchors when created. Changes to their text, links and state propagate automatically. Recreate it if you insert, remove or reorder controls. Use `menu.select(key)` for an external route change, `menu.select(null)` to clear it and `menu.show(true)` to show the directory alone.


## A sky chart with a moving caption

The telescope stays left of center on a wide chart. On a phone it moves up to make room for the other links. Its caption remains directly below it, even after a font loads or its text changes.

```html
<nav data-playroom="cosmic" class="pr-composition" aria-label="Observatory" id="chart">
  <a class="pr-button pr-anchor" data-key="scope" href="#scope">Telescope</a>
  <a class="pr-button pr-anchor" data-key="notes" href="#notes">Logbook</a>
  <a class="pr-button pr-anchor" data-key="moon" href="#moon">Moon</a>
</nav>
<script>
  const notes = { relative: { to: 'scope', side: 'below', gap: 12 } }
  const chart = Playroom.direction(document.getElementById('chart'), {
    fluid: { from: 400, to: 900 },
    gap: 8,
    partial: true,
    budget: 24,
    phone: {
      kind: 'free', ratio: 100,
      links: { scope: { pin: [50, 20] }, notes, moon: { free: [55, 78] } }
    },
    wide: {
      kind: 'free', ratio: 175,
      links: { scope: { pin: [24, 32] }, notes, moon: { free: [75, 55] } }
    }
  })
</script>
```

- `ratio` means 100 × width / height. Positions and polygon vertices are percentages of the composition. Gaps and correction budgets use design pixels before screen fitting.
- `relative.to` accepts a string key or a zero-based index into the visible controls. A key survives reordering. Choose `above`, `below`, `left` or `right`. The larger of the two gaps wins. A pin overrides a relation on that control.
- Relations can cross groups and point forward in keyboard order. The solver keeps the attached pair fixed while correcting unrelated signs. Leave room around the pair and keep both members on the artwork. A missing target or a dependency cycle returns the whole menu to normal page flow.
- All new options are opt-in. Old scenes keep their threshold and compact-mode return buffer. A named viewport variant still takes priority over a fluid range.

For free placement, `links: [[20, 50, -6], [50, 45], [80, 50, 6]]` supplies x, y and optional tilt in degrees in DOM order. You can also use tuples by key, as in `links: { moon: [40, 50] }`. Use a full object to add pinning or a relation.

For a one-screen site, put the board inside a `<main>` directly inside `<body>`, then pass `fit: true` to `direction`. This creates a smart adaptive screen fitter. Pass `fit: { host, minTarget: 44 }` to use a different host with its own direct main child. All screen fitting options are accepted. Use one fitter per host, access it via `chart.screen`, and release both with `chart.destroy()`. Without `fit`, `chart.screen` is null.

## Blending layouts

The fluid range uses the composition's **own width**. At 400 px or less the chart uses the phone layout. At 900 px or more it uses the wide layout. At 650 px each link center is halfway between its two authored positions, even when the layouts use different paths. The aspect ratio, central artwork position and size, and tilt blend too. Signs that share a relative target and side keep their spacing. Unmatched discrete settings such as wrapping and docking follow the compact switch.

For a quick start, `fluid: true` uses a 360–840 px range. Avoid paths where corresponding buttons cross during the blend. Intermediate positions run through the same collision checks as the endpoints. The engine can correct a conflict within the movement budget, dock individual signs when `partial` is enabled, or present the list. Keep pins clear of each other throughout the range.

## Give long names room along a trail

Try this in the `wide` layout. Measured spacing projects each rendered label onto the local path tangent, then shares the remaining length between its neighbours. It preserves the first and last centers on an open path. A loop includes the gap across its seam.

```js
const wide = {
  kind: 'drawn',
  nodes: [[14, 62], [35, 20], [61, 84], [86, 42]],
  pen: true, spacing: 'labels', ratio: 190
}
```

Works on drawn paths, trails, contours, arcs, orbits, spirals, ribbons and fans. Each path group can choose its own spacing. Keep centered spacing when the links must land at exact intervals, as on a clock face. Tight curves can still bring nonadjacent labels together.

## Protect an irregular illustration

A little L-shaped keep-out area can leave the lower-right corner open for a button. In the layout, use `zones: [{ points: [[0, 0], [62, 0], [62, 20], [25, 20], [25, 75], [0, 75]] }]`. Supply 3–256 corners, each coordinate between 0 and 100. Follow the outline in order, without crossing it. Both winding directions work. When both layouts have polygons at the same zone index with matching point counts, corresponding corners blend. Start at the same corner and follow the same direction in both drawings.

## Diagnose a change

Read `chart.report` or listen for `pr:layout` on the chart. The event's `detail` contains the report. A successful layout has an empty `reason`. The `diagnostics` array records initial `edge` and `overlap` conflicts and any `moved` or `docked` controls by key. The `locations` and `moves` arrays follow keyboard order. The `fluid` fraction runs from 0 to 1, or is null when no range is active.

| Code | What to do |
| --- | --- |
| `missing-target` | Check the target key and whether the target is hidden. |
| `cycle` | Pin one member or remove a dependency. |
| `invalid-relative` | Check the direction and use a nonnegative numeric gap. |
| `invalid-polygon` | Check the number of points and each coordinate. |
| `missing-phone`, `invalid-range` | Supply both layouts and use finite widths with 0 ≤ from < to. The ordinary threshold remains active. |

Call `chart.refresh()` after changing configuration. Call `chart.destroy()` when unmounting the scene. The optional smart screen fitter probes candidate widths synchronously and publishes only the final layout.
