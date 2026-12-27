# Playroom

Playroom is a Tailwind CSS 4 design system with the warmth of an illustrated CD-ROM. Pick a palette, set a few CSS variables, and use ordinary HTML for controls that look like you can press them. Six layout primitives work alongside Tailwind Grid and Flexbox. JavaScript is optional.

**[Get started](https://dills122.github.io/playroom/docs/components/#get-started)** · **[Component guide](https://dills122.github.io/playroom/docs/components/)** · **[Open the workshop](https://dills122.github.io/playroom/)** · **[Browse 51 demos](https://dills122.github.io/playroom/gallery/)** · [Wireframes](https://dills122.github.io/playroom/wireframes/) · [Layout Lab 5.1](https://dills122.github.io/playroom/docs/research/layout-lab/) · [npm](https://www.npmjs.com/package/playroom-theme) · [Download ZIP](https://github.com/dills122/playroom/archive/refs/heads/main.zip)

[![Playroom workshop with its smiling computer and live theme controls](https://dills122.github.io/playroom/docs/workshop.png)](https://dills122.github.io/playroom/)

## Quick start

In a Tailwind CSS 4 project (4.1 or later), install the theme.

```sh
npm install playroom-theme
```

Import it after Tailwind in your CSS entry.

```css
@import "tailwindcss";
@import "playroom-theme";
```

Choose a palette on any HTML container. The controls work without JavaScript.

```html
<section data-playroom="garden" class="pr-card pr-stack">
  <h2 class="pr-heading">Nature club</h2>
  <label class="pr-choice"><input type="checkbox"> I spotted a ladybug</label>
</section>
```

Using the bare Tailwind CLI? [Copy the fonts alongside the output directory](#use-in-a-tailwind-4-project). For a page without a build step, link the prebuilt stylesheet instead of the CSS imports above.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/playroom-theme@0.14.0/dist/playroom.css">
```

Open the [live workshop](https://dills122.github.io/playroom/), customize a palette, then copy the HTML and CSS. For an offline copy, extract the [ZIP](https://github.com/dills122/playroom/archive/refs/heads/main.zip) and open `index.html`. The workshop, all 51 demos, both editors, the component guide and all three field guides run directly from disk.

- [Plain HTML](#start-in-plain-html) uses the prebuilt styles and local fonts.
- [Tailwind CSS 4](#use-in-a-tailwind-4-project) imports the theme or individual components.
- [Scenes and reactions](#scenes-and-reactions) add interactive maps, speech bubbles and optional animation.

## New in v0.14.0 · Interactive artwork

[Open Idea Tree in Layout Lab 5.1](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#tree). Choose **＋ Add → Picture**. The star sits over a branch button. Choose **Find free space**, then **Play** to see the branch move past it. Switch the picture to **Reserve space** to protect an illustration without giving it a button.

[Connected layouts](docs/connected.md#interactive-pictures) now support embedded pictures, link metadata and external obstacles. Five editing helpers let you check a moving design and reposition layers in your own editor. Existing projects keep their version 1 format.

## Connected layouts

The package includes a [plain-shape starter](connected-example.json) under MIT. In Layout Lab choose **Open JSON**, select the file and move **Reach** to bend the branch.

[Edit Clockwork in Layout Lab 5.1](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#gears). Move a control, change the pivot of a wheel and press **Play**. Try **Idea Tree** next. Select a twig and drag its yellow endpoint onto a different leaf. Download both screen layouts as JSON, a standalone HTML file or a ZIP.

Use [the connected layout module](docs/connected.md) for grouped motion, live connectors, shaped buttons and fit checks. Import `playroom-theme/connected` and `playroom-theme/connected.css` only on pages that use them. The original [scene editor](https://dills122.github.io/playroom/docs/research/layout-lab/) continues to open existing scene projects.

## New in v0.12.1 · Wireframes

[Open Wireframes](https://dills122.github.io/playroom/wireframes/) to try the placement engine on its own. Bend a ski lift, turn three sets of gears or move the gutters between comic panels. Choose **All sketches** to browse, press **G** for placement guides and use the arrow keys to switch pages. Hearts save a shortlist in this browser. [Source and offline instructions](https://github.com/dills122/playroom/tree/main/wireframes).

## New in v0.12.0 · Radio Club

[Play Radio Club](https://dills122.github.io/playroom/docs/v0.12/) and drag the red needle to find nine stations. Choose **Switch layout** to move the controls while the radio stays tuned. [Open the scene in Layout Lab](https://dills122.github.io/playroom/docs/research/layout-lab/#radio) to change the drawing, the path and the button positions.

- **Attach controls to artwork.** Sockets track a point on the original picture as its size and crop change.
- **Leave space on a curve.** Reserve a stretch of the path for a title or picture.
- **Arrange controls in groups.** Give each frame its own row, column, arc or orbit.
- **Protect important details.** Keep the readable part of a picture and attached buttons visible when cropping.
- **Offer a text directory.** Share destinations and actions with the illustrated layout while keeping one keyboard route.

[Try the five edits](https://github.com/dills122/playroom/blob/main/docs/lab4.md#radio-club-in-v012) · [Use the engine in code](https://github.com/dills122/playroom/blob/main/docs/spatial-engine.md#a-radio-with-working-controls) · [Explore 25 historical layouts](https://dills122.github.io/playroom/docs/research/where-links-live/)

## New in v0.11.0 · The illustrated web

[Move the stars on a working sky chart](https://dills122.github.io/playroom/docs/v0.11/). Drag the width slider from a small phone to a wide window. The buttons leave the moon clear as it moves. The two signs on the left travel as a pair.

| What you want to make | Where to start |
| --- | --- |
| A menu around a drawing | [Place links on paths](https://github.com/dills122/playroom/blob/main/docs/spatial-engine.md), blend phone and wide positions, reserve an irregular patch of artwork and attach one label to another. |
| An illustrated activity | Try [Canopy Courier](https://dills122.github.io/playroom/adventures/canopy/), [Sonar Station 99](https://dills122.github.io/playroom/adventures/sonar/) and [Paper Moon Theater](https://dills122.github.io/playroom/adventures/papermoon/). The [art guide](https://github.com/dills122/playroom/blob/main/docs/art.md) explains curved titles, dials, connectors, page turns, cutouts and depth. |
| A theme for your own project | Open [Theme Studio](https://dills122.github.io/playroom/docs/theme-studio/), pick one of seven starting looks and pin it for comparison. Change the lettering, surface and colors. Save CSS for the site and JSON for editing. |
| An editor or a tool panel | Start with the [component examples](https://dills122.github.io/playroom/docs/components/#tabs). Import `playroom-theme/studio.css` and add tabs, a split pane, a command menu or notifications from `playroom-theme/studio`. |
| An app built with a framework | Try the [React, Vue, Svelte and Astro examples](https://github.com/dills122/playroom/blob/main/docs/frameworks.md). Public JavaScript entry points include TypeScript declarations. |

See [Upgrading from 0.10](https://github.com/dills122/playroom/blob/main/docs/v0.11/compatibility.md) for opt-in behavior, file versions and checks before sharing a scene.

### Try Layout Lab 5.1

1. Open [Layout Lab](https://dills122.github.io/playroom/docs/research/layout-lab/). Under **Starters**, select **Planet club** and choose **Use starter**. Click **Show boards**. Move a sign on **Phone**, then change its name. Wide and phone share its name and action, with separate positions.
2. Use **Links → Follow a sign** to keep two controls together. Under **Layers**, draw a polygon around the part of the picture you want to protect. Use **Sign symbols** to give several signs the same frame or picture.
3. Turn on **Fit → Blend phone and wide layouts**. Try **Compare & export → Sweep widths** and test a long label. Inspect any trouble spots before applying a suggested fix.
4. Save a named snapshot for this browser and **Save draft** for a portable project. **Download HTML** gives you a self-contained page. **Offline ZIP** includes editable scene JSON, Tailwind imports, fonts and licenses. Supplied demo art becomes a placeholder. Your own images travel with your project.

[Read the Lab guide](https://github.com/dills122/playroom/blob/main/docs/lab4.md) for additional artboards, reusable symbols, SVG path selection and diagnostics.

## Interactive component guide

[Search 112 guides](https://dills122.github.io/playroom/docs/components/) by name, class or style. Change an example and copy its link to reopen the same configuration. The preview runs in an isolated page with its own styles and scripts.

| Try a guide | What to explore |
| --- | --- |
| [Select](https://dills122.github.io/playroom/docs/components/#select) | Compare radio buttons, a long option and a disabled field. |
| [Art button](https://dills122.github.io/playroom/docs/components/#object?style=swing) | Switch the motion style, pause with Space and preview a still picture. |
| [Orbit buttons](https://dills122.github.io/playroom/docs/components/#orb?style=railroad&size=64&palette=garden) | Complete a route, edit it in Layout Lab and export it for offline use. |

**Reusing an example**. Copy a scoped snippet into a page that already loads the listed files. Choose Full page in Plain HTML for versioned CDN links. The HTML and Tailwind ZIPs include local fonts, the required distribution files and a ready-to-open page. To recompile the Tailwind starter, run `npm install` and `npm run build` in its folder.

Visit the [demo gallery](https://dills122.github.io/playroom/gallery/), open a preview and choose **How it’s built** for source links and reusable parts. Replace demo art with your own. See [asset rights](https://github.com/dills122/playroom/blob/main/ASSETS.md).

[![Orbit buttons with live style, palette and size controls](https://dills122.github.io/playroom/docs/reference.png)](https://dills122.github.io/playroom/docs/components/#orb?style=railroad&size=64&palette=garden)

Read the [changelog](https://github.com/dills122/playroom/blob/main/CHANGELOG.md) for earlier releases or jump to the [layout primitives](#layout-primitives), [component guide](#component-guide) or [browser helper](#optional-browser-helper).

## v0.9.0 · Living Worlds

[The Wacky Switchboard](https://dills122.github.io/playroom/adventures/switchboard/) puts a connected route on a rotary dial. [Professor Periwinkle’s Deep Sea Explorer](https://dills122.github.io/playroom/adventures/deepsea/) places controls around a porthole. [The Clockwork Curiosity Museum](https://dills122.github.io/playroom/adventures/clockwork/) turns a painted clock tower into a tour with a saved passport. Explore all three in the [gallery](https://dills122.github.io/playroom/gallery/#?collection=Adventure). Change the preview to landscape to test a short screen without reloading the activity.

### Follow a hand-drawn path

Load `playroom.css`, `composition.css`, `direction.css`, `world.css`, `direction.js` and `world.js` from `dist/` for this plain HTML example. For a bundle, import `direction` from `playroom-theme/direction` and `connect` from `playroom-theme/world`. All extensions are opt-in.

```html
<nav data-playroom="shelf" id="route" class="pr-composition" aria-label="Explore">
  <a class="pr-button pr-anchor" data-key="dock" href="#dock">Dock</a>
  <a class="pr-button pr-anchor" data-key="hill" href="#hill">Hill</a>
  <a class="pr-button pr-anchor" data-key="lake" href="#lake">Lake</a>
</nav>
<script>
  const board = document.getElementById('route')
  const layout = Playroom.direction(board, {
    wide: { kind: 'drawn', ratio: 185, pen: true, nodes: [[14,65],[32,4],[71,90],[86,35]] },
    phone: { kind: 'drawn', ratio: 96, nodes: [[26,20],[70,50],[28,80]] },
    variants: [{ name: 'short', minWidth: 640, maxHeight: 480, layout: { ratio: 230 } }],
    partial: true, budget: 24
  })
  const line = Playroom.connect(board, { material: 'railroad', path: 'smooth' })
</script>
```

- `nodes` are percentage pairs. Set `closed`, `reverse`, `offset` (percent of path length) or `tangent` (turn signs along the path). The connector follows the **final button centers**, including repairs. Use `points` with stable keys or indices, add branches, choose dots, wire, beads or railroad and call `line.progress(n)` to light the first n stops.
- Named variants inherit the wide layout by default. Set `inherit: 'phone'` to start from phone settings. A link can request `dock: true` or set a numeric `priority`. Lower priorities dock first. Pins stay put. If a safe arrangement is impossible, the same controls appear in a list. Read `layout.report` or listen for `pr:layout` for the variant, locations, moves, docked keys and reason. Call each controller’s `destroy()` when removing the scene.
- Wrap the stage in `.pr-world` and give its direct children `data-region` values of `masthead`, `stage`, `overlay`, `rail`, `dock`, `readout` or `footer` as needed. Choose `data-arrangement="cockpit"`, `theater`, `sidebar`, `desktop`, `kiosk` or the default stacked layout. Use `fullscreen` for a stage and overlay alone.
- Put custom artwork in a native `.pr-object` button. Use `data-art-default` and `data-art-state="hover"` or `"active"` on interchangeable pictures. Optional `data-hit` uses `--pr-hit-shape` and `--pr-hit-inset` on the pointer target. Keep a text label and visible focus ring.
- Load `motion.css` for `data-motion` values of `float`, `bob`, `swing`, `blink`, `twinkle`, `pulse`, `drift`, `wobble` or `chase`. Set `--pr-speed`, `--pr-delay` and `--pr-repeat` on the art. The stylesheet respects reduced motion. `Playroom.motion(root, pauseButton)` also pauses offscreen or hidden artwork and gives visitors a switch.

### Activity controls

For the smaller build use `activities.css` and `activities.js` in place of the two world files, or import individual helpers from `playroom-theme/activities`. The full world build includes these controls plus `motion` and `actions`. The optional scripts leave HTML order and page content in the author’s hands.

| Example | Reusable pieces |
| --- | --- |
| [Camp Firefly](https://dills122.github.io/playroom/capsule/stars/) and [Whistle Stop](https://dills122.github.io/playroom/capsule/rail/) | `route` and `connect` trace a series of stops. A marker can travel with progress. |
| [Blink-O-Matic](https://dills122.github.io/playroom/capsule/blink/) | `pattern` plays a repeatable light challenge with numbered pads and a text readout. |
| [Pocket Picture Palace](https://dills122.github.io/playroom/capsule/show/) | `storyboard` and `timeline` sequence tickets, pictures and captions. |
| [Peachy Post](https://dills122.github.io/playroom/capsule/stick/) | `place` and `history` let visitors add, move, undo and redo stamps on a picture card. |
| [Number Vortex](https://dills122.github.io/playroom/capsule/orbit/) | `match` manages two selections. The page supplies the matching rule. |
| [Demo Gallery](https://dills122.github.io/playroom/gallery/) | `previewCard` and `viewer` from `playroom-theme/viewer` support favorites and live previews. Add `data-height` alongside `data-width` for a fixed viewport. |

## Fit screen and form controls

Try [Number Vortex](https://dills122.github.io/playroom/capsule/orbit/) or [Saturday Morning TV](https://dills122.github.io/playroom/adventures/saturday/). Use **Fit screen** in the footer to switch between one centered screen and natural page flow. In [Layout Lab](https://dills122.github.io/playroom/docs/research/layout-lab/), choose **Compare & export**, select **Fit screen**, then vary both the width and the height. The exported HTML includes the fitting code.

### Fit a single activity

Include the theme, `dist/direction.css` and `dist/direction.js`. Place the activity inside a direct child of the screen container. Keep navigation and the optional toggle in a separate footer. For example, inside the page body use the following markup.

```html
<main style="max-width: 60rem">
  <!-- Place the whole illustrated activity here. -->
</main>
<footer>
  <a href="index.html">Clubhouse</a>
  <button type="button" data-fit-toggle hidden>Fit screen</button>
</footer>
<script>
  const screenFit = Playroom.fitScreen(document.body)
</script>
```

The helper measures the finished layout, preserves its proportions and fits it into the available width and dynamic viewport height. The footer stays at reading size. Browser resizing, font loads and changes to the activity’s height trigger a fresh measurement. Printing uses natural size.

- Use `{ canvas: element }` for a direct child other than `main`. Set `--pr-screen-height` on the container to fit a shorter region.
- The default scale range is 0.65–1.4. Below the lower limit, the page scrolls and visitors can deliberately select **Fit screen** to shrink it further. For a fixed kiosk, use `{ minScale: 0 }`. For long content and forms, use normal page flow.
- Start with `{ enabled: false }` to make fitting opt-in for visitors. Use `screenFit.set(true)`, `screenFit.set(false)`, `screenFit.refresh()` and `screenFit.destroy()` to control it. The `state` getter and optional `change` callback expose `enabled`, `fits` and `scale`.

For a short screen try `Playroom.fitScreen(document.body, { smart: true, minTarget: 44 })`. In contain or adaptive mode the fitter tries narrower widths before scaling. A single composition can change aspect ratio to make better use of the available height. Choose `flexible: false` to keep a fixed frame. The result records the chosen width and any reason for returning to page flow. When using `Playroom.direction`, pass `fit: true` to let it manage the fitter. Use just one fitter per host.

Set `mode` to `contain` (default), `natural` (normal flow), `adaptive` (use `.pr-adaptive` from activities or world CSS on the canvas for a side rail in short landscapes), `pixel` (integer enlargement), `kiosk` (always fit) or `cover` (can crop). Use `focus` to set the transform origin for cover. Set `minTarget` in CSS pixels for a lower bound on fitted controls. Kiosk, cover and a visitor’s forced fit can override that bound.

### Native dropdowns

Apply `class="pr-input"` to a labeled `select`. The caret has its own padding at the end of the field, including in right-to-left layouts. Use `--pr-input-pad` to adjust field density without overriding that space. Browsers with customizable native selects use the palette for the popup, check mark, highlight and selected row. Other browsers retain their system picker. List boxes and multiple selection keep their native presentation.

## v0.8.0 · Art Direction

**[Open Layout Lab 5.1](https://dills122.github.io/playroom/docs/research/layout-lab/)**. Try dragging a sign across the planet. It stays where you put it while the editor marks the collision. Pin the signs you want to keep still, choose **See fix** and decide whether to apply the adjustment. Use **Layers** for additional paths, pictures and areas that must stay clear. The phone composition can have its own positions while keeping the same labels, destinations and tab order.

**Compare & export** runs the shipped layout code at phone size and a second width you choose. Review the fit, target sizes and keyboard order, then copy the code or download HTML. The downloaded HTML works offline. The copyable CDN snippet loads the pinned release. Local images travel in the file and sample artwork becomes a placeholder. Save a separate JSON draft to edit again later. The [original studio](https://dills122.github.io/playroom/designer/) still works for simpler layouts.

| [Starhopper Station](https://dills122.github.io/playroom/adventures/starhopper/) | [The Treetop Clubhouse](https://dills122.github.io/playroom/adventures/treetop/) | [Professor Pixel’s Desktop](https://dills122.github.io/playroom/adventures/pixel/) |
| --- | --- | --- |
| ![Two flight paths around a space station](https://dills122.github.io/playroom/gallery/previews/starhopper.webp) | ![A painted oak with four clubhouse signs](https://dills122.github.io/playroom/gallery/previews/treetop.webp) | ![A pixel art editor with movable windows](https://dills122.github.io/playroom/gallery/previews/pixel.webp) |
| Repair five systems using two groups of controls. | Follow the contour of the tree and earn an acorn badge. | Design a stamp and save a postcard. |

Try the [12 Time capsule sites](https://dills122.github.io/playroom/gallery/#?collection=Time+capsule) for more shapes, from a ticket booth to a fossil dig. Each is an original interpretation of kids’ sites from 1999–2006. [Compare the six rebuilds and the gallery](https://dills122.github.io/playroom/docs/v0.8/) for measured costs.

### Fit controls to the picture

Use `playroom-theme/composition.css` and `playroom-theme/direction.css` after the theme. For plain HTML load `dist/playroom.css`, `dist/composition.css`, `dist/direction.css` and `dist/direction.js` in order. Import `{ direction }` from `playroom-theme/direction` instead of using the script global when bundling.

```html
<nav id="ports" data-playroom="arcade" class="pr-composition" aria-label="Station">
  <div class="pr-center"><img src="station.webp" alt="Moon station" style="width:100%"></div>
  <a class="pr-button pr-anchor" data-key="lift" href="lift.html">Lift</a>
  <a class="pr-button pr-anchor" data-key="lab" href="lab.html">Lab</a>
  <a class="pr-button pr-anchor" data-key="dock" href="dock.html">Dock</a>
  <a class="pr-button pr-anchor" data-key="deck" href="deck.html">Deck</a>
</nav>
<script>
  const ports = Playroom.direction(document.getElementById('ports'), {
    gap: 8, budget: 16, threshold: 520,
    wide: {
      kind: 'arc', ratio: 165, rx: 38, ry: 42, start: 210, span: 120,
      artSize: 35, boundary: 'oval',
      groups: [{ kind: 'arc', start: 30, span: 120 }],
      links: { lift: { tilt: -5 }, dock: { group: 1 }, deck: { group: 1 } }
    },
    phone: { dock: true }
  })
</script>
```

- The optional picture and each control are direct children. Give each control a stable, unique `data-key`. Keep keyboard order in the markup. Wrapping controls remain available before JavaScript runs, when the image fails or when the layout cannot fit.
- Positions are percentages of frame dimensions. `ratio` is width divided by height times 100. `cx` and `cy` move the path, `ax` and `ay` move the artwork, and `artSize` sets its width. Angles are degrees. Set `protect: 0` to allow labels over the picture, then reserve specific areas with `zones: [{x:50,y:30,width:20,height:25,oval:true}]`. Coordinates refer to centers.
- Use `orbit`, `arc`, `wings`, `trail` (four cubic Bézier points in `curve`) or `free` (per-link `free: [x,y]`). Experimental paths include `spiral`, `fan`, `clusters`, `ribbon`, `perspective`, `scatter`, `constellation` and `contour`. Link `group: 0` uses the main path, `1` the first extra path. Offset a sign with `dx` and `dy` or lock it with `pin: [x,y]`.
- `gap` sets clearance and `budget` limits automatic movement in CSS pixels. The movement limit defaults to zero. At widths below `threshold`, supply a second shape in `phone` or use the default rows. Returning to the wide layout takes 24 extra pixels to avoid flipping back and forth.
- Pass `change(report)` for fit diagnostics or inspect `ports.report`. A nonempty `reason` explains the fallback. Use `ports.refresh()` after changing settings and `ports.destroy()` on unmount. The shared geometry functions are available from `playroom-theme/geometry`. The small v0.7 composition helper stays separate. Pick one controller per frame.

### Build the rest of the activity

| Optional import | How the examples use it |
| --- | --- |
| `direction.css` | `.pr-adventure`, `.pr-marquee` and `.pr-frame` style the shell. Anchor `.pr-overlay` inside `.pr-illustration`. Use `.pr-reserve` for captions, `.pr-sign` for controls and `.pr-print-sheet` for rewards. |
| `playroom-theme/direction` | `movable(panel, handle)` supports dragging and arrow keys. `drawer(dialog)` returns a function accepting a heading and content nodes for an `h2` and `[data-body]`. |
| `playroom-theme/atlas` | `atlas(root, 'room', visit)` uses `scene.css`, an image and direct `.pr-hotspot` children with `data-at="40,60"` and numeric `data-room`. It calls `visit(index, button)` and switches to rows when labels crowd. Use `mark(indices)` to show progress. |
| `playroom-theme/question` | `question(dialog, {title, lesson, complete})` accepts `[prompt, answers, correctIndex, hint, explanation]` or a template with `data-hint`, `data-why` and a `data-correct` button. Provide an `h2`, `[data-body]` and `[role=status]`. Return the next button label from `complete()`. See [Maplewood](https://github.com/dills122/playroom/blob/main/adventures/maplewood/index.html). |
| `playroom-theme/viewer` | `viewer(dialog, {items, url, change})` fits trusted local demos in the same iframe while switching sizes. Use `select(index)` and `destroy()`. See the [gallery markup](https://github.com/dills122/playroom/blob/main/gallery/index.html) for `data-view` and `data-width` controls. |

Each JavaScript module above also has a standalone browser script in `dist/` with the same name and a `.js` extension. These add functions to `Playroom`. The editor, examples and artwork stay outside the npm package.

## v0.7.0 · Showtime!

Try the **[layout studio](https://dills122.github.io/playroom/designer/)**. Choose a palette, place a picture in the middle and arrange real links around it. Adjust the ellipse and starting angle, drag a single link or nudge it with the arrow keys. Shift moves it five percentage points. Toggle the phone preview, then copy or download working HTML. A local image stays on your device. Save it alongside the exported file. Replace the sample artwork with your own before publishing.

| [Saturday Morning TV](https://dills122.github.io/playroom/adventures/saturday/) | [Wonder Workshop](https://dills122.github.io/playroom/adventures/workshop/) | [Moonbeam Story Machine](https://dills122.github.io/playroom/adventures/moonbeam/) |
| --- | --- | --- |
| ![A purple TV with channels in orbit](https://dills122.github.io/playroom/gallery/previews/saturday.webp) | ![Inventor’s controls around an illustrated bench](https://dills122.github.io/playroom/gallery/previews/workshop.webp) | ![An open book with an arc of brass buttons](https://dills122.github.io/playroom/gallery/previews/moonbeam.webp) |
| Vote for a rerun, read a comic and print a drawing prompt. | Wire three inventions or experiment freely with a light, motor and bell. | Choose a path, mark a page and collect words from the picture. |

### Place controls around artwork

Import `playroom-theme/composition.css` after the theme. For plain HTML, load `dist/playroom.css`, `dist/composition.css` and `dist/composition.js`. Keep the center and the links as direct children. Choose their HTML order for reading and keyboard navigation first.

```html
<nav data-playroom="garden" class="pr-composition" id="island" data-layout="orbit"
     aria-label="Explore the island" style="--pr-hub-size:36%; --pr-radius-x:38%">
  <div class="pr-center"><img src="island.webp" alt="An island with a lighthouse"></div>
  <a class="pr-anchor pr-button" href="beach.html">Beach</a>
  <a class="pr-anchor pr-button" href="dock.html" style="--pr-tilt:6deg">Dock</a>
  <a class="pr-anchor pr-button" href="tower.html">Tower</a>
  <a class="pr-anchor pr-button" href="trail.html">Trail</a>
</nav>
<script>Playroom.composition(document.getElementById('island'))</script>
```

| Control | Where it applies |
| --- | --- |
| `data-layout="orbit"` | Space links around a full ellipse. Set `--pr-start` and `--pr-sweep` in degrees. Zero points right and positive turns go clockwise. |
| `data-layout="arc"` | Include both end points. The default arc runs from left to right above the center. |
| `data-layout="free"` | Set `--pr-x` and `--pr-y` on each anchor in percentages of the whole frame. You can also override either axis on an orbit or arc. Unset coordinates follow the ellipse. |
| Frame | Set `--pr-ratio` (width divided by height), `--pr-origin-x`, `--pr-origin-y`, `--pr-radius-x`, `--pr-radius-y` and `--pr-hub-size` (center width). Set a separate ratio on any nested screen. |
| Individual controls | Set `--pr-tilt` in degrees and `--pr-anchor-max` to cap width. Buttons still inherit Playroom colors, type, density and focus styling. |

The default is an in-flow picture and wrapping controls. The optional helper checks actual bounds, including rotations and the center, after fonts, content or container sizes change. A missing image, an edge crossing, an overlap or a narrow frame restores normal flow. The layout keeps the original nodes and tab order. Fit checks use rectangular bounds, so an irregular drawing can leave some unused space. Put decorative layers outside the measured center.

`composition(root, { minWidth: 520, gap: 8, change })` takes pixel thresholds. The root gets `data-arranged` on success or `data-fallback` with a reason. The callback receives the reason or an empty string. Call `refresh()` after editing geometry tokens and `destroy()` before discarding the component. Use [scene hotspots](#scenes-and-reactions) for labels that belong on the artwork.

### Stage, playback and feedback

Import `playroom-theme/stage.css` separately. The [workshop](https://dills122.github.io/playroom/#components) has copyable examples. Use ordinary elements for your content and keep native button names and form labels.

| Parts | Usage |
| --- | --- |
| `pr-stage`, `pr-stage-title`, `pr-screen` | Choose `television`, `arcade`, `theater`, `storybook`, `laboratory` or `studio` with `data-variant`. Give the screen an optional `--pr-ratio`. Use native video posters, `aria-busy` and visible fallback text or a link to the original. |
| `pr-console`, `pr-controls`, `pr-tool-button` | Group buttons and ranges. Use `data-axis="vertical"` for a rack, `data-kind="pad"` for four directional buttons in up, left, right, down order, or a button with `role="switch"` and `aria-checked` for a rocker. |
| `pr-readout`, `pr-led`, `pr-grille` | Use a recessed display, status light with text or decorative speaker vents. Add glass, metal, velvet or rubber with `data-material` and the corresponding `playroom-theme/materials/metal.css` style of import. |
| `pr-storybook`, `pr-caption`, `pr-pager` | Frame a cover, describe the illustration and group Back, position and Next. |
| `pr-start`, `pr-result`, `pr-scoreboard` | Present instructions, play, retry and personal bests. The site supplies rules and scoring. |
| `pr-guide`, `pr-callout`, `pr-feedback` | Combine with `pr-character` and `pr-speech` from scene.css or use a plain status paragraph. Use words alongside `data-feedback="correct"`, `incorrect`, `partial`, `hint`, `discovery` or `complete`. |

Use one named ES module per helper, a single browser script such as `dist/sequence.js`, or all five with `dist/showtime.js` and the `Playroom` global. CommonJS consumers can use `require('playroom-theme/showtime.js')`. No runtime dependencies were added.

```js
import { sequence } from 'playroom-theme/sequence'

const story = sequence({
  items: ['The light blinked.', 'A boat answered.'],
  previous: document.querySelector('#back'),
  next: document.querySelector('#next'),
  position: document.querySelector('#position'),
  caption: document.querySelector('#caption'),
  end: 'replay'
})
```

- **sequence** takes an array, DOM collection or getter. Set `initial` to a zero-based index or `false` for deferred display. Supply `change(item, index)`, `format(number, total)`, `last` for the final button label, and `end` as `'wrap'`, `'replay'` or a function. Use `index`, `select(i)`, `previous()`, `next()` or `reset()`. Save an index with an existing save slot if needed.
- **activity** accepts `(root, { start, play, focus, change, replay })`. Pass the start button, play function, focus element or getter, state callback and optional replay label. Panels with `data-state-view="ready instructions"` show in either named state. Call `start()`, `pause()`, `resume()`, `finish(result)`, `reset()` or `set('retry')`. Use `delay(fn, ms)` and `frame(fn)` for tasks the helper can suspend and cancel. The application owns its clock and any other timers.
- **guide** accepts `(output, { welcome, hints, hint, repeat, portrait, poses })`. Supply a list of clues, optional hint and repeat buttons, a portrait image and a map of feedback states to image URLs. Use `say(text)` to start a new instruction, `hint()` to progress, `repeat()`, `say(text, 'partial')` or `celebrate(text)` to respond.
- **viewport** accepts an iframe inside a sized `pr-screen` and an optional `{ width }`. `fit(375)` and `fit(1180)` preserve the active document. `open(url, title)` creates a fresh frame for a trusted preview. `clear()` releases the current preview. Use an appropriate iframe sandbox for external content.
- Each helper returns a controller with `destroy()` to release its listeners, observers or scheduled work.

[Compare the seven rebuilds](https://dills122.github.io/playroom/docs/v0.7/) or [review the measurement method](#measure-the-rebuilds).


## v0.6.0 · My Stuff

Make a field guide, a prize shelf or a catalog of favorites. Try the [32 workshop examples](https://dills122.github.io/playroom/#components) or [compare all seven rebuilds](https://dills122.github.io/playroom/docs/v0.6/). The collection styles, scripts and materials are optional. Existing imports and save keys still work.

| [Volt Vault](https://dills122.github.io/playroom/web/vault/#binder) | [Tidepool Detectives](https://dills122.github.io/playroom/examples/tidepool/) |
| --- | --- |
| ![Trading card binder with numbered missing slots](https://dills122.github.io/playroom/docs/v0.6/vault-after-1180.webp) | ![A specimen beside a lined field notebook](https://dills122.github.io/playroom/docs/v0.6/tidepool-after-1180.webp) |

### A shelf of favorites

Add the following to an empty page. Click either keepsake and reload. The labels, total and stars reflect the same collection. Remove `key` to keep choices for this visit only.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/playroom-theme@0.14.0/dist/playroom.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/playroom-theme@0.14.0/dist/collection.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/playroom-theme@0.14.0/dist/materials/wood.css">
<section class="pr-card pr-stack" data-playroom="garden">
  <h2 class="pr-heading">My finds</h2>
  <div class="pr-binder" data-material="wood" id="finds">
    <button type="button" class="pr-collectible" value="shell">Sea shell</button>
    <button type="button" class="pr-collectible" value="pearl">Moon pearl</button>
  </div>
  <output id="count"></output>
  <p role="status" id="memory" hidden>Storage unavailable. Stars last for this visit.</p>
</section>
<script src="https://cdn.jsdelivr.net/npm/playroom-theme@0.14.0/dist/collection.js"></script>
<script>
  const buttons = [...document.querySelectorAll('#finds button')]
  const album = Playroom.collection(buttons.map(b => b.value), {
    key: 'nature-club.finds',
    total: document.getElementById('count'),
    unit: 'favorites',
    notice: document.getElementById('memory')
  })
  for (const button of buttons) {
    button.setAttribute('aria-label', button.textContent)
    button.dataset.off = '☆ ' + button.textContent
    button.dataset.on = '★ ' + button.textContent
    album.mark(button, button.value)
    button.onclick = () => {
      album.toggle(button.value)
      album.mark(button, button.value)
    }
  }
</script>
```

For Tailwind, import `playroom-theme/collection.css` after `playroom-theme`. Add `playroom-theme/materials.css` for all ten finishes or import an individual file such as `playroom-theme/materials/foil.css`. Load `dist/collection.js` as a browser script or use `require('playroom-theme/collection.js')`. The helper reads storage only when given a key.

### Collection styles

| Classes | How to use them |
| --- | --- |
| `pr-collectible` | Frame an image and label. Choose `data-variant="trading"`, `sticker`, `specimen`, `portrait` or `listing`. Use `data-state` for `new`, `owned`, `missing`, `locked` or `selected`. Give each state visible text and use native `disabled` or `aria-pressed` for interactive states. |
| `pr-binder`, `pr-slot` | Use auto-fitting pockets or set columns with Tailwind. Give each missing item a labeled slot. The existing `pr-collection` remains a plain layout. |
| `pr-catalog`, `pr-filter-bar` | Arrange items beside labeled search and filter controls. Choose `data-layout="stack"` for a filter sidebar. A catalog with `data-layout="strip"` shows picture buttons in a row. Set `--pr-columns` and `--pr-narrow-columns` to override eight and four columns. |
| `pr-inspector` | Pair a picker with a preview. Choose `data-layout="split"` for flexible panes or `rail` for a picture, description and controls. |
| `pr-profile`, `pr-stat`, `pr-favorite` | Group a portrait and status rows. Give a star button a stable accessible name and set `aria-pressed`. Use `data-position="corner"` inside a positioned parent. |
| `pr-award`, `pr-badge`, `pr-ribbon` | Frame an achievement, medal and caption. Set `data-rarity="gold"`, `silver` or `bronze` on a badge or card. Pair the certificate with the [print recipe](#print-and-png-recipes). |

Inside a `data-playroom` scope, use `data-material` with `foil`, `plastic`, `cork`, `notebook`, `wood` or `sticker`. Each finish has its own stylesheet. Keep custom artwork in the site using the library.

### Collection helpers

- **Collect.** `Playroom.collection(ids, options)` expects distinct nonempty strings or safe integers. Keep IDs stable across sorting. Use `add(id)`, `remove(id)`, `toggle(id)` and `has(id)`. Writes return true when membership changes. `items` and `missing` return snapshots. `size` gives the current count. The optional `change(id, on)` callback runs once per change. `mark(button, id)` reflects membership through `aria-pressed` and optional `data-on` and `data-off` text.
- **Restore.** Choose `owned` to share a validated ID array by reference, for example `owned: slot.data.cards, change: slot.save` with [save slots](#activity-paths-and-saved-progress). Call `refresh()` after an external reset to repaint the total and rewards. Choose `initial` instead to copy an older list and ignore duplicates or unknown IDs. A separate `key` stores a standalone array of IDs. Pass a hidden `notice` element for unreadable or unavailable storage.
- **Unlock.** Pass `rewards` as a container. Inside it, `<button data-unlock="0" disabled>` unlocks on collection of the first ID in the original list. Use `data-unlock="*"` for the full set. A nested `<span data-status="Download">` reads “Locked” until available. The site decides when to grant items and what the reward does.
- **Browse.** `Playroom.catalog(items, options)` takes records with scalar or array fields. Supply `search`, `sort`, a `filters` map of field names to controls, `total`, `empty` and `list` as needed. Pass a `template` with one root and `data-field` children for plain text. Add `render(item, node)` for custom controls, or omit the template and return a node from `render(item)`. Call `update()` to start. It returns matches, preserves source order by default and accepts overrides such as `{ query: 'fox', where: { home: 'Woods' }, order: 'name' }`. Use `-date` for descending ISO dates. Supply `saved` as a collection and `onlySaved: true` to `update` for favorites. The `only` callback can supply this flag on control changes. Optional `params` accepts URLSearchParams. `reset()` restores defaults and `destroy()` removes the listeners.
- **Inspect.** `Playroom.inspector(source, options)` uses a fixed set of buttons or a native select. Pass `title`, `position`, `previous`, `next`, `initial` (zero-based), `wrap` and `details` such as `{ fact: paragraph }` for `data-fact`. The optional `preview` uses a button’s first child, either an image with `data-alt` on its button or a decorative element without IDs or controls. Use `change(index, item)` for custom details. `select(index)` updates the view. Set `listen: false` when a path already owns the buttons. `destroy()` detaches the listeners.


## v0.5.0 · Pick up where you left off

Give visitors a first step, a record of what they finished and a way back in. Follow a trail in the [workshop](https://dills122.github.io/playroom/#components), [try all three activity paths](https://dills122.github.io/playroom/gallery/#?component=path) or [compare the six rebuilds](https://dills122.github.io/playroom/docs/v0.5/). Use the new modules independently. Existing imports still work.

- [Activity paths and saved progress](#activity-paths-and-saved-progress) use native buttons and an optional local save slot.
- [Linked views](#linked-views) pair a navigation bar with bookmarkable sections.
- [Print and PNG recipes](#print-and-png-recipes) let visitors take home something they made.

## Scenes and reactions in v0.4.0

Turn a picture into a map, give a guide a voice and show what someone has collected. Try the [32 workshop examples](https://dills122.github.io/playroom/#components) or jump to [the scene and motion guide](#scenes-and-reactions). The new styles and JavaScript are optional.

| [Maplewood Elementary](https://dills122.github.io/playroom/adventures/maplewood/) | [Professor Puddle’s Discovery Lab](https://dills122.github.io/playroom/adventures/lab/) | [Pocket Planet](https://dills122.github.io/playroom/adventures/planet/) |
| --- | --- | --- |
| ![School cutaway and four signposts](https://dills122.github.io/playroom/docs/v0.4/maplewood.webp) | ![A newt and the water tank](https://dills122.github.io/playroom/docs/v0.4/lab.webp) | ![Wishflower Isle and the charm bag](https://dills122.github.io/playroom/docs/v0.4/planet.webp) |
| Visit four rooms and solve puzzles. | Test three objects in water and near a magnet. | Solve symbol patterns to wake the wish flower. |

[Compare the six rebuilt sites on desktop and phone](https://dills122.github.io/playroom/docs/v0.4/). Each uses less custom CSS and JavaScript. Across the six pages, minified CSS fell **26.3%** and minified JS fell **9.6%**. The shared code brings the combined download up **2,648 bytes gzipped**. [Reproduce the comparison](#measure-the-rebuilds).

![Workshop with an illustrated map, accessible signposts and a copyable example](https://dills122.github.io/playroom/docs/components.png)

## Activity paths and saved progress

Use the theme with `@import "playroom-theme/path.css";` after the base imports. In plain HTML, link `dist/path.css` after `dist/playroom.css`. This example loads the optional browser helper from jsDelivr. For an offline page, substitute `dist/progress.js`. A CommonJS consumer can use `const { path, saveSlot, pages, indices } = require("playroom-theme/progress.js")`.

```html
<section data-playroom="garden" class="pr-window">
  <h2 class="pr-window-title">Trail passport <span id="total" role="status"></span></h2>
  <div class="pr-window-body pr-stack">
    <div class="pr-path" role="group" aria-label="Trail stops" id="trail">
      <button type="button">Dock</button>
      <button type="button">Woods</button>
      <button type="button">Camp</button>
    </div>
    <p class="pr-notice" role="status" hidden id="warning"></p>
    <button class="pr-button" type="button" id="reset">Start over</button>
  </div>
</section>
<script src="https://cdn.jsdelivr.net/npm/playroom-theme@0.14.0/dist/progress.js"></script>
<script>
  const get = id => document.getElementById(id)
  const slot = Playroom.saveSlot("camp.trail", { stops: [] }, {
    notice: get("warning"),
    validate: data => Playroom.indices(data.stops, 3)
  })
  const trail = Playroom.path(get("trail"), {
    total: get("total"),
    done: slot.data.stops,
    ordered: true,
    onSelect(i) {
      if (trail.complete(i)) slot.save()
      if (trail.next >= 0) trail.select(trail.next)
    }
  })
  get("reset").onclick = () => {
    slot.reset()
    trail.reset()
    get("trail").firstElementChild.focus()
  }
</script>
```

### Use the controls separately

- **Style only.** Place `pr-path` on a group of buttons. Use `aria-current="step"`, `data-earned` and native `disabled` for the current, completed and unavailable stops. Provide accessible names and include completion in the text alternative. Set `data-variant="dots"` for numbered checks or `data-variant="pictures"` for thumbnail buttons. Give a picture button a name even when the image is decorative.
- **Mount a path.** `Playroom.path(root, options)` uses the existing buttons. Supply a nonempty `labels` array to replace them with newly created buttons. The optional `done` array holds distinct zero-based indices in completion order. Keep stop order stable across visits. Supply `total` and `unit` for a counter or `progress` for a native progress element. By default all stops are open. With `ordered: true` only completed stops and the first unfinished stop are available.
- **Choose the rules.** Clicks update `current` and call `onSelect(index)`. `select(index)` changes the current stop silently. `complete(index)` defaults to the current stop and returns true only for newly credited work. `next` finds the next available unfinished stop, wrapping around, or returns −1. `reset()` empties the same array and redraws the path. `destroy()` detaches the click listener. See [Maplewood](https://dills122.github.io/playroom/adventures/maplewood/) for credit after a correct answer and [Discovery Lab](https://dills122.github.io/playroom/adventures/lab/) for progress without persistence.
- **Store a small record.** `Playroom.saveSlot(key, initial, options)` takes a JSON object and an exact, site-specific key. `data` starts with a fresh copy of the defaults, including missing fields from older saves. Unknown top-level fields are discarded. Use `validate(record)` for nested structure, version and value checks. `Playroom.indices(array, size)` checks distinct integer positions within a list. Change `data` and call `save()` explicitly. `reset()` restores defaults and removes just this key. Both methods report success as a boolean. `restored` indicates whether a save loaded at startup.
- **Be honest about storage.** `status` is `empty`, `saved`, `invalid` or `memory`. A malformed save falls back to defaults without overwriting the stored record on read. A storage failure leaves the activity usable in memory. Supply a `notice` element for a visible message. Storage defaults to localStorage. Pass `storage: sessionStorage` for a tab or leave out the helper entirely for a single visit. Avoid storing personal details or free-form notes on shared devices.

## Linked views

Make ordinary links to visible, named sections first. Load `dist/progress.js` once. When the helper runs it shows the current view and keeps `aria-current` on the matching link in `.pr-nav`. With JavaScript disabled all sections remain readable.

```html
<main data-playroom="arcade" id="club">
  <nav class="pr-nav" aria-label="Club">
    <a href="#news">News</a>
    <a href="#binder">My binder</a>
  </nav>
  <section id="news" data-page="news"><h2>News</h2></section>
  <section id="binder" data-page="binder"><h2>My binder</h2></section>
</main>
<script>
  const disconnect = Playroom.pages(document.getElementById("club"))
</script>
```

A missing or unknown view falls back to the first section. Fragment changes, including Back and Forward, move focus to the new heading or section. Give each section a heading. The URL belongs to the browser, so use one view controller per set of fragments. Pass `{ resolve(hash), change(name, hash, panel) }` as optional callbacks. `resolve` maps the fragment without its leading hash to a page name. `change` runs initially and after navigation. Call `disconnect()` to remove the listener and restore the original visibility and link states. [Recess Rush](https://dills122.github.io/playroom/web/rush/#game2) maps six game links to one play area.

## Print and PNG recipes

**Print a finished page.** Keep the printable content together in a direct child of the body. [Postcard Club](https://dills122.github.io/playroom/examples/post/) and [Paper Parade](https://dills122.github.io/playroom/examples/club/) open the browser print dialog, where visitors can choose a printer or save a PDF.

```html
<article id="keepsake" data-playroom="shelf" class="pr-card">
  <h1 class="pr-heading">Lantern Lake trail pass</h1>
  <p>Dock · Woods · Camp</p>
</article>
<button type="button" class="pr-button" id="printPass">Print my pass</button>
<style>
  @media print {
    body > :not(#keepsake) { display: none }
    #keepsake { box-shadow: none; break-inside: avoid }
  }
</style>
<script>
  document.getElementById("printPass").onclick = () => window.print()
</script>
```

**Download a canvas.** Use your own same-origin artwork. Set intrinsic canvas dimensions for the output size and CSS dimensions for the preview. Call this from a button after the image has loaded and the drawing is complete, as in [BuddyBits](https://dills122.github.io/playroom/web/buddy/) and [Patchwork Studio](https://dills122.github.io/playroom/examples/quilt/).

```js
function downloadPNG(canvas, filename) {
  const link = document.createElement("a")
  link.download = filename + ".png"
  link.href = canvas.toDataURL("image/png")
  link.click()
}
document.getElementById("saveIcon").onclick = () =>
  downloadPNG(document.getElementById("design"), "buddy-icon")
```

## Take a look

Start in the [Demo Gallery](https://dills122.github.io/playroom/gallery/). Search by name, subject or class such as `pr-swatch`. Filter by collection, activity, palette and component. Select a screenshot for a working preview, switch between 375px and 1180px without losing the current activity, or choose **Open site**. Stars stay in this browser where local storage is available. A link such as [all scenes](https://dills122.github.io/playroom/gallery/#?component=scene) opens a filtered collection.

[![Playroom Demo Gallery with search, example previews and saved stars](https://dills122.github.io/playroom/docs/gallery.png)](https://dills122.github.io/playroom/gallery/)

- **[ClickZip!](https://dills122.github.io/playroom/web/)** links seven original kids’ websites set in 2000 through 2006. Visit a six-game arcade, a virtual pet island, a cartoon channel and more. [Read the web ring design notes](https://github.com/dills122/playroom/blob/main/web/README.md).
- **[The activity shelf](https://dills122.github.io/playroom/examples/)** includes 15 hands-on websites for learning and family activities. [Browse source by pattern and read the field notes](https://github.com/dills122/playroom/blob/main/examples/README.md).
- **[Theme workshop](https://dills122.github.io/playroom/)** lets you try the settings, copy layout recipes and components, and export your theme as HTML and CSS.
- **[Story Spinner](https://dills122.github.io/playroom/example.html)** fits a whole example in one HTML file. Spin three clues, change themes and write an opening line. Your draft lasts until you reload or close the page.

| [Tidepool Detectives](https://dills122.github.io/playroom/examples/tidepool/) | [Patchwork Studio](https://dills122.github.io/playroom/examples/quilt/) | [Lantern Lake](https://dills122.github.io/playroom/examples/camp/) |
| --- | --- | --- |
| ![Field guide](https://dills122.github.io/playroom/examples/previews/tidepool.webp) | ![Quilt editor](https://dills122.github.io/playroom/examples/previews/quilt.webp) | ![Packing checklist](https://dills122.github.io/playroom/examples/previews/camp.webp) |

## Design research

The [Docs Field Guide](https://dills122.github.io/playroom/docs/research/docs-field-guide/) compares twelve design systems and tools, records the v0.9 workshop audit and explains the three pilots. Its measurements describe the original v0.9.0 release.

Open the [Kids’ Web Atlas](https://dills122.github.io/playroom/docs/research/kids-web-atlas/) for 50 sites from 1999–2007 or [The CD-ROM Shelf](https://dills122.github.io/playroom/docs/research/cd-rom-shelf/) for 24 games and creative tools. Both guides work locally after cloning or extracting the repository. The [research notes](https://github.com/dills122/playroom/blob/main/docs/research/README.md) pair the references with Playroom examples. External screenshots and archives require a connection.

## Work on Playroom

Use Node.js 22 and npm. From the repository root, run

```sh
npm ci
npm run build
npm test
npm run test:package
npm run test:types
npx playwright install chromium firefox webkit
npm run test:browser
npm run test:engines
npm run test:pages
```

GitHub Pages serves the root of `main` with `.nojekyll`. Edit the [workshop template](https://github.com/dills122/playroom/blob/main/showcase/index.html) or [theme source](https://github.com/dills122/playroom/tree/main/src/) and run `npm run build`. Commit the regenerated `index.html` and `dist/` files alongside source changes. The Pages test runs under a local `/playroom/` prefix. After a deployment, `npm run test:pages -- --live` checks the public site. The [CI workflow](https://github.com/dills122/playroom/blob/main/.github/workflows/checks.yml) checks for drift, tests the theme helper and package contents, then runs the demos in Chromium. A second job checks key layout, editor and interaction flows in Firefox and WebKit. Chromium also compares fixed scenes with stored visual references. Browser tests cover five viewport widths from 320 to 1180 pixels, common WCAG A and AA issues with axe-core, and one or more tasks on each site. Automated checks only cover part of accessibility testing.

The npm package includes the CSS sources, standalone build, fonts, optional helpers and Story Spinner. The workshop, gallery, wireframes, research, illustrated demos and tests stay in the repository. Run `npm run test:package` to install the tarball in a temporary project and compile a consumer stylesheet. See the [changelog](https://github.com/dills122/playroom/blob/main/CHANGELOG.md) and [release instructions](https://github.com/dills122/playroom/blob/main/RELEASING.md).

To add a reference page, edit [library.js](https://github.com/dills122/playroom/blob/main/docs/components/library.js). Declare the usage note, keyboard check, file dependencies and markup together. The workshop and guide share [recipes.js](https://github.com/dills122/playroom/blob/main/showcase/recipes.js) and [basics.js](https://github.com/dills122/playroom/blob/main/showcase/basics.js). Run `npm run build` to regenerate the search index, demo links and offline bundles. Use `npm run test:reference` to check both viewport sizes, shared links and downloaded projects.

When adding a demo, update [gallery/catalog.js](https://github.com/dills122/playroom/blob/main/gallery/catalog.js). Run `npm run gallery:previews` with Chromium and the `cwebp` command installed to refresh the screenshots. The browser suite checks the links, component index, filters and live previews.

## Start in plain HTML

Keep `dist/` and `fonts/` together. Link `dist/playroom.css` and put `data-playroom="shelf"` on the body or a section. This offline build includes Tailwind Preflight (a global reset), core Playroom components and the utilities used in the examples plus a starter set in `src/standalone.css`. For different utility classes or an existing Tailwind project, use the source entry below.

```html
<link rel="stylesheet" href="dist/playroom.css">
<main data-playroom="shelf" class="pr-container pr-sidebar gap-6 p-6">
  <article class="pr-card pr-stack items-start">
    <span class="pr-chip" data-tone="mint">Writing club</span>
    <h1 class="pr-heading">Story Spinner</h1>
    <a class="pr-button" href="example.html">Play a round</a>
  </article>
  <aside data-playroom="garden" class="pr-panel">
    <p class="pr-label">Bonus challenge</p>
    <p class="text-pr-ink font-bold">Give the villain an unusual hobby.</p>
  </aside>
</main>
```

## Use in a Tailwind 4 project

Use Tailwind CSS 4.1 or later in the 4.x series. To try a local checkout in a neighboring project, substitute `npm install ../playroom` for the registry install.

```sh
npm install playroom-theme
```

In your CSS entry, import Playroom after Tailwind. Your usual Tailwind build generates the utilities in your templates. The package entry adds the fonts, scoped tokens, components and layout primitives. It has no JavaScript dependency and adds no second reset.

```css
@import "tailwindcss";
@import "playroom-theme";
```

Asset-aware bundlers can resolve the font files during bundling. **The bare Tailwind CLI keeps the relative URLs.** If you emit `dist/app.css`, copy the package's `fonts/` directory beside `dist/` so `../fonts/` resolves relative to the served CSS. Preserve the font notices. Use only one of the compiled and source entries on a page.

Add further HTML paths to the `@source` list in `src/standalone.css` for a custom offline build. Use complete utility names in markup so Tailwind can discover them.

## Choose a palette and settings

Use a single `data-playroom` scope on the body or a wrapper. Omitting a setting gives the first option in its row. The original defaults still work. A nested scope resets the palette and all five settings. These attributes go on the same element.

| Attribute | Options | What changes |
| --- | --- | --- |
| `data-playroom` | `shelf`, `arcade`, `garden`, `bubblegum`, `electric`, `cosmic` | Palette, canvas and text |
| `data-density` | `comfortable`, `compact`, `spacious` | Gaps, padding, type sizes and control minimums of 44, 34 and 52px at a 16px root. Compact uses 44px on coarse pointers. |
| `data-shape` | `pill`, `square`, `soft`, `rounded` | Card and control corners |
| `data-surface` | `plastic`, `paper`, `glossy`, `beveled`, `metallic` | Fill and inset highlights on cards, panels and buttons |
| `data-typography` | `playful`, `classic-web`, `pixel` | Nunito with Fredoka, Verdana with Fredoka, or Nunito with Pixelify Sans |
| `data-depth` | `raised`, `flat`, `chunky` | 4, 0 or 7px lift and press distance |

```html
<main data-playroom="electric" data-density="compact" data-shape="soft"
      data-typography="classic-web" data-surface="glossy" class="pr-container pr-stack">
  <h1 class="pr-heading">Arcade</h1>
  <nav class="pr-cluster">
    <a class="pr-button" href="#games">Browse games</a>
    <a class="pr-button" data-tone="secondary" href="#favorites">My favorites</a>
  </nav>
</main>
```

### Colors and tokens

The original palette variables still drive the new roles. For example, `--pr-primary` defaults to `var(--pr-gold)`. Set a palette color on the scope where this alias resolves. For local changes on a descendant, set the **role** there, such as `--pr-primary`. If migrating component overrides on descendants from v0.1, check these mappings. Keep the original color names in illustrations or other uses where the specific hue matters.

| Role names after `--pr-` | Default palette colors | Tailwind examples |
| --- | --- | --- |
| primary, on-primary | gold, brown | `bg-pr-primary text-pr-on-primary` |
| secondary, on-secondary | blue, paper | `bg-pr-secondary text-pr-on-secondary` |
| accent | mint | `bg-pr-accent` |
| surface, surface-raised, surface-inset | paper, cream, paper | `bg-pr-surface-raised` |
| border, text, text-muted | edge, ink, muted | `border-pr-border text-pr-text-muted` |
| success, warning, danger | dark green, amber, red | `text-pr-success` |

Override individual tokens on a scope or descendant. An unlayered rule after the imports wins. Give dimensions a unit, including zero. Keep a distinct rim and good text contrast when changing colors.

```css
#workbench {
  --pr-gold: #ffd678;
  --pr-radius: 24px;
  --pr-button-radius: 12px;
  --pr-depth: 5px;
  --pr-stroke: 3px;
}
```

| Token names after `--pr-` | Role | Tailwind examples |
| --- | --- | --- |
| canvas, paper, cream, edge | Page, card, panel and paper outline | `bg-pr-paper border-pr-edge` |
| ink, muted, navy, brown | Body, metadata, headings and control outlines | `text-pr-navy` |
| blue, gold, focus | Banner, primary action and keyboard ring | `bg-pr-blue text-pr-gold` |
| rose, sky, mint | Pastel labels and callouts | `bg-pr-mint` |
| body, display | Nunito 400/700 and Fredoka 700 | `font-pr-display font-bold` |
| radius, button-radius | Card and button corners | `rounded-pr rounded-pr-button` |
| depth, stroke | Vertical lift and border thickness | `shadow-pr` uses depth and border |

The original color names remain available across palettes. For example, `--pr-blue` is teal in Garden. The mappings in `src/index.css` use `@theme inline`, so a generated utility reads the nearest token at the point of use. To add a palette, define only its differences under your own selector, such as `[data-playroom="sunset"]`.

## Layout primitives

Use these classes inside a Playroom scope. They have no visual treatment of their own. Layer a `pr-card` or `pr-panel` on top when needed. Tailwind utilities override the component layer, so you can adjust gaps, alignment and column counts directly on the element.

| Class | Layout | Sizing |
| --- | --- | --- |
| `pr-container` | Centered, fluid wrapper | `--pr-container-width` defaults to 68rem |
| `pr-stack` | Vertical flex group | `--pr-gap` |
| `pr-cluster` | Wrapping row, centered vertically | `--pr-cluster-gap` |
| `pr-sidebar` | Main content first, then a rail. Use `data-side="start"` for a leading rail on wide screens. | `--pr-sidebar-width` defaults to 12rem |
| `pr-workspace` | Tools first, then a flexible work area | `--pr-tool-width` defaults to 21rem |
| `pr-collection` | Auto-fitting grid | `--pr-item-min` defaults to 12rem. Override with `grid-cols-*` for an exact count. |

Sidebars and workspaces expect two direct children. They wrap in source order when the space available to the parent drops below the two preferred widths plus a gap. Both use `--pr-content-min` (27rem) for the flexible child. Set sizing variables on the layout or an ancestor. Use `gap-pr-gap`, `p-pr-pad` and `min-h-pr-control` to match the density elsewhere.

```html
<section class="pr-workspace">
  <div class="pr-panel pr-stack">
    <h2 class="pr-heading">Tools</h2>
    <label class="pr-choice"><input type="checkbox"> Mirror</label>
  </div>
  <div class="pr-collection grid-cols-2 md:grid-cols-3">
    <article class="pr-card">First patch</article>
    <article class="pr-card">Second patch</article>
  </div>
</section>
```

See [the portal](https://dills122.github.io/playroom/web/rush/), [the island](https://dills122.github.io/playroom/web/isles/) and [the quilt workspace](https://dills122.github.io/playroom/examples/quilt/) for complete examples.

## Component guide

### Scenes and reactions

For Tailwind 4, add either or both optional styles after Playroom. Use `require("playroom-theme/playroom.js")` for the helper in CommonJS. The browser build exposes `Playroom`. It is independent of `PlayroomTheme`, which still handles palette settings and export.

```css
@import "tailwindcss";
@import "playroom-theme";
@import "playroom-theme/scene.css";
@import "playroom-theme/reactions.css";
```

For a plain HTML page, use a direct image child and ordinary links or buttons. The same controls form a list below the illustration in containers narrower than 28rem, without JavaScript or if the image fails. Keep each label short, set its center in percentages and test for overlap at the smallest mapped width. Only mark the scene ready after the artwork loads.

```html
<link rel="stylesheet" href="dist/playroom.css">
<link rel="stylesheet" href="dist/scene.css">
<link rel="stylesheet" href="dist/reactions.css">
<nav data-playroom="shelf" id="map" class="pr-scene" aria-label="School">
  <img src="school.webp" alt="Classrooms above the library">
  <a class="pr-button pr-hotspot pr-signpost" data-attention
     style="--pr-x:30%;--pr-y:80%" href="library.html">Library</a>
</nav>
<script src="dist/playroom.js"></script>
<script>Playroom.scene(document.getElementById('map'))</script>
```

| Pattern | Recipe |
| --- | --- |
| Guide | Pair `pr-character` with a portrait and `pr-speech`. Choose `data-side="left"`, `right` or `top` on the wrapper and `data-kind="thought"` on the bubble for a thought. Size a portrait with `--pr-portrait`. Add `pr-notice` and `data-tone="guide"` for a framed version. |
| Collecting | Use `pr-counter` for a total and a `pr-meter` row of `pr-stamp` marks. Mark collected items with `data-earned` and a text equivalent. Add `pr-meter` to a native `pr-progress` and set `--pr-segments` to match its maximum for a segmented bar. |
| Feedback | Add `pr-reward` to a `pr-notice` with a short success message. Announce changes using a persistent `role="status"` region. |
| Illustrated navigation | Combine `pr-button pr-signpost` with a short label. Use `pr-spotlight` on a two-child feature and `pr-spotlight-title` on its heading. Set `--pr-art-width` or `--pr-spotlight-color` to change its proportions or background. |
| Board | Use `pr-board` around direct button children, set each `--pr-swatch`, and choose columns with Tailwind Grid. Provide a name for each cell. |

Set `data-reaction` to `bounce`, `wiggle`, `pop`, `shake`, `float`, `sparkle` or `stamp` for a single CSS animation. Use `data-attention` for a pop on hover or keyboard focus. Customize `--pr-duration`, `--pr-ease` and `--pr-lift`. All reactions respect reduced motion. Keep the result visible in text.

| Optional Playroom method | Behavior |
| --- | --- |
| `scene(root)` | Watches the direct image child, toggles `data-ready` and returns a cleanup function. |
| `react(element, name)` | Replays a reaction, including repeated plays of the same one. |
| `buttons(root, labels, activate, classes)` | Appends native buttons and returns the array. The callback receives the zero-based index and button. Classes default to `pr-button`. |
| `picker(root, initial, change)` | Synchronizes `aria-pressed` for a fixed group of buttons. Pass an index or null. The callback receives the index and button. The returned function updates selection silently. |
| `grid(root, columns)` | Creates one Tab stop and arrow navigation for a fixed group of enabled buttons. Mount once after creating the buttons. |
| `on(root, key, activate)` | Delegates clicks to descendants carrying `data-{key}`. Calls the handler with the string value and element. Returns an unsubscribe function. |
| `stamps(root, labels, earned)` | Replaces the stamp row. Pass an array of earned indices. The application owns storage and the meaning of progress. |

### New in v0.3

All eight components are CSS classes on ordinary elements. Use them inside a scope with `data-playroom`. The [workshop](https://dills122.github.io/playroom/#components) includes interactive variants, source and copy buttons.

| Class | Markup and options | In use |
| --- | --- | --- |
| `pr-window` | Pair `pr-window-title` with `pr-window-body` or an unpadded list. Choose `data-variant="classic"` (default), `inset`, `floating` or `frameless`. | [ClickZip!](https://dills122.github.io/playroom/web/) |
| `pr-section-title` | Use on a heading of the appropriate level. Choose `data-tone="secondary"` (default), `accent` or `primary`. | [Sprout Isles](https://dills122.github.io/playroom/web/isles/) |
| `pr-nav` | A wrapping row of direct links and buttons. Set `aria-current="page"` on the current link or `aria-pressed` on toggle buttons. The host owns routing. | [Recess Rush](https://dills122.github.io/playroom/web/rush/) |
| `pr-tile` | An image or SVG followed by content. Use `data-layout="vertical"` (default), `horizontal` or `icon`. Wrap horizontal copy in one child. Choose an anchor, a button or a static container. | [ZapTV](https://dills122.github.io/playroom/web/zap/) |
| `pr-list-item` | A compact row with an optional direct image, label and trailing content. Use an anchor or button inside a list item for interactive rows. | [Recess Rush](https://dills122.github.io/playroom/web/rush/#scores) |
| `pr-swatch` | A named toggle button with a color or gradient in `--pr-swatch`, or an image child. Set `aria-pressed` when the selection changes. A check mark leaves the sample visible. | [Patchwork Studio](https://dills122.github.io/playroom/examples/quilt/), [BuddyBits](https://dills122.github.io/playroom/web/buddy/) |
| `pr-notice` | `data-tone` accepts `info` (default), `hint`, `success`, `warning` or `danger`. Use text to convey the message. Add `role="status"` when updates should be announced. | [Sprout Isles](https://dills122.github.io/playroom/web/isles/) |
| `pr-dialog` | A native `<dialog>` with a unique accessible name, optional `pr-dialog-header` and `pr-dialog-actions`. Open with `showModal()` and include a close button in a `method="dialog"` form. | [Pet parlor](https://dills122.github.io/playroom/web/isles/) |

```html
<section class="pr-window" data-variant="floating">
  <h2 class="pr-window-title">Club news <span class="pr-chip">Today</span></h2>
  <div class="pr-window-body pr-stack">
    <h3 class="pr-section-title" data-tone="accent">Meet at the lake</h3>
    <p class="pr-notice" data-tone="hint">Pack a pencil and a notebook.</p>
  </div>
</section>
```

Color overrides for titles use `--pr-title-bg` and `--pr-title-ink`. Use `--pr-nav-active` and `--pr-nav-ink` for active navigation colors. Use `--pr-dialog-width` for a custom dialog width. Set overrides on the component, keep focus visible and check text contrast.

### Use individual components

The standard `@import "playroom-theme"` includes all eight. In a Tailwind 4 project that only needs selected styles, start with Tailwind and the scoped tokens. Import local fonts if wanted and pick files by removing the `pr-` prefix from the class name.

```css
@import "tailwindcss";
@import "playroom-theme/tokens.css";
@import "playroom-theme/fonts.css";
@import "playroom-theme/window.css";
@import "playroom-theme/list-item.css";
```

Selective imports supply only those components. The full theme supplies page defaults, base controls and Playroom-specific Tailwind utilities. Add `playroom-theme/layouts.css` for the six layout primitives. The CSS needs no JavaScript runtime. Dialog triggers, selection logic and changes to ARIA state belong to the page.

### Basic components

| Class | Usage |
| --- | --- |
| `pr-banner` | Full-bleed gradient header with bottom stripe. Add padding using utilities. |
| `pr-display` | Large outlined title. Place over the dark banner for contrast. |
| `pr-heading` | Section heading on paper. Override size with a utility like `text-2xl`. |
| `pr-label` | Small uppercase caption, inherits text color. |
| `pr-card`, `pr-panel` | Paper surface or raised toolbox. Both start at 1.25rem padding in comfortable mode. |
| `pr-chip` | Static tag. Use gold by default or set `data-tone` to `mint`, `sky` or `rose`. |
| `pr-button` | Primary action by default. Use `data-tone="paper"` or `data-tone="secondary"`. The original `blue` alias still works. Use a button for an action and an anchor for navigation. |
| `pr-input` | Labeled text field, textarea or native select. |
| `pr-choice` | A wrapping label with a direct checkbox or radio child. Use a fieldset and legend for a group. |
| `pr-range` | Native slider. Pair it with a label and an output for the current value. |
| `pr-progress` | Native progress element for known amounts of work. Include a label, `value`, `max` and a visible summary. |

For a custom layout, try `flex flex-wrap items-center gap-3` on a toolbar and `grid gap-5 sm:grid-cols-2 lg:grid-cols-3` on a collection. Give raised controls space for the shadow and keyboard ring. Keep the display face for short text, place supporting copy on a quiet surface, and use one strong action per group.

Use native `disabled` for unavailable controls. The `aria-disabled` style alone cannot suppress events. Toggle buttons need a stable accessible label and application code to update `aria-pressed`. The CSS handles pressed appearance, focus rings, forced colors and reduced motion.

## Optional browser helper

Load `theme.js` with a regular script tag for the `PlayroomTheme` global, or use `require("playroom-theme/theme.js")` in a CommonJS project. The helper has no dependencies. Run the following after your themed element and stylesheet have loaded.

```js
const panel = document.querySelector("[data-playroom]")
PlayroomTheme.apply(panel, "garden", { gold: "#ffda83", depth: "5px" })
PlayroomTheme.configure(panel, { density: "compact", surface: "glossy" })
const attributes = PlayroomTheme.attributes(panel)
const tokens = PlayroomTheme.read(panel)
const stylesheet = PlayroomTheme.css(panel, "lemon")
```

`configure` validates all supplied settings together. It leaves other settings in place. `attributes` returns the palette and nondefault settings for the HTML scope. The exported CSS is a snapshot of resolved palette colors, roles and dimensions. For this example, paste it after the imports and change the palette name in the copied attributes to `lemon`. Keep the other attributes to preserve the settings. The workshop uses the current palette name for both exports.

`PlayroomTheme.presets`, `.axes`, `.colors`, `.roles` and `.dimensions` describe the available choices. `apply` replaces these inline overrides on the given scope each time. It accepts 3- or 6-digit hex colors and nonnegative dimensions in px, em or rem. For other CSS values, use the stylesheet directly.

## Measure the rebuilds

[Compare the six Time Capsule sites and gallery](https://dills122.github.io/playroom/docs/v0.11/#comparison) at desktop, portrait phone and short landscape sizes. Run `npm run measure` with baseline commit `a33e698` available locally. Use `npm run compare` to refresh the [measurements](https://dills122.github.io/playroom/docs/v0.11/measurements.json) and tour after building.

| Across the seven pages | Before | After | Change |
| --- | ---: | ---: | ---: |
| CSS declarations | 256 | 233 | −9.0% |
| Minified custom CSS | 7,510 B | 6,802 B | −9.4% |
| Minified custom JavaScript | 7,975 B | 7,777 B | −2.5% |
| Gzip HTML and linked code, shared files counted once | 61,973 B | 65,260 B | +3,287 B |

Camp Firefly saved the most custom JavaScript. Four pages needed some extra JavaScript for their layout settings. The transfer total includes the engine and the expanded gallery catalog. It excludes the three new activities, artwork, fonts and editors. Images show the layout changes separately from the byte counts.

Use `npm run measure -- --v09` for the [v0.9 group](https://dills122.github.io/playroom/docs/v0.9/) and [original totals](https://dills122.github.io/playroom/docs/v0.9/measurements.json).

Use `npm run measure -- --v08` for the prior group against `75bf459`. The [v0.8 comparison](https://dills122.github.io/playroom/docs/v0.8/) covers Saturday Morning TV, Wonder Workshop, Moonbeam, Pocket Planet, Maplewood, Sprout Isles and the gallery. Custom CSS fell from 16,942 to 14,012 bytes and JavaScript from 19,246 to 18,362. Compressed HTML and code grew from 65,998 to 71,932 bytes with shared resources counted once. The 15 new demos are outside the comparison. The gallery includes their catalog entries. [Inspect the raw data](https://dills122.github.io/playroom/docs/v0.8/measurements.json).

### Previous comparison

Use `npm run measure -- --v07` to measure the previous group against v0.6.0. The [v0.7 comparison](https://dills122.github.io/playroom/docs/v0.7/) shows matching desktop and phone screenshots, interactive demos and the [raw measurements](https://dills122.github.io/playroom/docs/v0.7/measurements.json). The three new adventures are outside the seven-page sample.

| Website | Declarations | CSS bytes | JS bytes | Cold gzip bytes |
| --- | ---: | ---: | ---: | ---: |
| [Recess Rush](https://dills122.github.io/playroom/web/rush/) | 17 → 17 | 709 → 709 | 6,256 → 6,021 | 28,044 → 30,393 |
| [ZapTV](https://dills122.github.io/playroom/web/zap/) | 30 → 24 | 1,011 → 766 | 2,617 → 1,431 | 20,554 → 22,729 |
| [Lantern Library](https://dills122.github.io/playroom/examples/library/) | 20 → 9 | 647 → 272 | 2,047 → 548 | 14,928 → 17,051 |
| [Discovery Lab](https://dills122.github.io/playroom/adventures/lab/) | 59 → 33 | 2,093 → 1,355 | 2,399 → 2,304 | 21,039 → 22,894 |
| [Pocket Planet](https://dills122.github.io/playroom/adventures/planet/) | 114 → 64 | 2,828 → 1,804 | 2,656 → 2,490 | 19,617 → 21,512 |
| [Word Express](https://dills122.github.io/playroom/examples/train/) | 32 → 21 | 956 → 638 | 1,341 → 1,357 | 14,496 → 17,240 |
| [Demo Gallery](https://dills122.github.io/playroom/gallery/) | 152 → 120 | 4,113 → 3,395 | 3,645 → 3,316 | 27,017 → 29,793 |
| **Total** | **424 → 288** | **12,357 → 8,939** | **20,961 → 17,467** | **145,695 → 161,612** |

Lightning CSS minifies page styles, literal style attributes and gallery.css. esbuild minifies inline scripts and gallery.js. Custom CSS shrank **27.7%** and custom JavaScript **16.7%**. Roughly 2,324 of the 3,494 saved JavaScript bytes were story arrays moved into HTML. Replacing those arrays with empty arrays in the baseline gives a **6.3%** reduction. Shared scripts and catalog data bring total minified JavaScript from 39,255 to 40,585 bytes.

Cold gzip counts HTML and linked stylesheets and scripts once per site. With shared files counted just once across the group, the total grew from **58,751 to 62,102 bytes** (+3,351). This excludes fonts, artwork, the sticker atlas, HTTP headers and pages inside live previews. The two new stylesheets, combined Showtime script and four individual finishes weigh 5,552 bytes gzipped. Core CSS remains below 11 KiB gzip.

Earlier reports cover [v0.6](https://dills122.github.io/playroom/docs/v0.6/), [v0.5](https://dills122.github.io/playroom/docs/v0.5/) and [v0.4](https://dills122.github.io/playroom/docs/v0.4/). Pass `--v06`, `--v05` or `--v04` after `npm run measure --` to measure those groups against your current checkout.

## Files and attribution

- `src/tokens.css`, `src/layouts.css`, `src/components.css` and `src/fonts.css` are separate CSS entry points for selective use. Include the tokens when using components or layouts.
- Latin WOFF2 files from Fontsource retain the Fredoka, Nunito and Pixelify Sans projects' SIL Open Font License 1.1 notices in `fonts/`.
- Tailwind CSS is distributed under the MIT license included in `dist/Tailwind-LICENSE.txt`.
- Playroom’s original code, documentation text and example source are [MIT licensed](https://github.com/dills122/playroom/blob/main/LICENSE). Illustrations, characters, brand artwork and screenshots are excluded. See [asset rights and third-party notices](https://github.com/dills122/playroom/blob/main/ASSETS.md) before reusing demo content.
