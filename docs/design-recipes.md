# Playroom design recipes

[Back to Playroom](../README.md) · [Choose by goal](elements/index.html) · [Web Components](web-components.md) · [Component reference](theme-reference.md)

| I want to… | Open a recipe |
| --- | --- |
| Start a page | [Two-page starter](../starters/field-notes/index.html) · [Interactive guide](#interactive-component-guide) · [Fit and forms](#fit-screen-and-form-controls) |
| Browse, search or save | [Collections](#collections-and-favorites) · [Saved progress](#activity-paths-and-saved-progress) · [Data helpers](data-helpers.md) |
| Lay out artwork | [Wireframes](#wireframes) · [Art direction](#art-direction) · [Connected layouts](#connected-layouts) |
| Build a story or game | [Scenes](#scenes-and-reactions) · [Stage](#stage-and-playback) · [Living worlds](#living-worlds) |
| Move between pages or print | [Linked views](#linked-views) · [Print and PNG](#print-and-png-recipes) |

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

Read the [changelog](https://github.com/dills122/playroom/blob/main/CHANGELOG.md) for earlier releases or jump to the [layout primitives](theme-reference.md#layout-primitives), [component guide](theme-reference.md#component-guide) or [browser helper](theme-reference.md#optional-browser-helper).

## Fit screen and form controls

Try [Number Vortex](https://dills122.github.io/playroom/capsule/orbit/) or [Saturday Morning TV](https://dills122.github.io/playroom/adventures/saturday/). Use **Fit screen** in the footer to switch between one centered screen and natural page flow. In [Layout Lab](https://dills122.github.io/playroom/docs/research/layout-lab/), choose **Export**, select **Fit screen**, then vary both the width and the height. The exported HTML includes the fitting code.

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

## Collections and favorites

Make a field guide, a prize shelf or a catalog of favorites. Try the [32 workshop examples](https://dills122.github.io/playroom/#components) or [compare all seven rebuilds](https://dills122.github.io/playroom/docs/v0.6/). The collection styles, scripts and materials are optional. Existing imports and save keys still work.

| [Volt Vault](https://dills122.github.io/playroom/web/vault/#binder) | [Tidepool Detectives](https://dills122.github.io/playroom/examples/tidepool/) |
| --- | --- |
| ![Trading card binder with numbered missing slots](https://dills122.github.io/playroom/docs/v0.6/vault-after-1180.webp) | ![A specimen beside a lined field notebook](https://dills122.github.io/playroom/docs/v0.6/tidepool-after-1180.webp) |

### A shelf of favorites

Add the following to an empty page. Click either keepsake and reload. The labels, total and stars reflect the same collection. Remove `key` to keep choices for this visit only.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/playroom-theme@0.23.0/dist/playroom.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/playroom-theme@0.23.0/dist/collection.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/playroom-theme@0.23.0/dist/materials/wood.css">
<section class="pr-card pr-stack" data-playroom="garden">
  <h2 class="pr-heading">My finds</h2>
  <div class="pr-binder" data-material="wood" id="finds">
    <button type="button" class="pr-collectible" value="shell">Sea shell</button>
    <button type="button" class="pr-collectible" value="pearl">Moon pearl</button>
  </div>
  <output id="count"></output>
  <p role="status" id="memory" hidden>Storage unavailable. Stars last for this visit.</p>
</section>
<script src="https://cdn.jsdelivr.net/npm/playroom-theme@0.23.0/dist/collection.js"></script>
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
- **Search.** Straight and curly apostrophes and common accents are ignored in the query and records. Searching for `otter's cafe` finds “Otter’s Café”. Each word still needs to match.
- **Checkbox filters.** Give each checkbox a nonempty value matching the data, for example `<label class="pr-choice"><input id="mobile" type="checkbox" value="yes">Mobile</label>`. Pass `filters: { phone: document.getElementById('mobile') }`. Checking the box filters for `phone: 'yes'`. Clearing it removes that restriction. With `params`, an omitted key keeps the original state and `?phone=` turns off a checkbox that starts checked.
- **Inspect.** `Playroom.inspector(source, options)` uses a fixed set of buttons or a native select. Pass `title`, `position`, `previous`, `next`, `initial` (zero-based), `wrap` and `details` such as `{ fact: paragraph }` for `data-fact`. The optional `preview` uses a button’s first child, either an image with `data-alt` on its button or a decorative element without IDs or controls. Use `change(index, item)` for custom details. `select(index)` updates the view. Set `listen: false` when a path already owns the buttons. `destroy()` detaches the listeners.

## Returning visitors

Give visitors a first step, a record of what they finished and a way back in. Follow a trail in the [workshop](https://dills122.github.io/playroom/#components), [try all three activity paths](https://dills122.github.io/playroom/gallery/#?component=path) or [compare the six rebuilds](https://dills122.github.io/playroom/docs/v0.5/). Use the new modules independently. Existing imports still work.

- [Activity paths and saved progress](#activity-paths-and-saved-progress) use native buttons and an optional local save slot.
- [Linked views](#linked-views) pair a navigation bar with bookmarkable sections.
- [Print and PNG recipes](#print-and-png-recipes) let visitors take home something they made.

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
<script src="https://cdn.jsdelivr.net/npm/playroom-theme@0.23.0/dist/progress.js"></script>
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

- **Style only.** Place `pr-path` on a group of buttons. Use `aria-current="step"`, `data-earned` and native `disabled` for the current, completed and unavailable stops. Provide accessible names and include completion in the text alternative. Set `data-variant="dots"` for numbered checks or `data-variant="pictures"` for thumbnail buttons. Give a picture button a name even when the image is decorative. `Playroom.path` adds the stop number to each accessible name, unless the name already contains it.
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

## Wireframes

[Open Wireframes](https://dills122.github.io/playroom/wireframes/) to try the placement engine on its own. Bend a ski lift, turn three sets of gears or move the gutters between comic panels. Choose **All sketches** to browse, press **G** for placement guides and use the arrow keys to switch pages. Hearts save a shortlist in this browser. [Source and offline instructions](https://github.com/dills122/playroom/tree/main/wireframes).

## The illustrated web

[Move the stars on a working sky chart](https://dills122.github.io/playroom/docs/v0.11/). Drag the width slider from a small phone to a wide window. The buttons leave the moon clear as it moves. The two signs on the left travel as a pair.

| What you want to make | Where to start |
| --- | --- |
| A menu around a drawing | [Place links on paths](https://github.com/dills122/playroom/blob/main/docs/spatial-engine.md), blend phone and wide positions, reserve an irregular patch of artwork and attach one label to another. |
| An illustrated activity | Try [Canopy Courier](https://dills122.github.io/playroom/adventures/canopy/), [Sonar Station 99](https://dills122.github.io/playroom/adventures/sonar/) and [Paper Moon Theater](https://dills122.github.io/playroom/adventures/papermoon/). The [art guide](https://github.com/dills122/playroom/blob/main/docs/art.md) explains curved titles, dials, connectors, page turns, cutouts and depth. |
| A theme for your own project | Open [Theme Studio](https://dills122.github.io/playroom/docs/theme-studio/), pick one of seven starting looks and pin it for comparison. Change the lettering, surface and colors. Save CSS for the site and JSON for editing. |
| An editor or a tool panel | Start with the [component examples](https://dills122.github.io/playroom/docs/components/#tabs). Import `playroom-theme/studio.css` and add tabs, a split pane, a command menu or notifications from `playroom-theme/studio`. |
| An app built with a framework | Try the [React, Vue, Svelte and Astro examples](https://github.com/dills122/playroom/blob/main/docs/frameworks.md). Public JavaScript entry points include TypeScript declarations. |

See [Upgrading from 0.10](https://github.com/dills122/playroom/blob/main/docs/v0.11/compatibility.md) for opt-in behavior, file versions and checks before sharing a scene.

### Try Layout Lab 6.4

[Open the Pocket Observatory](https://dills122.github.io/playroom/docs/research/layout-lab/interactions.html). Scrub the opening sequence, reverse it, narrow the picture until the link moves and cancel a slow trip. Download the working page to experiment offline.

1. Open [Layout Lab](https://dills122.github.io/playroom/docs/research/layout-lab/). Under **Starters**, select **Planet club** and choose **Use starter**. Click **Show boards**. Move a sign on **Phone**, then change its name. Wide and phone share its name and action, with separate positions.
2. Use **Links → Follow a sign** to keep two controls together. Under **Layers**, draw a polygon around the part of the picture you want to protect. Use **Sign symbols** to give several signs the same frame or picture.
3. Turn on **Fit → Blend phone and wide layouts**. Try **Export → Sweep widths** and test a long label. Inspect any trouble spots before applying a suggested fix.
4. Save a named snapshot for this browser and **Save draft** for a portable project. **Download HTML** gives you a self-contained page. **Offline ZIP** includes editable scene JSON, Tailwind imports, fonts and licenses. Supplied demo art becomes a placeholder. Your own images travel with your project.

[Read the Lab guide](https://github.com/dills122/playroom/blob/main/docs/lab4.md) for additional artboards, reusable symbols, SVG path selection and diagnostics.

## Art direction

**[Open Layout Lab 6.4](https://dills122.github.io/playroom/docs/research/layout-lab/)**. Try dragging a sign across the planet. It stays where you put it while the editor marks the collision. Pin the signs you want to keep still, choose **See fix** and decide whether to apply the adjustment. Use **Layers** for additional paths, pictures and areas that must stay clear. The phone composition can have its own positions while keeping the same labels, destinations and tab order.

**Export** runs the shipped layout code at phone size and a second width you choose. Review the fit, target sizes and keyboard order, then copy the code or download HTML. The downloaded HTML works offline. The copyable CDN snippet loads the pinned release. Local images travel in the file and sample artwork becomes a placeholder. Save a separate JSON draft to edit again later. The [original studio](https://dills122.github.io/playroom/designer/) still works for simpler layouts.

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

## Connected layouts

The package includes a [plain-shape starter](../connected-example.json) under MIT. In Layout Lab choose **Open JSON**, select the file and move **Reach** to bend the branch.

[Edit Clockwork in Layout Lab 6.4](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#gears). Move a control, change the pivot of a wheel and press **Play**. Try **Idea Tree** next. Select a twig and drag its yellow endpoint onto a different leaf. Download both screen layouts as JSON, a standalone HTML file or a ZIP.

Use [the connected layout module](connected.md) for grouped motion, live connectors, shaped buttons and fit checks. Import `playroom-theme/connected` and `playroom-theme/connected.css` only on pages that use them. The original [scene editor](https://dills122.github.io/playroom/docs/research/layout-lab/) continues to open existing scene projects.

## Scenes and reactions

Turn a picture into a map, give a guide a voice and show what someone has collected. Try the [32 workshop examples](https://dills122.github.io/playroom/#components) or jump to [the scene and motion guide](theme-reference.md#scenes-and-reactions). The new styles and JavaScript are optional.

| [Maplewood Elementary](https://dills122.github.io/playroom/adventures/maplewood/) | [Professor Puddle’s Discovery Lab](https://dills122.github.io/playroom/adventures/lab/) | [Pocket Planet](https://dills122.github.io/playroom/adventures/planet/) |
| --- | --- | --- |
| ![School cutaway and four signposts](https://dills122.github.io/playroom/docs/v0.4/maplewood.webp) | ![A newt and the water tank](https://dills122.github.io/playroom/docs/v0.4/lab.webp) | ![Wishflower Isle and the charm bag](https://dills122.github.io/playroom/docs/v0.4/planet.webp) |
| Visit four rooms and solve puzzles. | Test three objects in water and near a magnet. | Solve symbol patterns to wake the wish flower. |

[Compare the six rebuilt sites on desktop and phone](https://dills122.github.io/playroom/docs/v0.4/). Each uses less custom CSS and JavaScript. Across the six pages, minified CSS fell **26.3%** and minified JS fell **9.6%**. The shared code brings the combined download up **2,648 bytes gzipped**. [Reproduce the comparison](gallery-and-development.md#measure-the-rebuilds).

![Workshop with an illustrated map, accessible signposts and a copyable example](https://dills122.github.io/playroom/docs/components.png)

## Stage and playback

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

The default is an in-flow picture and wrapping controls. The optional helper checks actual bounds, including rotations and the center, after fonts, content or container sizes change. An edge crossing, an overlap or a narrow frame restores normal flow. The layout keeps the original nodes and tab order. Fit checks use rectangular bounds, so an irregular drawing can leave some unused space. Put decorative layers outside the measured center.

The helper checks the first image matching `:scope > .pr-center img`. While that picture loads or if it fails, the frame stays in flow with `data-fallback="image"`. A successful load triggers a new fit check. Images in links and additional center images can affect the measured boxes, but a failed load alone does not trigger this fallback for them. Give illustrated links readable text that survives a missing picture.

`composition(root, { minWidth: 520, gap: 8, change })` takes pixel thresholds. The root gets `data-arranged` on success or `data-fallback` with a reason. The callback receives the reason or an empty string. Call `refresh()` after editing geometry tokens and `destroy()` before discarding the component. Use [scene hotspots](theme-reference.md#scenes-and-reactions) for labels that belong on the artwork.

To give each link a full row in the settled directory, scope the rule to the fallback state. Composition clears the previous reason before measuring a new arrangement. The extra `:not([data-arranged])` guard also keeps directory styles out of measurements on older releases.

```css
#island[data-fallback]:not([data-arranged]) > .pr-anchor {
  width: 100%;
}
```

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

- **Illustrated Next buttons** keep their child elements. Use `<button><img src="arrow.svg" alt=""><span data-pr-label>Next</span></button>` for a changing text label. For a fixed icon alone, give the button an accessible name.
- **sequence** takes an array, DOM collection or getter. Set `initial` to a zero-based index or `false` for deferred display. Supply `change(item, index)`, `format(number, total)`, `last` for the final button label, and `end` as `'wrap'`, `'replay'` or a function. Use `index`, `select(i)`, `previous()`, `next()` or `reset()`. Save an index with an existing save slot if needed.
- **activity** accepts `(root, { start, play, focus, change, replay })`. Pass the start button, play function, focus element or getter, state callback and optional replay label. Panels with `data-state-view="ready instructions"` show in either named state. Call `start()`, `pause()`, `resume()`, `finish(result)`, `reset()` or `set('retry')`. Use `delay(fn, ms)` and `frame(fn)` for tasks the helper can suspend and cancel. The application owns its clock and any other timers.
- **guide** accepts `(output, { welcome, hints, hint, repeat, portrait, poses })`. Supply a list of clues, optional hint and repeat buttons, a portrait image and a map of feedback states to image URLs. Use `say(text)` to start a new instruction, `hint()` to progress, `repeat()`, `say(text, 'partial')` or `celebrate(text)` to respond.
- **viewport** accepts an iframe inside a sized `pr-screen` and an optional `{ width }`. `fit(375)` and `fit(1180)` preserve the active document. `open(url, title)` creates a fresh frame for a trusted preview. `clear()` releases the current preview. Use an appropriate iframe sandbox for external content.
- Each helper returns a controller with `destroy()` to release its listeners, observers or scheduled work.

[Compare the seven rebuilds](https://dills122.github.io/playroom/docs/v0.7/) or [review the measurement method](gallery-and-development.md#measure-the-rebuilds).

## Living worlds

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

## Radio Club

[Play Radio Club](https://dills122.github.io/playroom/docs/v0.12/) and drag the red needle to find nine stations. Choose **Switch layout** to move the controls while the radio stays tuned. [Open the scene in Layout Lab](https://dills122.github.io/playroom/docs/research/layout-lab/#radio) to change the drawing, the path and the button positions.

- **Attach controls to artwork.** Sockets track a point on the original picture as its size and crop change.
- **Leave space on a curve.** Reserve a stretch of the path for a title or picture.
- **Arrange controls in groups.** Give each frame its own row, column, arc or orbit.
- **Protect important details.** Keep the readable part of a picture and attached buttons visible when cropping.
- **Offer a text directory.** Share destinations and actions with the illustrated layout while keeping one keyboard route.

[Try the five edits](https://github.com/dills122/playroom/blob/main/docs/lab4.md#radio-club-in-v012) · [Use the engine in code](https://github.com/dills122/playroom/blob/main/docs/spatial-engine.md#a-radio-with-working-controls) · [Explore 25 historical layouts](https://dills122.github.io/playroom/docs/research/where-links-live/)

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

## Numbered steps for a long form

Use an ordered list for progress and a fieldset for the current group. On a multi-page form, render the active step on the server. In a client app, move focus to the new heading on a successful step change and return to the first invalid field on an error.

```html
<form data-playroom="garden" class="pr-card pr-stack">
  <ol class="pr-cluster" aria-label="Enrollment progress">
    <li>1. Name ✓</li>
    <li aria-current="step"><strong>2. Interests</strong></li>
    <li>3. Review</li>
  </ol>
  <fieldset class="pr-stack">
    <legend class="pr-heading">Step 2 of 3 · Pick a club</legend>
    <label class="pr-choice"><input type="radio" name="club" value="pond" required> Pond watchers</label>
    <label class="pr-choice"><input type="radio" name="club" value="birds"> Bird spotters</label>
  </fieldset>
  <button class="pr-button" type="submit">Review my choices</button>
</form>
```

## Print one activity inside a site

Load `stage.css`. Add `data-pr-print` to the article or activity sheet you want to print. Keep the Print button outside it. In print media Playroom removes clipping and decoration from its ancestors and hides other branches. Shared inline SVG definitions remain available. A document with no marked sheet retains its own print styling.

```html
<main class="pr-stage">
  <button type="button" onclick="window.print()">Print this card</button>
  <article data-pr-print><h1>My field notes</h1><p>Draw something you found.</p></article>
</main>
```

Page size, margins, printable ink and any alternate drawing remain author choices. [The Valley](research/after-school-018/playhouse.md) uses this for eight activities.
