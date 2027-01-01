# Restoring a picker and a sequence

A picker marks a button as pressed. A sequence moves through a list and can update a caption, counter and navigation buttons. When a visitor returns with Back, restore both controls before showing the editor. A silent restore keeps a save callback from overwriting a draft.

## When does `change` run?

| Action | Picker | Sequence with a nonempty list |
| --- | --- | --- |
| Mount | Marks the initial button silently | Selects the initial item and calls `change(item, index)`. Set `initial: false` to wait. |
| Pointer, Enter or Space | Each click calls `change(index, button, event)`, even on the pressed choice | Previous and Next call `change` when they select an item. A custom end action runs on the last Next press. |
| Arrow key with `grid` | Moves focus only | No built-in arrow binding |
| `.select(i)` | Silent. The original callable form `pick(i)` works too. | Calls `change`, even for the same index |
| Restore from Back | `.selectKey(key)` or `.select(i)` | `.select(i, { silent: true })` |

On `pr-picker` and `pr-sequence`, each of these `change` calls also emits `pr-update`. `pr-change` is narrower: the visitor chose something new. Save on that. See [when a change event fires](events.md).

The picker updates `aria-pressed` and its read-only `.index` before handing your callback the original click event. You can inspect `event.detail` during the callback. A zero click count can come from keyboard activation or a scripted click. Existing two-argument callbacks still work. The separate `buttons()` helper continues to call `activate(index, button)`.

On an unlinked picker, use `pick.select(-1)` to clear every button. The index is then `-1`. A linked picker always keeps one shared key. To coordinate two pickers yourself, call `other.selectKey(button.dataset.key)` from the first picker's callback. It reads the bound buttons' current `data-key` values and selects the first exact string match silently. It returns `true` on success. A missing key returns `false` and leaves the selection alone. Rebind after adding, removing or reordering buttons.

Silent sequence selection still updates `.index`, `caption`, `position`, disabled states and the final button label. Only that call skips `change`. Render any app-owned artwork yourself during restoration.

## A postcard with a deep link

Open this page at `#pond` to start with the pond picture. The greeting stays visible without JavaScript. The controls appear after both helpers are ready. Each press adds a history entry so Back can restore the previous picture and greeting together.

```html
<article>
  <h1 id="greeting">Hello!</h1>
  <p id="house">A blue house under a sunny sky</p>
  <p id="pond" hidden>A duck paddling across the pond</p>
</article>
<section id="editor" aria-label="Edit your card" hidden>
  <div id="pictures" role="group" aria-label="Picture">
    <button type="button" data-key="house">Blue house</button>
    <button type="button" data-key="pond">Pond</button>
  </div>
  <button type="button" id="next">Next greeting</button>
</section>
```

Use these package imports in a bundled module.

```js
import { picker, grid } from 'playroom-theme/playroom'
import { sequence } from 'playroom-theme/sequence'

const get = (id) => document.getElementById(id)
const pictures = get('pictures')
const art = [get('house'), get('pond')]
const lines = ['Hello!', 'Wish you were here!', 'See you soon!']
const show = (index) => art.forEach((picture, i) => { picture.hidden = i !== index })
const pick = picker(pictures, 0, (index) => {
  show(index)
  remember()
})
const arrows = grid(pictures, 2)
const greeting = sequence({
  items: lines,
  initial: false,
  caption: get('greeting'),
  next: get('next'),
  end: 'wrap',
  change: remember,
})

function remember() {
  const hash = '#' + art[pick.index].id
  history.pushState({ greeting: greeting.index }, '', hash)
}
function restore() {
  if (!pick.selectKey(location.hash.slice(1))) pick.select(0)
  show(pick.index)
  const line = history.state?.greeting
  greeting.select(Number.isInteger(line) && lines[line] ? line : 0, { silent: true })
}
restore()
window.addEventListener('popstate', restore)
get('editor').hidden = false
```

Try ArrowRight from Blue house. Focus moves to Pond while the house stays pressed. Press Space, then Next greeting. Back should return to Pond with “Hello!” and leave Forward available. If you remove the editor in a single-page app, remove the `popstate` listener and call `destroy()` on `arrows`, `pick` and `greeting`.

Using [Web Components](web-components.md)? Set `active` in the picker's options and `initial: false` in the sequence's options. Wait until both hosts have a `.controller` before calling the same restore methods. A bubbling `pr-ready` event can come from either host.
