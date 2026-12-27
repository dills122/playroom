# Web Components in Playroom

Start with [Night watch](elements/index.html). Log a star, undo it, sort the table and switch palettes. The [component guide](components/index.html#tabs?code=element) can copy both the HTML and the Web Component version of individual examples.

## Choose an entry point

| Project | CSS | JavaScript |
| --- | --- | --- |
| Plain HTML | Link `dist/playroom.css` and any additional style sheets | `<script defer src="dist/elements.js"></script>` registers all tags |
| Existing app with its own defaults | Import `playroom-theme/native.css` and add-ons | Register individual tags from `playroom-theme/elements` |
| Tailwind 4 | Import `tailwindcss`, `playroom-theme`, then add-ons | Use the same element module |
| Hand-built UI | Use your own styles or import `playroom-theme/tokens.css` | Use named [helpers](interaction-helpers.md) directly |

A tag and its class use the same CSS. Registration does not inject CSS or fonts. Keep `fonts/` beside `dist/` on disk. Use one base stylesheet. The native build omits global Preflight and utility classes. Take the [two-page starter](../starters/field-notes/index.html) for a no-script example.

```html
<link rel="stylesheet" href="dist/native.css">
<link rel="stylesheet" href="dist/studio.css">
<script defer src="dist/elements.js"></script>
<section data-playroom="midnight">
  <pr-tabs class="pr-tabs" role="tablist" aria-label="Notebook">
    <button type="button" role="tab" id="a" aria-controls="notes">Notes</button>
    <button type="button" role="tab" id="b" aria-controls="stars">Stars</button>
  </pr-tabs>
  <p role="tabpanel" id="notes" aria-labelledby="a">Watch the sky after dusk.</p>
  <p role="tabpanel" id="stars" aria-labelledby="b">Two stars so far.</p>
</section>
```

Before upgrade both panels are readable. Native buttons, links and inputs still work. Explicit classes keep the same styling during initial rendering. Without a class, registration adds it after connection. The browser controls form submission, validation and focus. Custom tags don't replace input elements. Use `<pr-button><button type="submit">Save</button></pr-button>`, or use the class alone. Put ARIA, form names, values and link destinations on the real control. A wrapper using `display: contents` still counts for CSS child combinators. In a nav or directly positioned layout, keep a direct native child with its class where a selector requires it.

## Modules and lifecycle

```js
import 'playroom-theme/native.css'
import 'playroom-theme/studio.css'
import { defineToast, defineDialog, defineTabs } from 'playroom-theme/elements'

defineTabs()
defineDialog()
defineToast()
```

Factories register just those tags. `definePlayroom('pr-tabs', 'pr-dialog')` registers a list, and `definePlayroom()` registers the full collection. These calls tolerate repeats and do nothing on a server without a custom element registry. Run them on the client too. There is no global registration on module import.

- Each public CSS class has a matching tag. Presentational parts such as `pr-card` and `pr-stack` share the existing cascade. Stateful parts such as `pr-tabs`, `pr-data`, `pr-toast`, `pr-picker` and `pr-dialog` bind helpers. A tag whose helper expects data still needs that data. Storage, geometry, history and other pure operations remain functions.
- `control` resolves to a direct child marked `data-pr-root`, the expected native child, an existing class root, or the host. The optional `controller` exposes the helper's methods. A dialog wraps a real `<dialog>`. Call `element.controller.open()` or `element.controller.close()` after upgrade.
- Set `element.options` to an object with helper options. Assign a new object to rebind. For example, `pr-connected` needs `{ project }`, `pr-catalog` needs `{ items, render }`, and `pr-direction` takes direction options. Preserve stable references on framework renders. Use `refresh()` after deep child changes. Removal calls the controller's cleanup. `manual` applies the style while leaving binding to existing app code.
- `tone` and `variant` mirror the corresponding data attributes. `disabled` forwards to a native child that supports it. Put disabled directly on the checkbox or radio inside a label. `active` and `columns` are zero-based selection and grid width respectively. `duration` uses milliseconds. `debug` enables diagnostics on supported bindings.
- Listen for bubbling `pr-ready` (control and controller), `pr-change` (value and args for a helper's change callback), `pr-error` (setup error), and `pr-image` (state and src). Text fields still dispatch native input and change events. Attach listeners before setting options to observe initial setup.

```html
<pr-toast role="status"></pr-toast>
<pr-picture preview="/images/tiny.webp">
  <picture>
    <source type="image/avif" srcset="/images/sky.avif">
    <img src="/images/sky.webp" width="640" height="320" alt="Clouds above the ridge">
  </picture>
</pr-picture>
```

```js
const toast = document.querySelector('pr-toast')
toast.addEventListener('pr-ready', () => {
  toast.controller.push('Note removed', {
    action: { label: 'Undo', run: restoreNote },
    dismiss: true,
  })
}, { once: true })
function restoreNote() { /* Restore your app state here. */ }
```

The preview is optional. Supply a small asset. Playroom waits for the real image and requests decoding, then reveals it. A failed source leaves the browser's alternative text available. Without JavaScript the real image remains visible. For a class-only implementation, put `<img data-preview alt="" src="…">` before the main image inside `.pr-picture` and call `picture(root)` from `playroom-theme/picture`. Call `destroy()` on removal.

## React 19 and TypeScript

[Run the strict React fixture](../test/frameworks/playroom.tsx) for a complete example of tabs, a confirmation dialog, a toast with Undo and `saveSlot`. It is a client entry. For server rendering create the storage owner after mounting. Register before rendering so object properties such as `options` reach the element. The optional import below adds JSX tags and CSS variables to React types. Playroom itself has no React dependency.

```tsx
import 'playroom-theme/elements/react'
import { defineButton } from 'playroom-theme/elements'
import type { Tone, Palette, PlayroomStyle } from 'playroom-theme/types'

defineButton()
const theme: Palette = 'midnight'
const tone: Tone = 'danger'
const style: PlayroomStyle = { '--pr-radius': '16px' }
export function Remove() {
  return <section data-playroom={theme} style={style}>
    <pr-button tone={tone}><button type="button">Remove</button></pr-button>
  </section>
}
```

For direct helpers, return a cleanup from the effect. For instance, `const binding = tabs(ref.current!)` followed by `return () => binding.destroy()`. A custom element already takes care of this. Avoid binding twice.

## Angular and Astro

[Angular fixture](../test/frameworks/angular.ts) shows a standalone wrapper with `CUSTOM_ELEMENTS_SCHEMA`, property binding via `[options]` and event binding via `(pr-change)`. Use the schema on the consuming component. Register the tags before bootstrapping. The direct compiler import in this test is for its bare esbuild harness.

[Astro fixture](../test/frameworks/src/pages/index.astro) renders the buttons on the server and registers `defineFavorite()` in a processed client script. It needs no framework island. Use `.js` for classic script paths and the extensionless module entry for named client imports.

See [the framework layout guide](frameworks.md) for React, Vue, Svelte and Astro layout components. For custom editor integrations, read `playroom-theme/custom-elements.json` or `playroom-theme/catalog.json`. The guide's **Explore classes, elements, tokens and utilities** search shows the native child and stylesheet for each element.
