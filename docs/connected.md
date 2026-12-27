# Connected layouts · v0.13

[Open Layout Lab 5.0](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#tree) and select the first twig in Idea Tree. Drag its yellow tip to a different leaf. Move the leaf and try **Reach**. The line follows the button because it references the button’s key.

| Starter | Try this |
| --- | --- |
| [Planet Play](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#orbit) | Change the **system** pivot and sweep **Tilt**. The labels stay upright. |
| [Sky Lift](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#lift) | Select **cable**. Move its two middle points, then change the range of **Sag**. |
| [Clockwork](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#gears) | Change the angle endpoints on **wheel1** to reverse its direction. |
| [Bloom Box](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#garden) | Drag a flower. Its stem begins at a socket on the planter. |
| [Hive Mind](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#hive) | Turn on **Wireframe** to see the hexagonal targets. Select a cell to redirect the dotted line. |
| [Idea Tree](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#tree) | Switch a branch from a curve to an elbow and try the tall layout. |

## Editing

Wide and tall frames have independent layer stacks. Match control keys between frames to preserve selection and focus. Edits affect the displayed frame. The slider name and value are shared. Each starter keeps its draft until you leave the tab. Use **Export → Project JSON** before reloading. **Open JSON** accepts the connected format. The [scene editor](research/layout-lab/index.html) still opens earlier Playroom scene files.

- In Layers, use the dot to toggle visibility and the diamond to lock a layer. Select a control to move it or type its offsets. Arrows reorder siblings. Earlier layers draw underneath later layers. Reordering track members also changes their order on the track.
- Add a group, then choose it as the parent of a free layer. Set a pivot, rotation, mirrors and independent scales. Track members share the track’s parent. Detach a control with **Free placement** before assigning it elsewhere.
- Add a joint for a shared branch point. Use **From** and **To** on a connector to choose controls, groups, artwork or joints. Port coordinates are percentages within the target. Drag a yellow endpoint to attach it to a control.
- **Slider links** sets the property values at 0 and 100. A descending range reverses motion. Press **Play** to scrub back and forth. The exported page starts at the saved value and never autoplays.
- Fit checks use the drawing’s available width and height. Set a custom size or choose a preset. **Test slider range** samples 11 positions including both ends. Choose a warning to inspect the layer at that value. The wireframe canvas always uses compact presentation mode.
- Fit checks also list controls visible in only one layout. For example, Clockwork has an extra gear button in wide mode. If that button leads to a page, make sure people using the tall layout have another way to reach it.

**Offline HTML** embeds the rendering code, data, font and license text. **Starter ZIP** keeps the files separate and includes a copy of the project JSON. Re-export after editing the project. The HTML contains its own data for local use without a server. Artwork stays separate from the MIT library, as described in [ASSETS.md](../ASSETS.md).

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
- `connected(root, project, options)` accepts `variant`, `breakpoint`, `mode`, `activate(key)` and `change(report)`. When available, the tall frame is used below 620 px of container width unless you set a variant. The viewer and offline exports choose the variant by available aspect ratio instead. The controller exposes `report`, `set(value)`, `select(key)`, `update(project, variant)`, `refresh()` and `destroy()`.
- **Interactive** is the default. The controller displays a button list if a control falls outside the frame, overlaps another target or measures below 44 CSS pixels. **Presentation** preserves the whole compact picture. Fit checks sample curved outlines and treat concave shapes conservatively. Inspect narrow or irregular shapes by hand as well.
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
