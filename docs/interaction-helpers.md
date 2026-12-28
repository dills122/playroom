# Interaction helpers

Start with HTML and the base stylesheet. Bind a helper once the corresponding DOM nodes exist. The examples use a bundler that accepts CSS imports and ES modules. With Tailwind, use the same stylesheet paths in your CSS entry alongside `@import "playroom-theme"`. With plain HTML, copy the full page from any linked guide. Its scripts expose `Playroom` in the browser.

```js
import 'playroom-theme/playroom.css'
```

Put the controls under a theme such as `<main data-playroom="arcade">`. Each section below can run independently.

## Pick one item and move with arrows

```html
<div id="tools" class="pr-cluster" role="group" aria-label="Drawing tool">
  <button type="button" class="pr-button">Pencil</button>
  <button type="button" class="pr-button">Brush</button>
</div>
<output id="selection">Pencil</output>
```

```js
import { grid, picker } from 'playroom-theme/playroom'

const tools = document.querySelector('#tools')
const selection = document.querySelector('#selection')
const select = picker(tools, 0, (_, button) => {
  selection.textContent = button.textContent
})
const arrows = grid(tools, 2)

function unmount() {
  arrows.destroy()
  select.destroy()
}
```

Arrow keys move focus. Enter and Space activate the focused button. Calling `select(1)` updates the pressed state without firing the change callback. The two cleanup methods restore the original `tabindex` and `aria-pressed` values. Run `unmount` before rebinding a changed set of buttons.

