# Illustrated scenes and mechanical controls

[Canopy Courier](../adventures/canopy/index.html) · [Sonar Station 99](../adventures/sonar/index.html) · [Paper Moon Theater](../adventures/papermoon/index.html)

Use the optional art styles with a Playroom theme. Each helper works independently. The three sites above use local illustrations, and your project supplies its own artwork.

```css
@import "tailwindcss";
@import "playroom-theme";
@import "playroom-theme/art.css";
```

```js
import { archedTitle, sceneDial, turnPage, thread } from 'playroom-theme/art'
```

In a plain HTML page, load `dist/playroom.css`, `dist/art.css` and `dist/art.js`. The functions live on `Playroom`. Positioning controls with [direction](spatial-engine.md) also needs `composition.css`, `direction.css` and `direction.js`. TypeScript declarations accompany the art module and the CommonJS bundle.

## Bend a title over the artwork

```html
<h1 class="pr-arch" style="--pr-letter:#fff89b;--pr-outline-color:#432116">Canopy Courier</h1>
<script>
  const title = Playroom.archedTitle(document.querySelector('h1'), { size: 76, rise: 38 })
</script>
```

Use a plain text heading. The helper keeps its accessible name and renders a decorative SVG text path. The default drawing area is 680 × 136. A larger positive `rise` bends the middle up. Use `path` with an SVG path data string to supply a different baseline. Keep enough room above and below the line for the letters. The helper reduces the font size for longer text and rechecks it after fonts load. For a new title, call `title.destroy()`, change the text, then install the heading again.

## Hang a rope between signs

```html
<nav class="pr-composition" aria-label="Trail">
  <a class="pr-button pr-anchor" href="pond.html">Pond</a>
  <a class="pr-button pr-anchor" href="camp.html">Camp</a>
</nav>
<script>
  const board = document.querySelector('nav')
  const path = { kind: 'drawn', ratio: 210, nodes: [[22, 40], [78, 40]] }
  const director = Playroom.direction(board, { wide: path, phone: path, budget: 12 })
  const rope = Playroom.thread(board, { material: 'rope', sag: 24 })
</script>
```

The line follows direct anchors in DOM order and redraws after placement and resize. Hidden and docked anchors interrupt it. The line disappears in list mode. Pass `items` to select an ordered subset of the direct anchors. Set `sag` in design pixels, negative to bend upward. Choose `rope`, `vine` or `wire`. Customize the strokes with `--pr-thread-ink`, `--pr-thread-fill` and `--pr-thread-width`. To redraw outside a layout event, call `rope.refresh()`. Remove the rope with `rope.destroy()` before destroying the director.

## Turn a dial with buttons

```html
<div id="radio" role="group" aria-label="Channel">
  <div class="pr-dial-hand" aria-hidden="true" style="width:6rem;text-align:center;font-size:2rem">↑</div>
  <button class="pr-button" data-station>1</button>
  <button class="pr-button" data-station>2</button>
  <button class="pr-button" data-station>3</button>
  <output></output>
</div>
<script>
  const radio = document.getElementById('radio')
  const dial = Playroom.sceneDial(radio, {
    start: -65,
    sweep: 130,
    change(i, station) {
      radio.querySelector('output').textContent = 'Channel ' + station.textContent
    },
  })
</script>
```

Supply station buttons in keyboard order. Use `items` for an explicit collection. The root sets `--pr-dial-turn` in degrees. The needle rotates around its center or a custom `--pr-pivot`. A full circle distributes buttons around one turn. A partial sweep includes both endpoints. Each station stays a button, with `aria-pressed` for the selection. Arrow keys cycle through enabled stations and Home and End jump to the ends.

**To put a second layout inside the first**, place a `.pr-composition.pr-nested` inside the outer board’s `.pr-center`. Initialize each board with its own director. Inner anchors belong to the inner layout only. Choose the outer center size to leave room for both sets of controls. The [sonar dial](../adventures/sonar/index.html) has three outer stations and three inner animal choices. Both directors share one screen fitter.

## Turn pages and move scenery

```html
<section class="pr-pages" data-transition="flip">
  <div role="status">
    <p data-page>One star went missing.</p>
    <p data-page hidden>Pip found it in the snow.</p>
  </div>
  <button data-prev class="pr-button">Back</button>
  <button data-next class="pr-button">Next</button>
</section>
<script>
  const book = Playroom.turnPage(document.querySelector('.pr-pages'), { loop: false })
</script>
```

Choose `flip`, `iris` or `lift`. Put navigation outside the panels. Use normal buttons with `data-prev` and `data-next`, or wire your own choices to `book.select(index)`. The helper hides inactive pages and moves focus away from controls that leave the page or become disabled.

The dial and page helpers take an initial zero-based `index` and a `change(index, element)` callback that also runs on initialization. Each returns a readable `index`, a `select(index)` method returning whether the index was accepted, and `destroy()` to detach events and restore the original controls.

## Frame and layer your pictures

| Class | How to use it |
| --- | --- |
| `.pr-slice` | Use a nine-slice frame image. Set `border-image-source:url(frame.svg)` in your stylesheet or use an absolute URL for `--pr-frame-art`. Set `--pr-slice` in source pixels, `--pr-edge-size` to the desired edge thickness, and `--pr-repeat:round` for evenly repeated tiles. |
| `.pr-cutout` | Supply a `--pr-cut` CSS clip path such as `ellipse(48% 46%)`. Keep text within the visible area and place buttons outside the clipped element. |
| `.pr-depth-scene` | Give this positioned container an explicit height, aspect ratio or content that defines its size. |
| `.pr-plane` | Layer decorative images inside the scene with `--pr-plane` for stacking order. Set `--pr-look-x` or `--pr-look-y` on the scene and vary `--pr-distance` per layer. Leave extra picture area for movement. |

Keep decorative layers out of the accessibility tree with an empty image alt or `aria-hidden="true"`. Planes ignore pointer events. Art effects respect reduced motion. Set `--pr-motion-time` to adjust the transition duration.
