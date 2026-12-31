# Responsive boards in Playroom 0.24

A directed board follows its container, even when it lives inside another board. When the window resizes, Playroom measures the outer board first so the inner controls use the new dimensions on the first frame. It keeps the original elements, focus and tab order. A change to just the container still uses ResizeObserver.

If you added `window.addEventListener('resize', controller.refresh)` for a board, remove that line. Keep the controller if you call `refresh()` after editing layout settings, or `destroy()` when unmounting. Standalone `fitScreen()` and the optional `fit` setting also respond to viewport changes.

## Find out why a layout fell back

Put a pair of links inside a composition.

```html
<nav class="pr-composition" id="map" data-playroom="arcade" aria-label="Explore">
  <a class="pr-anchor pr-button" data-key="moon" href="#moon">Moon</a>
  <a class="pr-anchor pr-button" data-key="sun" href="#sun">Sun</a>
</nav>
```

Import the styles and call `direction()` after the markup exists. This example uses a bundler that accepts CSS imports.

```js
import 'playroom-theme/playroom.css'
import 'playroom-theme/composition.css'
import 'playroom-theme/direction.css'
import { direction } from 'playroom-theme/direction'

const layout = { kind: 'free', links: { moon: [25, 50], sun: [75, 50] } }
const map = direction(document.getElementById('map'), {
  wide: layout,
  phone: layout,
  debug(message, issue) {
    console.warn(message, issue.keys, issue.width)
  },
})
```

Try changing `moon` to `[100, 50]`. The label now straddles the right edge. The links return to normal flow so they stay usable. The message names the label, board width, variant, edge and minimum movement needed to clear that edge. Restore `[25, 50]` and call `map.refresh()` if editing the object at runtime.

- Use `debug: true` for console messages or a callback for a custom inspector. Omit it for silent operation. Existing callbacks that only use the message still work.
- The callback receives a [DirectionDiagnostic](../src/showtime/direction.d.mts) with `code`, `variant`, `width` and `keys`. When applicable, `key` and `to` identify the affected control and its neighbor. `edge` names a boundary and `inset` tells you how many unscaled CSS pixels to move inward, including the configured gap.
- A warning repeats if the problem clears and returns, or the affected keys, edge or variant change. Trial sizes, automatic corrections and deliberate narrow-screen lists stay quiet. Read `map.report` for all conflicts and adjustments.

## Examples and checks

[Treetop](../adventures/treetop/index.html) switches to a compact list on phones. [Sonar](../adventures/sonar/index.html) mounts its inner scope before the outer board. Neither needs page-level resize code.

After building, run `node test/responsive24.mjs` to check 24 examples across Chromium, WebKit and Firefox. It records four frames per resize to catch temporary overflow and changes to the directed positions. Use `--webkit` for one engine or `--fixtures` for just the diagnostic, focus, nesting and smart fitting checks.
