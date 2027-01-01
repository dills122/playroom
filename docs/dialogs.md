# Open a dialog from a button

Give the button a `data-pr-open` value that matches the **outer** `pr-dialog` ID. Put a native `dialog` inside. Its accessible name comes from the heading, and the browser handles Escape.

```html
<main data-playroom="shelf" data-pr-scope>
  <button type="button" class="pr-button" data-pr-open="letter">Open letter</button>
  <pr-dialog id="letter">
    <dialog class="pr-dialog pr-stack" aria-labelledby="subject">
      <h2 class="pr-heading" id="subject">Dear Earth,</h2>
      <p>Look up tonight and wave if you see the moon!</p>
      <button type="button" class="pr-button" data-pr-close>Back to inbox</button>
    </dialog>
  </pr-dialog>
</main>
```

Register the component and bind the controls once in the client. An Astro page can import the CSS in its frontmatter and put the JavaScript in a `<script>`.

```js
import 'playroom-theme/playroom.css'
import 'playroom-theme/elements.css'
import { defineDialog } from 'playroom-theme/elements'
import { bindDialogs } from 'playroom-theme/dialogs'

defineDialog()
const binding = bindDialogs()
```

Using classic scripts? Link `dist/playroom.css` and `dist/elements.css`, load `dist/elements.js` and `dist/dialogs.js`, then call `Playroom.bindDialogs()`. A native `<form method="dialog">` also works for closing.

## Keep the letter readable without JavaScript

[Moon Mail](../starters/moon-mail/index.html#letter) uses a native disclosure instead of a second copy of the message. Replace the button and window in the first example with this pair.

```html
<details>
  <summary class="pr-button" data-pr-open="letter">Open letter</summary>
  <div class="pr-stack" data-pr-content>
    <h2 class="pr-heading" id="subject">Dear Earth,</h2>
    <p>Look up tonight and wave if you see the moon!</p>
  </div>
</details>
<pr-dialog id="letter">
  <dialog class="pr-dialog pr-stack" aria-labelledby="subject">
    <button type="button" class="pr-button" data-pr-close>Back to inbox</button>
  </dialog>
</pr-dialog>
```

The summary expands inline until the dialog is ready. An open letter stays open if the script arrives while someone is reading. Once the reader folds it shut, the next click or keyboard press opens the window. The helper moves the direct `data-pr-content` child into the dialog and puts it back on close. Use ordinary HTML content for this pattern. For framework-managed children that must stay mounted in one location, use the first example.

## Share a reader across several letters

Repeat the `details` block for each message, keeping one `pr-dialog`. Give each summary a distinct `data-key` and the same `data-pr-open`. Put `aria-labelledby` on each `data-pr-content` block pointing to its own unique heading ID. The window borrows that label while open. Its previous label returns on close.

```js
bindDialogs(document, {
  onActivate({ opener }) {
    opener?.querySelector('.pr-chip')?.removeAttribute('hidden')
  }
})
```

[Moon Mail](../examples/moon-mail/src/pages/index.astro) uses this to reveal a Read label only when a letter opens successfully. The callback receives the same `{ id, key, discovery, opener }` fields as [Worlds](interactive-worlds.md#several-routes-into-one-window). A replacement summary with the same key takes priority over unrelated triggers when focus needs restoring.

## Scopes, focus and cleanup

- A trigger needs exactly one `pr-dialog` with its ID in the scope. With two or more it does nothing and logs [`PR-W1`](wiring-warnings.md#pr-w1-an-id-is-used-twice).
- `bindDialogs(root, options)` accepts a document, element or shadow root. It defaults to the current document. A trigger and its host share their nearest `data-pr-scope` inside that boundary. Use unique IDs, even across scopes.
- The binding handles controls added later and either registration order. It adds `aria-haspopup="dialog"` to ready triggers when missing. Call `binding.refresh()` if you need the hints updated synchronously after editing the markup.
- `data-pr-close` closes the containing wrapped dialog. [Worlds](interactive-worlds.md) can still open native dialogs by their own IDs on the same page. Give each target one owner.
- Focus normally returns to the original control. If focus was lost, the helper tries `returnTarget(id, opener)` when provided, then a matching trigger in the same scope. Keyboard users can continue from a replacement button after a redraw.
- Call `binding.destroy()` before unmounting, or pass `{ signal: controller.signal }` and abort it. Cleanup closes windows opened by this binding, returns borrowed content and removes the listeners and hints it added.
