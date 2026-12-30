# Covers and camera moves

Use `coverEffect` to animate a drawing over a content change. Use `zoomTo` to move a scene toward one of its targets. Both work on their own. Add [travel](travel.md) when a link should wait for a cover to close and the next page should open it again. For a row of hatches that react to a switch on the same page, try [coordinateMotion](motion.md).

## Start with a pair of doors

Put the same styles and script on both pages. Each page keeps its own ordinary links.

```html
<a class="pr-button" href="lookout.html" data-trip>Visit the lookout</a>
```

```js
import 'playroom-theme/native.css'
import { travel } from 'playroom-theme/travel'
import { coverEffect } from 'playroom-theme/effects'

const doors = coverEffect('hatch', { effect: 'split' })
const trip = travel(document, {
  key: 'lookout.trip',
  label: 'Opening the lookout…',
  ...doors,
})
```

The helper creates a decorative `div.hatch` with two child divs. Design the **closed** pose in CSS so a slow destination still has a finished frame. These doors fit inside the travel dialog, leaving its status and Cancel button available.

```css
.hatch { height: 6rem; overflow: hidden; margin-bottom: 1rem }
.hatch > div {
  box-sizing: border-box;
  height: 50%;
  background: var(--pr-navy);
  border-bottom: 4px solid var(--pr-gold);
}
.hatch > div + div { border: 0; background: var(--pr-brown) }
```

For a static site, load `dist/playroom.css`, `dist/travel.js` and `dist/effects.js` in the head on both pages. Use `Playroom.coverEffect` and `Playroom.travel` in place of the imports. Starting early lets the arriving cover appear before the first paint. In a framework, initialize in the browser and call `trip.destroy()` when the page unmounts.

## Choose a cover

| Effect | Artwork | Motion |
| --- | --- | --- |
| `split` | Two panels stacked vertically | Top and bottom meet |
| `curtain` | Two panels side by side | Left and right meet |
| `wipe` | One panel | Slides in from the left |
| `fade` | One panel | Becomes opaque |
| `css` (default) | A drawing with its own CSS animations | Waits for finite running CSS animations on the cover itself |

Pass a class name to generate a cover. The optional `text` property sets plain text on a single panel. To supply artwork, pass a detached decorative element instead. For `split` and `curtain`, give that element exactly two children. Keep links, buttons and other interactive content outside the cover.

For CSS animation, style the cover under `[data-pr-travel=leaving]` and `[data-pr-travel=arriving]`. A looping decoration, child spinner or paused animation won't block navigation. CSS owns the keyframes and timing. See the [Nick dial](../after-school/nick/tuner.js) and [its CSS](../after-school/nick/departments.css), or the [FFFBI stamp](../after-school/fffbi/filing.js) and [its CSS](../after-school/fffbi/bureau.css).

```js
travel(document, {
  selector: 'a.full-copy',
  key: 'bureau.copy',
  label: 'Opening file…',
  ...coverEffect('classified', { text: 'TOP SECRET' }),
})
```

## Use a cover without navigating

Place `doors.cover` inside your preview. Call `await doors.leave({ signal })`, check the signal and swap your content, then call `await doors.arrive({ signal })`. Remove or hide the artwork before `doors.reset()` restores its closed CSS pose. Use a separate cover for each preview.

- The built-in effects accept `duration` and `delay` in milliseconds plus a CSS `easing` string. Set defaults at creation or pass overrides to each call. Duration defaults to `--pr-duration-scene` (430 ms). Paired panels use `--pr-ease-mechanical`.
- Calling the opposite direction mid-sweep reverses the current animation in place. The earlier call resolves to `'cancelled'`. The new call retains the running animation’s timing.
- The promises resolve to `'finished'`, `'skipped'` or `'cancelled'`. Reduced motion skips the effect. Continue the content change for a skip. Ignore an interrupted operation if it was cancelled.
- `finish()` jumps a built-in effect to its end and resolves it as skipped. `reset()` or an abort signal cancels a running effect. Completed poses remain until reset so an outgoing page can stay covered during loading. For CSS, these controls end the wait and leave the stylesheet in charge of the artwork.
- The default motion check follows the operating system. If the visitor can choose motion on your site, pass the same `enabled: () => boolean` preference to the effect and travel.

## Add a camera move

Use an untransformed HTML wrapper as the camera. A target can be an HTML or SVG element inside it. The target moves toward the center of the window, or an optional `viewport` element. The default zoom caps the scale at 4.5 and fits the target within 82% of the available height.

```js
import { zoomTo } from 'playroom-theme/effects'

const camera = document.querySelector('.camera')
const gate = coverEffect('hatch', { effect: 'split' })
let dive

travel(document, {
  cover: gate.cover,
  async leave({ link, signal }) {
    if (camera?.contains(link)) {
      dive = zoomTo(camera, link, { duration: 750, maxScale: 4, signal })
    }
    await gate.leave({ duration: 390, delay: dive ? 375 : 0, signal })
  },
  arrive: gate.arrive,
  reset() {
    gate.reset()
    dive?.reset()
    dive = undefined
  },
})
```

Use `await dive.finished` if the next step needs the camera to stop. For animated SVG layers, `holdDrawing: true` captures the current CSS animation styles in supporting browsers. Apply a class that suspends those animations after starting the zoom and remove it on reset. The helper releases the styles it captured.

[Sector V](../after-school/sector-v/transit.js) shows how an external link can target a separate piece of the drawing. Its [full-screen CSS](../after-school/sector-v/transit.css) keeps the controls visible over the doors. The site supplies the artwork and sound cues. Playroom handles the camera path, paired panel timing, cancellation and return focus.
