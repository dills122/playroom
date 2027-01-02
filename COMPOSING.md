# Connect controls on a real page

Decide what the visitor is doing first. A choice can have several views. A command can run even when the current choice stays the same.

| I want to… | Start here | What belongs to my page |
| --- | --- | --- |
| Show a menu, a row of buttons and a panel for one key | [autoLinks](https://github.com/dills122/playroom/blob/main/docs/auto-links.md) | Give each option a stable string key |
| Coordinate several named choices or use the URL fragment | [linkControls](https://github.com/dills122/playroom/blob/main/docs/link-controls.md) | Supply controls and initial keys explicitly |
| Open a dialog, room or action from a drawing | [bindScene](https://github.com/dills122/playroom/blob/main/docs/connected.md) and [worlds](https://github.com/dills122/playroom/blob/main/docs/interactive-worlds.md) | Decide what each destination does |
| Filter or reorder a list, remove a favorite | [catalog](https://github.com/dills122/playroom/blob/main/docs/catalog-options.md) | Decide where focus goes if the current item disappears |
| Keep a saved filter through a redraw and remove the focused item | [Saved gallery](#build-a-saved-gallery) | Choose one host and a storage key |
| Wait until a custom element has a controller | [whenReady](https://github.com/dills122/playroom/blob/main/docs/web-components.md) | Provide any required options before waiting |
| Watch the change on one element and ignore nested changes | `onHost` from `playroom-theme/elements` | Choose an event, clean up on unmount |

## First working page

This is a complete page for an Astro project with `npm install playroom-theme`. Save it as `src/pages/index.astro`. For plain HTML, keep the markup and use the script tags below. The menus follow the same key even when the order differs.

```astro
---
import 'playroom-theme/native.css'
import 'playroom-theme/elements.css'
---
<main data-playroom="arcade">
  <section data-pr-scope>
    <pr-picker data-pr-link="channel" class="pr-nav" role="group" aria-label="Channel">
      <button type="button" data-key="red">Red</button>
      <button type="button" data-key="blue">Blue</button>
    </pr-picker>
    <label>Remote
      <select class="pr-input" data-pr-link="channel">
        <option value="blue">Channel 2</option>
        <option value="red" selected>Channel 1</option>
      </select>
    </label>
    <p>Now playing <output data-pr-output="channel">red</output></p>
    <section data-pr-panel="channel" data-key="red">Red studio</section>
    <section data-pr-panel="channel" data-key="blue" hidden>Blue studio</section>
  </section>
</main>
<script>
  import { definePicker } from 'playroom-theme/elements'
  import { autoLinks } from 'playroom-theme/auto-links'
  definePicker()
  const links = autoLinks(document, {
    onChange({ name, value, scope, signal }) {
      // One call per changed group. Use signal to cancel stale async work.
      console.log(name, value, scope, signal.aborted)
    },
  })
</script>
```

Plain HTML can serve the installed package’s `dist/` and `fonts/` together under `/playroom/`. Add these styles in the head, then put the three scripts after your markup. Pick one registration approach.

```html
<link rel="stylesheet" href="/playroom/dist/native.css">
<link rel="stylesheet" href="/playroom/dist/elements.css">
<script src="/playroom/dist/elements.js"></script>
<script src="/playroom/dist/auto-links.js"></script>
<script>
  const links = Playroom.autoLinks(document)
</script>
```

Choose Blue, then press Enter on Blue again. The second press keeps the same selection. Use `onChange` for saves and `render` for a custom drawing. Restoration, initialization and fallback can repaint without another save. A single press on a connected drawing emits `pr-activate`. A map's `pr-update` includes measurements during layout. Its `pr-change` is only a press that selects another place.

For a local file beside `node_modules`, change `/playroom/dist/` to `./node_modules/playroom-theme/dist/` in the stylesheet and script URLs. On a public site serve the package assets from your own static directory.

## Add a second copy or a child

[Run Treehouse Radio](https://dills122.github.io/playroom/docs/composing/index.html) and copy the complete page. It includes storage, two independent radio instances and a reconnect button.

Copy the whole scoped section. Call `autoLinks` just once for the document. Each copy can reuse the same names. For a widget with its own lifetime, mount it on its own root. It keeps its controls even inside a page that has an owner. Avoid mounting the same root twice or handing the same control to both linking helpers.

Replace the Red studio panel with this fragment. For a second channel, change the outer key to `blue` and start it hidden. An outer panel listens to its parent. The inner scope owns its controls. Keeping panels mounted preserves each channel's place.

```html
<section data-pr-panel="channel" data-key="red">
  <div data-pr-scope>
    <label>Episode
      <select class="pr-input" data-pr-link="episode">
        <option value="pilot">Pilot</option>
        <option value="rescue">Rescue</option>
      </select>
    </label>
    <output data-pr-output="episode">pilot</output>
  </div>
</section>
```

A picker owns its own buttons. Nested pickers and controls inside child scopes are separate. A dialog, catalog or favorite can hold choices or helpers, so a button there counts when it has `data-key`, or when the picker has nothing else to choose. A Close, Remove or Keep button without a key stays out of the way. A grid moves across every button. To exclude a Help button from a picker, put `data-pr-command` on it. For irregular markup, wrap only the intended controls in a direct child with `data-pr-root`. A scope goes **inside** a panel that listens outside it. A nested world uses a separate `data-pr-world` wrapper with `history: false`. Use unique HTML ids across the whole document.

## Choose when to draw or save

Use `change` or `pr-update` to draw, including when a component starts. Use `pr-change` to save a new visitor choice on one element. For a linked group, save in one place with `onChange` or `pr-link-change`. Selecting from code moves the other controls silently. Setting a native field’s `value` directly sends no event. Use `links.restore()` to move the group, including while a control is disabled.

`whenReady([picker], callback, { signal })` waits for element controllers. `links.whenReady('channel', callback, scope)` waits until the group has matching keys and supplies a ready group. Both return a function to cancel the wait. Register a fresh link owner for each mount. Passing an already aborted signal to a link owner creates an inert owner. The scene helpers `worlds` and `bindScene` require a live signal.

## Restore a group or replace its options

Wait for the **group** when restoring a choice before scripts finish loading. You can leave out the scope while the name appears in one place. With two copies, pass each copy’s scope element, or the call warns and does nothing. A wait already under way ends the same way if a second copy appears. Register once per instance.

```js
const tv = document.querySelector('[data-pr-scope]')
const stop = links.whenReady('channel', () => {
  links.restore('channel', 'blue', tv)
}, tv)
```

If changing the parent also replaces its child's choices, finish rendering **all** of the child's inputs first. The parent callback only guarantees the parent group is up to date. For a dynamic channel, use one surviving inner scope and reconcile after the DOM update.

```js
const strip = tv.querySelector('[data-pr-panel="channel"] [data-pr-scope]')
// Run after your framework has committed the new options.
const episode = links.refresh('episode', strip)
if (episode.status === 'ready') console.log(episode.value)
else console.warn(episode.message)
```

Use the same keys on every input in the group, including both map orientations. Supply a string array to `pr-sequence.options.items` and look up the actual record with the selected ID. A name can change while its ID stays stable. Use `render` to display a friendly label instead of putting a mutable title in storage.

Keep one control mounted if you want to preserve a surviving key. Replacing a picker's buttons and calling the group's scoped refresh after the DOM commit is enough. If every control is replaced, explicitly restore your saved choice. A full `links.refresh()` rescans all groups. Validate that a saved child belongs to the saved parent before restoring either. Populate the child's options in your render path, since a silent restore skips the save callback.

When a selected key disappears, Playroom tries the first native menu’s explicit default and then the first key in the first control enabled in every view. For a product-specific default, refresh the group and restore your preferred key explicitly.

### Retire an option

In the first plain HTML example, add this button and script after the setup scripts. Choose Blue, then retire it. Red becomes active and the change counter in your app should stay put. Remove the same key from every view **in the same update**. Keep the scope and surviving controls mounted.

```html
<button type="button" class="pr-button" id="retire">Retire Blue</button>
<script>
  const removeBlue = document.querySelector('#retire')
  removeBlue.onclick = () => {
    const radio = document.querySelector('[data-pr-scope]')
    radio.querySelector('[data-pr-link="channel"] button[data-key="blue"]').remove()
    radio.querySelector('select[data-pr-link="channel"] option[value="blue"]').remove()
    radio.querySelector('[data-pr-panel="channel"][data-key="blue"]').remove()
    const result = links.refresh('channel', radio)
    removeBlue.textContent = result.status === 'ready' ? 'Playing ' + result.value : result.message
    removeBlue.disabled = true
  }
</script>
```

## Replace the buttons with a drawing

In the first example replace the picker with `<pr-connected data-pr-link="channel" role="group" aria-label="Studios"></pr-connected>`. Keep the menu and panels. Add `connected.css` alongside the other styles. For plain HTML put this script before the two external scripts. With modules use `defineConnected()` in place of `definePicker()`.

```js
const map = document.querySelector('pr-connected')
const sign = (key, label, x, y) => ({
  key, label, type: 'control', x, y, width: 118, height: 60,
})
map.options = {
  tallWhen: '(orientation: portrait)',
  project: {
    format: 'playroom-connected', version: 1, title: 'Studios', parameter: 'Dial', value: 50,
    wide: { width: 440, height: 160, layers: [
      sign('red', 'Red', 100, 80), sign('blue', 'Blue', 320, 80),
    ] },
    tall: { width: 220, height: 300, layers: [
      sign('blue', 'Blue', 110, 210), sign('red', 'Red', 110, 90),
    ] },
  },
}
```

Use the same keys even if the positions or order change. Listen for `pr-activate` on the map if pressing the same sign should reopen a dialog. Use the group's change callback to save only a different selection. The drawing fills its parent. Limit the width on a large screen with `pr-connected { display: block; width: min(100%, 42rem); margin-inline: auto }`.

## Open a searchable directory

Here is a complete standalone Astro page. Use a command for opening the directory. Press Escape from Close to return focus to the opener. Inside a populated search field the browser may use the first Escape to clear the text. The catalog owns the search field and the results, while your page provides the links and decides which fields are searchable.

```astro
---
import 'playroom-theme/native.css'
import 'playroom-theme/elements.css'
---
<main data-playroom="garden" data-pr-scope>
  <button type="button" class="pr-button" data-pr-open="directory">Find a studio</button>
  <pr-dialog id="directory">
    <dialog class="pr-dialog pr-stack" aria-labelledby="studios">
      <h2 id="studios" class="pr-heading">Studios</h2>
      <label>Find <input class="pr-input" type="search" autofocus /></label>
      <pr-catalog class="pr-stack">
        <a href="#red">Red studio</a>
        <a href="#blue">Blue studio</a>
      </pr-catalog>
      <button type="button" class="pr-button" data-pr-close>Close</button>
    </dialog>
  </pr-dialog>
</main>
<script>
  import { defineCatalog, defineDialog } from 'playroom-theme/elements'
  import { bindDialogs } from 'playroom-theme/dialogs'
  const shelf = document.querySelector('pr-catalog')
  if (shelf) {
    const items = Array.from(shelf.querySelectorAll('a'), link => ({
      id: link.href, title: link.textContent, link,
    }))
    shelf.options = {
      items, search: document.querySelector<HTMLInputElement>('input[type=search]'),
      searchFields: ['title'], render: (item: typeof items[number]) => item.link,
    }
  }
  defineCatalog()
  defineDialog()
  const dialogs = bindDialogs()
</script>
```

For plain HTML, use the same two stylesheets and the `main` from this example. Replace the script with the following. Set your own destination URLs. In a mounted widget pass the wrapper to `bindDialogs(wrapper)` and call `dialogs.destroy()` on unmount.

```html
<script>
  const shelf = document.querySelector('pr-catalog')
  const items = Array.from(shelf.querySelectorAll('a'), link => ({
    id: link.href, title: link.textContent, link,
  }))
  shelf.options = {
    items, search: document.querySelector('input[type=search]'),
    searchFields: ['title'], render: item => item.link,
  }
</script>
<script src="/playroom/dist/elements.js"></script>
<script src="/playroom/dist/dialogs.js"></script>
<script>const dialogs = Playroom.bindDialogs()</script>
```

## Use a controller directly

Use `whenReady` for independently controlled elements. The callback receives controllers in input order. A ready element and a ready group represent different things. Calling `select()` on one member of a linked group moves the whole group and reports no change. Use the owner's `restore` to set a group by key.

```ts
import { whenReady, onHost } from 'playroom-theme/elements'
const picker = document.querySelector('pr-picker')!
const life = new AbortController()
const options = { signal: life.signal }
whenReady([picker], choices => console.log(choices.index), options)
onHost(picker, 'pr-change', ({ value, args }) => {
  console.log(value.toFixed(), args[1].dataset.key)
}, options)
// On unmount, life.abort()
```

An ordinary bubbling `pr-change` can come from a child. `onHost` ignores it and provides the host's own detail type. `pr-link-change` bubbles after linked values agree, and `onHost` on any control in the group hears it. Use one place to save, either a parent listener for that event or `onChange`. [When a change event fires](https://github.com/dills122/playroom/blob/main/docs/events.md) lists every case.

## Host the same markup in a framework

Use the imports in the first example and define your tags once on the client. Create a new owner for each mount. HTML attributes hold keys and labels. Assign structured objects and callbacks as properties.

```js
// React 19. root is a ref to the wrapper.
useEffect(() => {
  const owner = autoLinks(root.current)
  return () => owner.destroy()
}, [])

// Vue. root is a template ref.
let owner
onMounted(() => { owner = autoLinks(root.value) })
onBeforeUnmount(() => owner?.destroy())

// Angular. root is a ViewChild ElementRef. Use CUSTOM_ELEMENTS_SCHEMA.
class ChannelView {
  ngAfterViewInit() { this.owner = autoLinks(this.root.nativeElement) }
  ngOnDestroy() { this.owner?.destroy() }
}
```

In Astro with client-side navigation, create the owner on `astro:page-load` and destroy it on `astro:before-swap`. In React use a post-commit effect for a child refresh, in Vue wait for `nextTick()`, and in Angular use the render callback. Avoid arbitrary delays. Keep fetching, URL policy and data persistence in your app.

### A complete React 19 component

Use this in a client module. Each instance owns its wrapper. The menu is uncontrolled, so React and Playroom never compete to set the value. A Strict Mode cleanup releases the current owner before React mounts again.

```tsx
import { useEffect, useRef, useState } from 'react'
import type {} from 'playroom-theme/elements/react'
import { definePicker } from 'playroom-theme/elements'
import { autoLinks } from 'playroom-theme/auto-links'
import 'playroom-theme/native.css'
import 'playroom-theme/elements.css'

definePicker()
export function Counter() {
  const host = useRef<HTMLElement>(null)
  const [changes, count] = useState(0)
  useEffect(() => {
    if (!host.current) return
    const owner = autoLinks(host.current, {
      onChange() { count(n => n + 1) }
    })
    return () => owner.destroy()
  }, [])

  return <section ref={host} data-playroom="garden">
    <pr-picker data-pr-link="flavor" role="group" aria-label="Flavor">
      <button type="button" data-key="mint">Mint</button>
      <button type="button" data-key="berry">Berry</button>
    </pr-picker>
    <select aria-label="Flavor menu" data-pr-link="flavor" defaultValue="mint">
      <option value="berry">Berry</option>
      <option value="mint">Mint</option>
    </select>
    <output data-pr-output="flavor" />
    <span>Changes · {changes}</span>
  </section>
}
```

## Build a saved gallery

In this tiny postcard gallery you can keep two pictures, switch to **Saved**, refresh and remove both with the keyboard. The picker and the menu share a single filter. The list owns focus recovery. A save slot holds only the filter and the picture IDs.

### 1. Write one mount function

Save this as `gallery.js`. The host supplies the four helpers, so the same file works with ordinary script tags and a bundler. The markup is static. Fill in your own pictures using stable IDs, and give each gallery its own storage key.

```js
export function mountGallery(root, { autoLinks, catalog, collection, saveSlot }, key) {
  root.innerHTML = `
    <h2 class="pr-heading">My postcards</h2>
    <pr-picker class="pr-nav" data-pr-link="view" role="group" aria-label="Show postcards">
      <pr-grid columns="2">
        <button type="button" data-key="all">All</button>
        <button type="button" data-key="saved">Saved</button>
      </pr-grid>
    </pr-picker>
    <label>Show
      <select class="pr-input" data-pr-link="view">
        <option value="all">All pictures</option>
        <option value="saved">Saved pictures</option>
      </select>
    </label>
    <output aria-live="polite"></output>
    <div class="pr-cluster"></div>
    <p hidden>No saved postcards. Choose All to keep one.</p>
    <p class="pr-notice" role="status" hidden></p>`

  const pictures = [
    { id: 'moon', title: 'Moonlit hill' },
    { id: 'fox', title: 'Woodland' },
    { id: 'tug', title: 'Harbor' },
  ]
  const find = selector => root.querySelector(selector)
  const slot = saveSlot(key, { view: 'all', kept: [] }, {
    sets: ['kept'], notice: find('[role=status]'),
  })
  const kept = collection(pictures.map(p => p.id), { owned: slot.data.kept })
  const cards = catalog(pictures, {
    list: find('.pr-cluster'), total: find('output'), empty: find('p'),
    saved: kept,
    focusOnRemove: ({ next, previous }) => next || previous || find('select'),
    render(picture) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'pr-button'
      button.dataset.action = 'keep'
      button.textContent = 'Keep ' + picture.title
      button.setAttribute('aria-pressed', String(kept.has(picture.id)))
      button.onclick = () => {
        kept.toggle(picture.id)
        slot.save()
        cards.replace()
      }
      return button
    },
  })

  const links = autoLinks(root, {
    render({ value }) { cards.update({ onlySaved: value === 'saved' }) },
    onChange({ value }) {
      slot.data.view = value
      slot.save()
    },
  })
  links.whenReady('view', () => links.restore('view', slot.data.view))

  return () => {
    links.destroy()
    cards.destroy()
    root.replaceChildren()
  }
}
```

`pr-grid` handles arrow keys. The enclosing picker owns both choices, so only the picker and select need `data-pr-link`. The filter's first render calls `cards.update()`. A classic `catalog()` waits for that first call. A `pr-catalog` element performs its first update when it mounts. `cards.replace()` draws the current selection again without losing the filter.

If some buttons can become unavailable, use `<pr-grid columns="2" skip-unavailable>` or `grid(root, 2, { skipUnavailable: true })` to let arrows continue past them. Keep the focused button mounted when possible. The grid maintains one way back in with Tab. Replacing the focused node itself can leave focus on the document. If a redraw must move focus, choose its destination in your page.

Count calls to `save()` separately from storage writes. A silent restore changes the screen without saving. Changing back to the value already in storage can call `save()` once and write nothing.

### 2. Choose one host

**Plain HTML.** Serve the page and `gallery.js` together. Copy the package’s `dist/` and `fonts/` folders into `/playroom/` on your server. For a widget removed without navigation, call `stop()` before removing its host.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>My postcards</title>
<link rel="stylesheet" href="/playroom/dist/native.css">
<link rel="stylesheet" href="/playroom/dist/elements.css">
<main data-playroom="garden" class="pr-stack"></main>
<script src="/playroom/dist/elements.js"></script>
<script src="/playroom/dist/collection.js"></script>
<script src="/playroom/dist/progress.js"></script>
<script src="/playroom/dist/auto-links.js"></script>
<script type="module">
  import { mountGallery } from './gallery.js'
  const stop = mountGallery(document.querySelector('main'), Playroom, 'cards.v1')
  window.addEventListener('pagehide', event => {
    if (!event.persisted) stop()
  })
</script>
</html>
```

**Astro.** Install `playroom-theme`. Put the module at `src/gallery.js` and this page at `src/pages/gallery.astro`. The wrapper cleans up when Astro swaps the page, including client-side navigation.

```astro
---
import 'playroom-theme/native.css'
import 'playroom-theme/elements.css'
---
<postcard-shelf data-playroom="garden" class="pr-stack"></postcard-shelf>
<script>
  import { definePicker, defineGrid } from 'playroom-theme/elements'
  import { autoLinks } from 'playroom-theme/auto-links'
  import { collection, catalog } from 'playroom-theme/collection'
  import { saveSlot } from 'playroom-theme/progress'
  import { mountGallery } from '../gallery.js'

  defineGrid()
  definePicker()
  class PostcardShelf extends HTMLElement {
    stop?: () => void
    connectedCallback() {
      this.stop = mountGallery(this, { autoLinks, collection, catalog, saveSlot }, 'cards.v1')
    }
    disconnectedCallback() { this.stop?.() }
  }
  if (!customElements.get('postcard-shelf')) customElements.define('postcard-shelf', PostcardShelf)
</script>
```

**React 19.** Put this client component beside `gallery.js`. React owns the empty wrapper. The effect owns its contents and returns the cleanup function for unmounts and development remounts.

```tsx
'use client'
import { useEffect, useRef } from 'react'
import { defineGrid, definePicker } from 'playroom-theme/elements'
import { autoLinks } from 'playroom-theme/auto-links'
import { collection, catalog } from 'playroom-theme/collection'
import { saveSlot } from 'playroom-theme/progress'
import { mountGallery } from './gallery.js'
import 'playroom-theme/native.css'
import 'playroom-theme/elements.css'

export function PostcardGallery() {
  const host = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!host.current) return
    defineGrid()
    definePicker()
    return mountGallery(host.current, { autoLinks, collection, catalog, saveSlot }, 'cards.v1')
  }, [])
  return <section ref={host} className="pr-stack" data-playroom="garden" />
}
```

### 3. Check the handoff

| Try it | Expected behavior |
| --- | --- |
| Keep Moonlit hill and Woodland, then choose Saved | Both filters agree. The output reads `2 of 3`. Each toggle and the filter change save once. |
| Reload and press Saved again | `links.whenReady` restores the saved filter. Initial rendering, restoration and the repeat press add no writes. |
| Press Enter on Keep Moonlit hill | The tile disappears. Focus follows the matching `data-action` on Woodland. |
| Press Enter again | The empty message appears. Focus moves to the menu so you can switch back to All. |
| Remove and mount the host again | The cleanup releases listeners. A new choice triggers one save. |

### Address and save signals

Use `autoLinks` for the saved view above. If you want the address bar to follow a picture, use [explicit links](https://github.com/dills122/playroom/blob/main/docs/link-controls.md#share-a-picture) with `hash` instead. The [Postcard example](https://github.com/dills122/playroom/blob/main/examples/post/index.html) uses `onAddress` to warn when the browser temporarily refuses a write. A new picture appears immediately. Wait for the address to catch up before copying the link.

A deferred save can check `signal.aborted` just before committing. With `autoLinks`, replacing a picker preserves that save while another partner, the same scope and the selected key survive. A new choice, successful restore or teardown retires the work. If an operation must survive unmounting, give it a separate lifetime in the host.

## Check your work

1. Duplicate the widget. Click a child and check the other copy stays put.
2. Change the same choice twice. Check the save counter advances once.
3. Reorder controls, replace options, press Back and rotate a map. Check the value in the callback as well as the final screen.
4. Use the keyboard to remove the focused result, then the last one. Set `focusOnRemove` on a catalog if the default browser focus loss would strand the user.
5. Inspect `links.groups` or pass `{ links }` to [inspect](https://github.com/dills122/playroom/blob/main/docs/devtools.md). A waiting group may need a partner, options, registration or a different scope. Destroy the owner before mounting it again.