For a [station dial](components/index.html#dial-hand), Tab enters on the selected station. Arrow keys select the next enabled station. Home and End jump to the first and last, and Tab leaves the group.

## Add commands as tools become available

```html
<button class="pr-button" id="find">Find a tool</button>
<dialog class="pr-command" aria-label="Drawing tools">
  <input type="search" class="pr-input" aria-label="Find a tool">
  <button class="pr-button" data-command="pencil">Pencil</button>
  <p role="status"></p>
</dialog>
<output id="tool">Pencil</output>
```

```js
import 'playroom-theme/studio.css'
import { commands } from 'playroom-theme/studio'

const dialog = document.querySelector('dialog')
const menu = commands(dialog, {
  run(id, button) {
    document.querySelector('#tool').textContent = button.textContent
  }
})
document.querySelector('#find').onclick = menu.open

const eraser = document.createElement('button')
eraser.dataset.command = 'eraser'
eraser.className = 'pr-button'
eraser.textContent = 'Eraser'
dialog.querySelector('[role=status]').before(eraser)
```

The [command finder](components/index.html#command) filters buttons inserted while open, including changes to their labels. The search box and dialog stay mounted. If you need the updated results in the same synchronous task, call `menu.refresh()` after inserting the buttons. Call `menu.destroy()` to disconnect the observer and close the dialog.

## Offer Undo in a toast

```html
<p id="drawing">Moon sketch</p>
<button class="pr-button" id="remove">Remove drawing</button>
<div class="pr-toast" role="status" id="notices"></div>
```

```js
import 'playroom-theme/studio.css'
import { toastQueue } from 'playroom-theme/studio'

const notices = toastQueue(document.querySelector('#notices'), { dismissLabel: 'Close' })
const drawing = document.querySelector('#drawing')
document.querySelector('#remove').onclick = () => {
  if (drawing.hidden) return
  drawing.hidden = true
  notices.push('Drawing removed', {
    action: {
      label: 'Undo',
      run() {
        drawing.hidden = false
        notices.push('Restored')
      }
    }
  })
}
```

A [plain toast](components/index.html#toast) lasts 3 seconds by default. Set `duration` in milliseconds on the queue or on an individual message. An action stays available until activated or dismissed. If another message is waiting, the action first gets the queue's default duration, then makes way. It never does so while someone's pointer or keyboard focus is on it. Set `duration: 0` on the message if it must hold back later ones, or a positive duration to remove it on time. `dismiss: true` adds a close button to a plain message. `duration: 0` waits indefinitely. Use `notices.dismiss()` to advance one item or `notices.destroy()` to dispose of the queue.

The helper writes text, including the labels. An open modal gets a temporary status region inside the dialog so the action stays reachable. The original host remains mounted. If the dialog closes, the current message returns to the host. Keep essential instructions and form errors visible near the corresponding control.

## Reserve space before a scene loads

`directionRatio(options, width, viewport?)` can run during server rendering. Use the expected **board width** in CSS pixels. For rules that depend on the viewport, pass the expected viewport width and height separately.

```js
import { directionRatio } from 'playroom-theme/direction'

export const layout = {
  phone: { ratio: 80 },
  wide: { ratio: 180 },
  fluid: true
}
const ratio = directionRatio(layout, 600, { width: 900, height: 720 })
export const style = ratio ? '--pr-reserve-ratio:' + ratio : ''
```

Render that style in the initial HTML. At 600 pixels wide, the example predicts an aspect ratio of 1.3. Layout ratios use hundredths, so a layout value of 180 becomes 1.8 in CSS. The default is 1.65. If you override `--pr-ratio`, supply the corresponding layout ratio explicitly for server rendering.

```html
<nav class="pr-composition" id="map" aria-label="Island"
     style="width:min(100%,600px);--pr-reserve-ratio:1.3">
  <a class="pr-anchor pr-button" data-key="cove" href="#cove">Cove</a>
  <a class="pr-anchor pr-button" data-key="tower" href="#tower">Tower</a>
</nav>
```

```js
import 'playroom-theme/composition.css'
import 'playroom-theme/direction.css'
import 'playroom-theme/activities.css'
import { direction } from 'playroom-theme/direction'
import { connect } from 'playroom-theme/activities'
import { layout } from './island-layout.js'

const map = document.querySelector('#map')
const scene = direction(map, { ...layout, debug: true })
const route = connect(map, {
  points: ['cove', 'tower'],
  layer: 1,
  debug: message => console.warn(message)
})

function unmount() {
  route.destroy()
  scene.destroy()
}
```

Save the first snippet as `island-layout.js` or import your shared layout configuration from its existing module. For a known list layout `directionRatio` returns `undefined`. Omit the property in that case. If width varies, set `--pr-reserve-ratio` at the same breakpoints as your layouts. This predicts the initial frame. The real board may choose a fallback after measuring images, fonts and controls.

**Before the script runs,** a board with an inline `--pr-reserve-ratio` keeps exactly that height. If its links need more room, it scrolls. On a phone, that can put some of them out of sight for a moment. If you set the property in a stylesheet, the height is a minimum and the board grows instead.

- The reservation ends when `data-arranged` or `data-fallback` appears. A board that falls back to rows grows to show every link.
- While a picture is loading (`data-fallback="image"`), the reserved height is a minimum.
- With scripts turned off, the board grows. If scripts are on but yours fails to load, the board stays a scrolling box. Leave the property out where that matters more than a steady first frame.

Set the connector's `layer` to stack it above full-board artwork. For a CSS default, set `--pr-connection-layer` on the board. The inline option takes precedence. Enable `debug: true` in development or supply a diagnostic callback to catch missing anchors, unknown keys or a board that has yet to arrange. Both helpers are quiet by default.

## Run a pattern game

```html
<div id="lights" class="pr-cluster">
  <button class="pr-button" id="start">Start</button>
  <button class="pr-anchor pr-button pr-light-pad">1</button>
  <button class="pr-anchor pr-button pr-light-pad">2</button>
  <output id="display">0</output>
  <p role="status">Press Start to play.</p>
</div>
```

```js
import 'playroom-theme/activities.css'
import { pattern } from 'playroom-theme/activities'

const lights = document.querySelector('#lights')
const game = pattern(lights, {
  start: lights.querySelector('#start'),
  screen: lights.querySelector('#display'),
  message: lights.querySelector('[role=status]'),
  messages: {
    watch: 'Watch the numbers.',
    turn: 'Your turn.',
    go: 'Tap',
    continue: n => n + ' correct. Keep going.',
    win: score => 'You matched ' + score + '!',
    miss: expected => 'Try number ' + expected + ' next time.',
    points: score => score + ' stars'
  },
  round({ success, score, expected }) {
    console.log({ success, score, expected })
  }
})
```

Override only the prompts you need. The `round` callback runs once on a complete match or a miss. `expected` is the one-based number of the final target. A miss resets `score` to zero. `game.destroy()` stops playback and removes the input listeners.

## More working examples

Each guide includes the markup, script and required imports. Try the interaction before copying it.

| Guide | Try this |
| --- | --- |
| [Repeat the lights](components/index.html#pattern) | Play a second round and watch the longest run. |
| [Match a pair](components/index.html#match) | Match the last two pads with Enter. Focus advances to Reset or to the board if there is no reset button. |
| [Place stickers](components/index.html#place) | Add a sticker, move it with the arrow keys and undo the move. |
| [Undo and redo](components/index.html#history) | Branch the edit history after undoing a change. |
| [Timed steps](components/index.html#timeline) | Stop the countdown and start again. |
| [Make a picture strip](components/index.html#storyboard) | Choose three tickets, play them and clear the strip. |
| [Scene actions](components/index.html#actions) | Switch on a torch, then count shells. |
| [Text directory](components/index.html#directory) | Switch to text controls and follow the same destinations. |
| [Move a panel](components/index.html#movable) | Use Shift with the arrow keys, then Home to reset. |
| [Fit to screen](components/index.html#fit-screen) | Toggle the size of a canvas while keeping its footer readable. |
| [Linked pages](components/index.html#page-links) | Switch sections with a fragment link, then use Back. |

When a view unmounts, call `destroy()` on its controllers. The `pages` helper returns a cleanup function directly. The `history` helper has no DOM listeners or timers.
