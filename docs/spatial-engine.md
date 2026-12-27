# Placing controls around artwork

Start with actual links or buttons in the order people should reach them with Tab. Give each a durable `data-key`. Load the Playroom theme, `composition.css`, `direction.css` and `direction.js`. A module build can import `direction` from `playroom-theme/direction`.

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
