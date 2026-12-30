# Link a scene to controls and progress

[Build Bubble Bay](../starters/bubble-bay/index.html) or [open the editable drawing](research/layout-lab/connected.html#bubble-bay). Move **Current**, open **Reef**, close it and go back to Reef. The map moves with the slider. The count goes up only on the first visit.

## Use the same project for the page and the drawing

This Astro page takes its data from [Bubble Bay’s map](../examples/bubble-bay/src/map.js). The map uses named dialogs for all four destinations. Import the matching [drawing kit](../examples/bubble-bay/src/art.js) alongside the map file. To start with your own artwork, try the [Astro ZIP export](lab63.md#choose-an-export).

```astro
---
import 'playroom-theme/playroom.css'
import 'playroom-theme/elements.css'
import 'playroom-theme/connected.css'
import { project } from '../map.js'
---
<main data-playroom="shelf" data-pr-scope>
  <section id="home" data-pr-room>
    <pr-connected id="bay" role="group" aria-label="Dive spots"></pr-connected>
    <label>
      {project.parameter}
      <input type="range" class="pr-range" data-pr-parameter="bay" value={project.value} />
    </label>
    <output data-pr-progress="bay" data-pr-unit="stops visited" aria-live="polite"></output>
  </section>
  {project.destinations.map(stop => (
    <dialog class="pr-dialog" id={stop.id} aria-label={stop.title}>
      <h2>{stop.title}</h2>
      <p>{stop.text}</p>
      <button data-pr-close>Back to the bay</button>
    </dialog>
  ))}
</main>
<script>
  import { defineConnected } from 'playroom-theme/elements'
  import { bindScene } from 'playroom-theme/scene-links'
  import { worlds } from 'playroom-theme/worlds'
  import { project } from '../map.js'

  const map = document.getElementById('bay')
  const site = document.querySelector('main')
  if (map && site) {
    const world = worlds(site, { history: false })
    bindScene(map, { project, world, breakpoint: 460 })
    defineConnected()
  }
</script>
```

The [complete page](../examples/bubble-bay/src/pages/index.astro) includes readable notes for visitors without JavaScript. When the only job is opening a letter, use [a dialog trigger](dialogs.md) on its own.

- Match both attributes to the **map ID**, without a leading `#`. A `data-pr-scope` wrapper keeps independent scenes separate. The range uses 0–100. Start it at `project.value` to avoid a jump during registration.
- Use `bindScene(map, { project })` for a drawing with no navigation. With a [world](interactive-worlds.md), a sign’s `destination` goes to `world.go()`. A sign without a destination only selects itself when the project supplies a `destinations` list. Hand-written projects without that list can route by sign key. Rejected visits go to `onError(message)` or the console.
- The output shows unique non-home destinations across both layouts, plus explicit discovery keys. A directory visit to a destination counts too. Give two signs opening one dialog distinct `discovery` keys to count them separately. Reuse each sign’s key across both layouts. Opening the shared dialog by ID alone cannot identify a specific sign.
- The returned binding has `discoveries`, `refresh()` for newly added controls, and `destroy()` for teardown. Binding the same map again replaces the previous binding. Rebind when changing the set of destinations. An `AbortSignal` can end the binding. The site owns teardown of the world.

## Count items in a shared window

[Lady International](../adventures/lady-international/office.js) selects the case file itself. It records the case ID only when that file opens. This also works without a drawing.

```js
import { discoveries } from 'playroom-theme/discoveries'
const seen = discoveries(['warsaw', 'prague', 'budapest'], { root: document })
seen.mark('prague') // true
seen.mark('prague') // false
console.log(seen.count, seen.total, seen.keys) // 1, 3, ['prague']
```

Elements such as `<button data-pr-discovery="prague">Prague</button>` gain `data-pr-discovered` when marked. Your code decides what counts. Supply `initial` to restore known keys or `onChange(key, state)` to update a custom display. `reset()` clears the set and reports a null key. `destroy()` restores the original attributes. No storage is written.

## Follow a sign

In the [Crew Log](../examples/bubble-bay/src/pages/crew.astro), **Cave** opens the **Reef** window and earns the **anglerfish** stamp. Turning to the Reef page in that window earns a separate stamp. The [chart](../examples/bubble-bay/src/crew.js) supplies both the drawing and the text menu.

```js
import { sceneAction, sceneActions } from 'playroom-theme/scene-actions'
import { chart } from '../crew.js'

const cave = sceneAction(chart, 'wide', 'Cave')
// cave.key → 'Cave', cave.destination → 'Reef', cave.discovery → 'anglerfish'
const { wide, tall, keys } = sceneActions(chart)
```

These functions work during an Astro build. The arrays contain visible signs in layer order. A missing layout gives an empty list. Looking up a hidden or absent sign returns `null`. Pass your home ID as the last argument if it differs from `home`. The distinct discovery keys across both layouts determine the total.

- For a Web Component, use `bindScene` once. Add `onSelect(sign)` to respond to a selection-only sign. Use `onDiscover(key, state)` to celebrate a new stamp. Binding again to the same world restores its known discoveries without replaying those callbacks.
- For a custom renderer, `sceneInteractions(project, { root, world, onDiscover, onSelect })` exposes the same behavior. Call `actions.activate(layer, opener)` with the actual layer when pressed. Read `actions.discoveries` and call `actions.destroy()` on unmount. A rejected destination returns false. Use this directly only when the drawing has no binding.
- For a classic script, load `playroom-theme/scene-actions.js` and use the three functions on `Playroom`. The regular scene binding already includes its own runtime.

For a problem with a connection, use [Journeys](lab64.md), [the live Inspector](devtools.md) or [the command line](check.md).
