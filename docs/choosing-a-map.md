# Choosing a map

Imagine an 800 × 600 drawing called `room.webp`. The loft door is centered at **(200, 120)**, or **(25%, 20%)** of the picture. Keep one key, `loft`, across layouts. Choose the simplest option that puts the door where you want it.

| What should happen? | Start with | Extra CSS |
| --- | --- | --- |
| Read a picture and choose a destination below it | Native links | None |
| Put a few signs directly on the picture | Scene | `scene.css` |
| Check whether the signs fit and show progress | Atlas | `scene.css` |
| Arrange links around a central illustration | Composition | `composition.css` |
| Fit different paths or crops on phones and desktops | Direction | `composition.css`, `direction.css` |
| Give the door a shaped hit area or attach it to moving parts | Connected | `connected.css` |

For the Web Component examples, load `dist/playroom.css`, `dist/elements.css`, the indicated sheets from `dist/` and `<script defer src="dist/elements.js"></script>`. Set `.options` after the markup. Wait for `pr-ready` before reading a controller. See [module registration and lifecycle](web-components.md#modules-and-lifecycle).

## Native links

Start here. The link still works if the image or script fails. Put links in the order you want people to read and Tab through them.

```html
<nav aria-label="Room">
  <img src="room.webp" width="800" height="600" alt="The loft above the stairs">
  <a href="loft.html">Loft</a>
</nav>
```

## Scene and Atlas

In that same navigation, wrap the image and link in a Scene. The center percentages travel with the drawing. In a container narrower than 28rem, before the image is ready or if it fails, the links stay in flow. Scene leaves checking label collisions to you.

```html
<pr-scene class="pr-scene">
  <img src="room.webp" width="800" height="600" alt="The loft above the stairs">
  <a class="pr-button pr-hotspot" href="loft.html"
     style="--pr-x:25%;--pr-y:20%">Loft</a>
</pr-scene>
```

For Atlas, change both tags to `pr-atlas`, add `id="stops"` to the host and replace the link's inline style with `data-at="25,20"`. Atlas measures actual signs and returns them to rows if they spill outside the image or come within 6 px of one another.

```js
const stops = document.getElementById('stops')
stops.addEventListener('pr-ready', () => {
  stops.controller.mark([0], { suffix: ' ✓' })
}, { once: true })
```

`mark()` takes **zero-based pin positions**, even if a pin has a different numeric `data-key` for its visit callback. It toggles `data-earned` and keeps the original children intact. Pass `marks` and `symbols` for separate progress markers. Pass the full set of completed positions each time.

## Composition and Direction

Choose [Composition](design-recipes.md#place-controls-around-artwork) for signs around a central picture. A point at 25%, 20% now refers to the **whole frame**. The picture can occupy a smaller part of that frame.

```html
<pr-composition class="pr-composition" data-layout="free"
                style="--pr-ratio:1.33333;--pr-hub-size:32%">
  <div class="pr-center"><img src="room.webp" alt="The clubhouse"></div>
  <a class="pr-button pr-anchor" href="loft.html" data-key="loft"
     style="--pr-x:25%;--pr-y:20%">Loft</a>
</pr-composition>
```

By default, Composition returns to wrapping rows under **520 px of container width** (`width`) or with no visible anchors (`empty`). An incomplete or broken center image takes precedence (`image`). Otherwise it checks transformed boxes, including the center, for **8 px** of clearance from the frame (`edge`) and each other (`overlap`). On failure it removes `data-arranged` and sets `data-fallback` to the reason. On success it clears `data-fallback`. The same links keep their order and focus.

For [Direction](design-recipes.md#fit-controls-to-the-picture), change the wrapper to `pr-direction`, keep `class="pr-composition"` and remove the link's inline style. Use `socket` to follow a point in the original picture through a crop, or `free` to place it on the whole frame. Here the picture fills the frame and the phone layout uses a list.

```js
document.querySelector('pr-direction').options = {
  wide: {
    kind: 'free', ratio: 800 / 600 * 100, artSize: 100, protect: 0,
    links: { loft: { socket: [25, 20] } }
  },
  phone: { dock: true }
}
```

## Connected

For a [shaped control](connected.md#interactive-pictures), use drawing units directly. Put a `<pr-connected id="doors"></pr-connected>` beside the image in a relatively positioned wrapper. Overlay it only while arranged with `#doors[data-arranged]:not([data-directory]) { position: absolute; inset: 0 }`. Leave room below for the generated directory.

```js
document.getElementById('doors').options = {
  project: {
    format: 'playroom-connected', version: 1, title: 'Room', parameter: 'View', value: 0,
    wide: { width: 800, height: 600, layers: [
      { key: 'loft', type: 'control', shape: 'ellipse', x: 200, y: 120,
        width: 144, height: 88, label: 'Open the loft', caption: 'Loft', badge: '1' }
    ] }
  },
  activate(key) { if (key === 'loft') location.assign('loft.html') }
}
```

`label` names the button. `caption` is printed on the control. `badge` gets its own space for a short number or symbol. Use `bare: true, caption: ''` to let the painting supply the face and text. Keep native links available for opening destinations in another tab or browsing without scripts.

Interactive mode switches to a directory for tiny targets, overlaps, obstructions or out-of-bounds controls. Prefer the built-in directory. If you already have a menu, [the bedroom](../after-school/barbie/room.js) moves focus to the matching menu item **before** hiding the duplicate controls. Keep the board measurable, leave open dialogs alone and test shrinking and growing with the keyboard. [Sector V](../after-school/sector-v/plans.js) keeps its drawing in presentation mode and synchronizes a separate index with `controller.select()`.
