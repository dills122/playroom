# Interactive worlds

A world is a set of rooms on one page. Each room can contain ordinary HTML, an illustrated scene, or its own connected drawing. The first room is home. A sign in the drawing and a text link can both open the same room.

[Try the three sites](../worlds/index.html) and switch to **Layout studies** to compare them with the six designs behind them. The diagrams describe the original arrangements. The illustrations and activities in the new sites are original.

| Example | Historical layouts | Try it |
| --- | --- | --- |
| [Planetarium Plaza](../worlds/plaza/index.html) | Generation Girl and Arthur, 2000 | Visit a planet and go Back. The tilt stays put. Collect the room stamps. |
| [The Curious Cabinet](../worlds/cabinet/index.html) | J.K. Rowling, 2004 and Zoboomafoo, 1999 | Enter through the illustrated cabinet or the text links. Try the moon door. |
| [Channel 99](../worlds/channel-99/index.html) | Cyberchase, 2003 and 4Kids TV, 2006 | Pick an episode ending. Change channels, then reopen the guide. |

[Connect an illustrated map](scene-links.md) to this world with `bindScene`. A visit through the text menu counts toward the same progress as a visit through the picture.

## Make a site without writing JavaScript

1. [Open eight linked planets](research/layout-lab/connected.html#orbit?rooms=1). A saved drawing stays protected. Choose the linked variation if the editor offers a choice.
2. Open **Link rooms**. Pick a sign, edit the title and text, choose a next stop and press **Save link**. Signs with a matching key can share that link across wide and tall layouts.
3. Select another sign. Give it an existing ID to share its content, or a new ID to give it a separate destination. A pop-up window is useful for short hints. A page link accepts a relative address or an HTTP(S) URL.
4. Choose **Try site**. Enter a room, follow the next stop and return via **Main drawing**. Try the wide and tall layouts. Open **Fit checks** to find differences.
5. Choose **Export**. Offline HTML embeds the drawing, local font and runtime. The ZIP keeps them separate and includes editable JSON. Bring your own linked pages and remote resources. They aren't downloaded into the archive.

The visitor preview only shows saved links. A destination ID entered directly in the inspector is a hook for your own site. Until it has a destination, the export echoes the ID. The editor warns about these before export.

## Take a visitor to a second page

Try [Moonlight Post](../starters/doorway/index.html) or [download the two-page starter](research/layout-lab/targets.html#starter). Follow the same route through a native disclosure, a Worlds preview or a Web Component. See the [walkthrough](../starters/doorway/README.md) and [dialog and Back recipe](web-components.md#preview-a-door-and-come-back).

Use one history owner per interaction. Worlds can manage rooms in a single document. For a short preview leading to a different document, set `history: false` and keep Enter as an ordinary link. The browser handles navigation, modified clicks and Back. The page remembers which door to focus on return.

## Start with HTML

```html
<main id="tour">
  <section id="lobby" data-pr-room aria-label="Lobby">
    <h1>Observatory</h1>
    <a href="#dome" data-pr-go="dome">Go upstairs</a>
  </section>
  <section id="dome" data-pr-room aria-label="Telescope">
    <h2>Telescope</h2>
    <p>Look for the North Star.</p>
    <a href="#lobby" data-pr-go="lobby">Go downstairs</a>
  </section>
  <nav data-pr-directory aria-label="All rooms"></nav>
</main>
```

The sections and fragment links work before JavaScript loads. Give each room a distinct ID beginning with a letter and containing only letters, numbers, underscores and dashes. Keep rooms side by side. Avoid display rules that override the native `hidden` attribute.

```js
import { worlds } from 'playroom-theme/worlds'

const root = document.querySelector('#tour')
root.addEventListener('pr:room', ({ detail }) => console.log(detail.id, detail.previous))
const tour = worlds(root, { id: 'observatory' })
```

For a script tag, load `dist/worlds.js` and call `Playroom.worlds(root, options)`. The optional module adds no stylesheet or runtime requirement to existing layouts. Use a single navigator with browser history per page. For an embedded second world use `history: false` and distinct IDs. Mark its wrapper with `data-pr-world` before mounting either world. Put all its rooms, dialogs and directory inside that wrapper. A shared history writer conflicts with another world or a `linkControls` hash. Choose one URL owner. Pass `signal` and abort or call `destroy()` before remounting.

- A real room link uses `href="#dome" data-pr-go="dome"`. The current link gets `aria-current="page"`. Visitors can bookmark a room and use Back or Forward. Returning restores the previously focused control when it is still present.
- Put a native `<dialog id="hint">` in the root. Open it with `<button data-pr-open="hint">Hint</button>` and put `<button data-pr-close>Done</button>` inside it. Escape works through the browser.
- `data-pr-directory` gets a link for each room plus any configured destinations. A link to a visited stop gets `data-pr-visited`. Giving the navigator an `id` saves visited IDs in local storage on this device. Omit the ID for memory only. Blocked storage leaves navigation usable.
- `tour.go(id)` and `tour.open(id)` return false for unknown destinations. `tour.back()` closes a window first. `tour.current` is the room ID and `tour.visited` returns a copy. Call `tour.destroy()` before remounting. It restores the original visibility and removes generated content and listeners.

## Connect a drawing

Use the project from the Lab ZIP. Keep a real link to each important destination available if the script fails. For a drawing with a room named `home`, use that ID on the first section. Place the drawing inside it.

```js
import { connected } from 'playroom-theme/connected'
import { worlds } from 'playroom-theme/worlds'
import 'playroom-theme/connected.css'

const tour = worlds(document.querySelector('#tour'), {
  destinations: project.destinations,
  id: 'planet-club',
})
const drawing = connected(document.querySelector('#drawing'), project, {
  activate(key, layer) {
    if (layer.destination) tour.go(layer.destination)
  },
})
```

A configuration can add destinations to existing markup. Text is inserted literally. Host code supplies activity callbacks, which stay out of portable JSON.

```js
const tour = worlds(root, {
  destinations: [
    { kind: 'room', id: 'stars', title: 'Star chart', text: 'Find the dipper.', next: 'help' },
    { kind: 'dialog', id: 'help', title: 'Hint', text: 'Look for seven stars.' },
    { kind: 'link', id: 'guide', title: 'Field guide', href: './guide.html' },
    { kind: 'activity', id: 'roll', title: 'Surprise me' },
  ],
  activities: { roll: world => world.go(Math.random() < 0.5 ? 'stars' : 'help') },
})
```

`validateDestinations(entries, existingIds)` checks IDs, duplicates, titles, links and next stops. The host owns external URLs, routing policy and persistent activity data. The Lab creates room, dialog and link entries. For custom activities, use the JavaScript API.

## Compatibility and review

Existing version 1 connected projects, `compareFrames()`, callbacks and opaque destination IDs keep working. The new APIs are additive. The editor saves optional `destinations` and `follow` fields. Use 0.17 or newer to play these files. Older engines may ignore the new fields. Keep a JSON backup before opening an edited project in an older tool.

An upgrade can add new [checker diagnostics](check.md). When changing a documented API, describe the change and give a migration example in the changelog. Keep existing behavior during patch upgrades. Before removing a documented entry point, provide at least one minor release with a deprecation notice and a replacement.

Run `npm run test:worlds` for the three sites and the editable starter. Use `npm run bench:worlds` to record median and p95 times on the same device before and after an engine change. The benchmark forces layout and excludes painting. The unit suite separately enforces gzip budgets.

For a listening check, open [the sample site](../worlds/plaza/index.html) in Safari with VoiceOver. Find the text navigation, open Moon Lab, move to the controls, then go Back. Verify that the room name and return link make sense without seeing the drawing. Open and dismiss the poll. On a physical phone, rotate mid-activity and test every visible target, the text links and a saved visit after reload. Record the browser, device and actual announcements separately from automated tests.

## Several routes into one window

[Lady International](../adventures/lady-international/office.js) updates a case file from the same callback whether you use the picture, menu or Next button. A plain button can carry the same information as an illustration.

```html
<button data-pr-go="Reef" data-key="Cave" data-pr-discovery="anglerfish">Read the cave log</button>
```

```js
const tour = worlds(root, {
  history: false,
  onActivate({ id, key, discovery, opener }) {
    console.log(id, key, discovery, opener)
  }
})
```

`id` identifies the destination, `key` the sign and `discovery` the item to count. Both keys default to the destination. The opener is the original element, or null for a call without an opener. You can also pass `{ key, discovery, opener }` as the second argument to `go` or `open`.

The callback runs for each accepted activation, including a different page of an open file. Starting a world and restoring browser history stay silent. The bubbling `pr:visit` event includes the same object in `detail.action` for activations. A direct visit via history can have no action.

`tour.visited` tracks destinations. `tour.discovered` tracks items. An opt-in world ID saves both lists separately. Older saves carry forward direct visits. A scene counts just the discovery keys in its drawing. A keyed menu can use `data-pr-discovered` for its stamps.

## When the opener disappears

A phone can switch from a picture map to a text menu while a dialog is open. The native dialog tries to restore focus first. If focus is lost, Playroom tries your optional fallback, then the opener and available controls in the original connected drawing.

```js
const menu = new Map([...root.querySelectorAll('nav [data-pr-open]')]
  .map(button => [button.dataset.prOpen, button]))
const tour = worlds(root, { history: false, returnTarget: id => menu.get(id) })
```

[Malibu’s bedroom](../after-school/barbie/room.js) keeps the URL and history in its page script. The fallback runs only when the dialog closes with focus lost. Call `tour.destroy()` when the room unmounts.
