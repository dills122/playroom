# Inspect a Playroom page

[Try the radio](inspector/index.html). Choose City, press **Break a connection**, then **Repair connection**. The Connections view shows the mismatched key. Open Components and use **Find** to highlight a control.

For [dialog triggers](dialogs.md) and [scene controls](scene-links.md), check **Connections** for a missing target, a mismatched control or a map still waiting for its binding. Use [the CLI](check.md) for static files.

## Add it during development

Register the components and set their options as usual. This example uses the development flag in Vite and Astro. Keep the call to `autoLinks` in your application if it owns the connections.

```js
import { autoLinks } from 'playroom-theme/auto-links'

const life = new AbortController()
const links = autoLinks(document, { signal: life.signal })

if (import.meta.env.DEV) {
  const { inspect } = await import('playroom-theme/devtools')
  inspect(document, { links, signal: life.signal })
}

// On component teardown or before an Astro page swap
// life.abort()
```

For a static development page load `dist/devtools.js` and call `Playroom.inspect()` after the body exists. Leave that script out of production. The inspector uses its own shadow tree, makes no network requests and registers no components.

## Read the panel

| View | What to check |
| --- | --- |
| Components | Look for an unregistered element, a failed controller or missing options. A visual style needs no controller. |
| Connections | Pass the handle returned by [autoLinks](auto-links.md) as `links` to see live group status, names and values. The panel doesn't attach a second listener to take over a group. |
| Layout | Check measured target and protected boxes in drawing coordinates, collisions, layout fallback and placement names. Uses the public `pr-connected` report. |
| Motion | See active animations, travel states and coordinated motion outcomes. Call `tool.trace()` to add a custom cue. The time is a sample when the view refreshes. |
| Imports | Check named stylesheets and whether the full element script loaded. Bundled or inline CSS can hide original filenames. Use [playroom check](check.md) on the source before removing any files. |
| Theme | Focus a control to inspect computed tokens and inline overrides at that element. |

## Control its lifetime

```js
const tool = inspect(document, { links, open: false })
tool.show('Motion')
const motion = coordinateMotion(document.querySelector('.cabinet'), {
  groups: '.door',
  onSkip: ({ group, reason }) => tool.trace(group.id, reason),
  onStop: ({ group, active }) => tool.trace(group.id, active ? 'Open' : 'Closed'),
})
```

Import `coordinateMotion` from `playroom-theme/motion`. For programmatic [linked controls](link-controls.md), call `tool.trace('Station', value.station)` from your existing render callback. The panel does not intercept arbitrary app callbacks. Motion history retains the latest 24 local messages.

Pass a DOM element as `mount` to embed the panel in a sidebar. The default is a floating panel. `tool.snapshot()` reads all six views and returns rows with title, detail, warning and an optional DOM element. `tool.refresh()` rereads the current view. `tool.hide()` stops observing DOM changes. `tool.destroy()` removes the panel, listeners and observer. Destroy the motion controller separately when the app removes the cabinet.
