# Playroom changelog

## 0.27.0 · Keep your place

- Linked controls retry a refused hash update for the latest choice. Use `onAddress` to show when a link can be copied. A replacement picker with the same live group and choice keeps its pending save.
- Grids maintain a Tab entry when buttons disappear or become unavailable. A temporarily disabled grid remembers the visitor’s cell when it reopens. Opt into skipping gaps with `skip-unavailable` or `{ skipUnavailable: true }`. Existing arrow behavior stays the default.
- Connected scenes remeasure changed hit targets for smart fit and size nested boards from the outside in. A trip started during cancellation waits for cleanup before taking focus.
- On browsers with the Navigation API, Back can restore the entry link even if a fast navigation skips `pagehide`. A canceled trip discards its saved focus target.
- `saveSlot` accepts a synchronous `migrate(stored)` option. Reads validate the result without writing, including when another tab has edited the record. [Upgrade an old collection](https://github.com/dills122/playroom/blob/main/docs/reliability.md#upgrade-a-saved-collection).
- Layout Lab 6.7 compares measured and predicted controls, first Tab entry and early alignment during a rehearsal. [Build a saved gallery](COMPOSING.md#build-a-saved-gallery) in HTML, Astro or React.

## 0.26.0 · Drawing, saving and linked controls

- **Breaking event change.** Move display listeners from `pr-change` to `pr-update`. It follows the `change` option, including redraws. `pr-change` reports a new visitor choice. It no longer fires for setup, code, layout changes or repeats. Use `pr-activate` for every map press. A split drag reports one change on release. `pr-path` now supports `change` and `pr-update`. See the [event table](https://github.com/dills122/playroom/blob/main/docs/events.md).
- Save once per group using `onChange` or the automatic owner’s `pr-link-change`. Programmatic picker, tab, sequence and map selections move linked partners without a save or a history entry. Use `restore` to set several keys. Native form resets count as input unless canceled.
- Linked tabs and pickers can redraw together without briefly reporting the wrong tab. Nested commands, toasts, inspectors, paths and action buttons no longer count as picker choices. Reordering controls within a scope keeps the current save alive. Controllers from before a refresh no longer report to their replacements.
- Redrawing or reordering picker and tab buttons with the same keys keeps pending saves and queued selections. If a form resets to an unavailable default, linked controls silently use the first option in that menu that all partners can select. Re-enabling the default and redrawing the buttons keeps that fallback.
- At the first or last page, a focused sequence button that disables itself passes focus to its enabled partner. A page that moves focus in a callback keeps its chosen destination.
- [Wiring diagnostics](https://github.com/dills122/playroom/blob/main/docs/wiring-warnings.md) explain duplicate targets, unsupported controls, misplaced scopes and event listeners. `playroom check` catches the static cases. Automatic links warn about groups that stay disconnected for five seconds. Cancel `pr-link-error` to handle the error yourself.

## 0.25.0 · Connecting components and Layout Lab 6.6

- Follow [the composition guide](COMPOSING.md) included in the package. Start with one choice, reuse it in two widgets and connect a nested choice.
- Wait for a named group with `autoLinks().whenReady` and reconcile a changed group with `refresh(name, scope)`. Replacing buttons preserves surviving keys. A missing selection falls back silently to a shared enabled default or the first shared enabled key in the first control.
- A `pr-picker` keeps its controller when its buttons change, so a reference from `whenReady` stays usable. It emits `pr-redraw` instead of a second `pr-ready`.
- A nested `autoLinks` root keeps its own controls, so a self-contained component can live inside a page with its own owner.
- A moved element keeps its controller and state. It no longer binds again or emits a second `pr-ready`. A removed element still loses its `controller` at once, and your markup is restored a microtask later. A linked picker, tabs, sequence or map that stays in order among its partners also keeps a pending save. Redrawing a picker, tabs, grid or catalog with `innerHTML` keeps the controller your code holds, along with the chosen button or tab.
- An automatic link passes over a disabled select, or a picker or tabs with every button off. The other controls keep working, and it shows the choice when it comes back. A disabled select still sets where its group starts, so a saved value stays. A link you make with `linkControls` still refuses that change. `refresh()` retries a group that failed earlier.
- A group keeps its last choice while options arrive one control at a time. A new choice or a form reset in the meantime wins.
- `restore`, `whenReady` and `refresh` can omit the scope when a name appears in one place. With several scopes, `restore` warns, `whenReady` warns and ends the wait, and `refresh` returns `waiting` with a message.
- `onHost(control, 'pr-link-change')` now hears a choice made on a linked partner, such as a menu. A parent listener still hears it once. If you subscribed two partners in order to save, save once from `onChange` or a parent listener.
- Linked menus follow their current form on Reset. A detached menu cannot save to its old group. Late scene controls and outputs join an existing scene.
- Receive typed controllers in order with `whenReady`. Subscribe to the host's own events with `onHost`. Choose a destination with `focusOnRemove` when deleting a focused result.
- Follow a sign through its owner, linked controls, destination and focus return in Layout Lab 6.6. Compare visits across layouts and copy HTML or Astro.
- **Check on upgrade.** Give each control one owner and each page one hash writer. Destroy an old mount before mounting a replacement. Mark nested worlds with `data-pr-world` and pass `history: false` for local navigation. Nested controls and child scopes are independent of outer pickers. A button without `data-key` inside a dialog, catalog or favorite, such as Close or Remove, is left alone when the picker has other buttons to choose from. Give the choices there a `data-key`. Grids still count every button. Mark other commands with `data-pr-command`.

### More to check on upgrade

- `whenReady` now calls your callback with the controllers, in the order you passed the elements. A callback with an optional argument of its own now receives a controller there. Wrap it: `whenReady(hosts, () => start())`.
- The classic `Playroom.picker()` and `Playroom.grid()` now skip buttons that belong to something inside them, such as a nested `data-pr-scope`, a `data-pr-command`, `pr-tabs` or an inner `pr-picker` (for `grid()`, an inner `pr-grid`). Indexes count the buttons that are left.
- `pr-tabs` now follows tab buttons that are added, removed, replaced or reordered inside a `role="tablist"` element within it, and calls `change` once each time, even if the selected tab stays the same. 0.24.0 did that for buttons placed directly in `<pr-tabs>`, but missed changes inside such an element unless `autoLinks` linked the tabs. These redraws no longer fire `pr-change`. If `change` saves, skip a tab you have already saved.
- `worlds()` now throws for a room inside another room, at any depth, unless a `data-pr-scope` within the outer room holds it. Put `data-pr-world` on a container around the inner rooms.
- TypeScript: `AutoLinkGroup` is now a union of ready and unready groups, so an `interface` cannot extend it. Use `type Named = AutoLinkGroup & { label: string }`.
- TypeScript: `linkControls` no longer accepts a host typed with its own `controller` or `control`, such as `HTMLElement & { controller: MyController }`. Pass the element under its own type, as `document.querySelector('pr-picker')` returns it.

## 0.24.0 · Responsive boards and Layout Lab 6.5

- Direction and Connected refresh on viewport changes, including nested boards. Remove page-level resize listeners that only called refresh. Use tallWhen for an optional portrait media query.
- Receive the actual opener, drawing or directory source, input method and active variant on activation, including through pr-connected. Optional debug callbacks explain layout issues.
- Contain reactions inside scrolling panels and near viewport edges. Question feedback opts in automatically when using Playroom.react.
- Worlds returns focus to the control that opened a dialog even when two pointer targets open the same window in Safari.
- Record a visit, slow down a transition and compare layouts in Layout Lab. Keep one rehearsal per local draft, replay it after edits and jump to a mismatched sign.
- Preserve rapid keyboard actions, verify focus return and compare discovery keys. Run the downloaded Playwright test on offline HTML or the built Astro export.
- Exercise Maplewood, Treetop, Sonar, Planetarium Plaza, Curious Cabinet and the Sector V Treehouse with the package.

## 0.23.2 · Checking real projects

- Set a deployment prefix with `playroom check dist --base /playroom/` when the local folder and public URL have different names.
- Recognize orb styles from either activities.css or world.css, named Web Component registrations in loops and styles bundled by Astro.
- Check declared local fragment routes while still reporting missing anchors and files.
- Install the tutorial archive in a clean project and exercise the gallery on candidate builds. Check all three browser engines on releases.
- Keep the sound and hints buttons inside the Lady International header on small screens.

## 0.23.1 · Unpublished

The gallery check stopped publication before the npm upload. Version 0.23.2 includes the checker improvements and the corrected example.

## 0.23.0 · Shared scene actions and Layout Lab 6.4

- Use the same interaction logic in scene bindings, HTML players and Astro downloads. Inspect a sign with `sceneAction` or compare layouts with `sceneActions`.
- Receive the destination, control key, discovery and opener together through `onActivate` in Worlds and dialog bindings. Shared dialogs can take their accessible name from the active letter.
- Keep visited destinations and discovered items separate across layout changes and rebinds. An opted-in world ID now saves discovery keys separately.
- Keep keyboard focus on a usable sign or matching trigger when the original disappears during a dialog.
- Inspect connections, compare wide and tall drawings, copy the selected code and check an export in Layout Lab’s Journeys view.
- Explore a shared inbox in Moon Mail, a crew log in Bubble Bay and coordinated case files in Lady International.

## 0.22.1 · Consistent visits in exported scenes

- Count one discovery when a sign with a custom key shares its dialog with a sign using the default key. A separate directory visit still counts the default destination.
- Keep an unlinked sign selection-only in authored projects, even if another layout has a destination with the same name. Hand-written maps without a destinations list retain key-based routing.
- Replay the same edited Bubble Bay visit in the Lab preview, offline HTML and the compiled Astro download.

## 0.22.0 · Connected interactions and Layout Lab 6.3

- Bind buttons or readable summaries to named dialogs with `bindDialogs`. Keyboard focus follows the opener.
- Link a Connected drawing to range inputs, progress and Worlds with `bindScene`. Change reports include the current slider value.
- Track unique discoveries separately from visited rooms. Several items can open the same window.
- Coordinate optional sound cues, mute preferences and media playback with `sound`.
- Check literal interaction targets and exported scene data. Inspect and preview links in Layout Lab 6.3, open illustrated starters and export an editable Astro project.
- Rebuild Moon Mail, Bubble Bay and Lady International with the optional helpers. The existing imperative APIs remain available.

## 0.21.1 · Three example fixes

- Bubble Bay starts its Current control at the value saved in the Layout Lab project.
- Moon Mail keeps the letter readable when JavaScript is unavailable.
- Lady International uses Connected’s built-in partner highlighting for the office and its menu.

The examples exercise the existing 0.21 APIs. This patch keeps the public runtime unchanged.

## 0.21.0 · Connected scenes and Layout Lab 6.2

- **Connect controls to content.** Use `data-pr-panel` with a key or a plain-text `data-pr-output` under the same scope as a named control. `autoLinks` can render changes and silently restore a choice supplied by the host.
- **Motion.** Four duration tokens and three easing curves support a common rhythm. Optional `coverEffect` and `zoomTo` helpers manage the artwork of a transition. The development inspector records travel states and motion outcomes.
- **Return focus.** On a history return, `travel` can find a replacement for a lost opener. `worlds` accepts a fallback target when the opener of a dialog disappears.
- **Check links.** Run `playroom links` on static HTML to find missing local pages and fragments before deployment.
- **Authoring.** Link picture maps in Layout Lab 6.2, preview the journey and export the project. Six After School examples exercise the public package.

## 0.20.1 · Lighter Treehouse

- The eight Treehouse pages share a generated bundle of nine Web Component registrations. The standalone all-elements script remains available.
- Verify the public registrations against the installed package, enforce a compressed size budget and check the fallback links with that bundle blocked.

## 0.20.0 · Smaller sites and Layout Lab 6.1

- **Registration.** `playroom registrations` generates named imports for literal tags and accepts additional dynamic tags with `--include`. Bundlers can remove unused collection and progress modules. Keep the ESM files together when self-hosting. The standalone `elements.js` still registers all 150 tags.
- **Connections.** Opt into `autoLinks` and use `data-pr-link` and `data-pr-scope` for named groups. Hosts can change or move. Errors identify the group and recovery happens after the markup is repaired.
- **Inspection.** Load `playroom-theme/devtools` during development to view component state, connections, layout reports, motion, styles and theme tokens.
- **Motion.** Reversing a paused transition starts from its displayed pose, including SVG shutters in Firefox. Waiting leaves stay silent.
- **Travel.** A custom cover stays in place through browser handoff. The outgoing document aborts work at pagehide and clears the visual state on a cached return. Put essential writes in `save`. The Sector V controls use stable fonts and focus styling on both sides.
- **Authoring.** Picture map maker in Layout Lab 6.1 turns a drawing into a keyboard-accessible map. Export standalone HTML, Astro or an editable project. Five After School sites use smaller generated bundles and real placement, motion or navigation helpers.

## 0.19.1 · Linked controls and treehouse seams

- Linked pickers and tabs respect a disabled parent fieldset. Group names such as `constructor` no longer inherit a false initial selection.
- The command center and hangar shutters meet on a single edge. The stationary frames, stagger and room links are unchanged.
- The catalog history test waits for its destination before pressing Back.

## 0.19.0 · Interactive scenes and Layout Lab 6.0

- **Linked controls.** The optional `onChange` callback on `linkControls` runs once after an input changes one or more groups. It provides previous values, changed group names, the originating control and a cancellation signal. Existing `render` behavior is unchanged. [Build a radio in Astro](https://dills122.github.io/playroom/starters/astro/) to try linked controls, motion, saved preferences and component teardown.
- **Reversible motion.** `coordinateMotion` in `playroom-theme/motion` groups CSS transitions by element, supports stagger and scrubbing, and reports stops and skipped cues. Reversing an unfinished request cancels its old completion. The existing decorative `motion.css` and ambient `motion()` remain independent.
- **Safe attachments.** The optional `safePlacement` policy for Connected tries a follow position and authored alternatives. It checks measured geometry, protected artwork and neighboring targets, reports rejected positions and hands focus to a text route when needed.
- **Page changes.** `travel` enhances opt-in links with cancellable departure and arrival callbacks. It coordinates pending writes, keeps Cancel reachable while a request waits and restores focus when the page returns. Browser navigation stays the default for ordinary links.
- **Developer tools.** All three helpers have selective module imports, classic scripts, TypeScript declarations and missing-script diagnostics in `playroom check`. Existing consumers can keep their current setup.
- **Examples.** The [Pocket Observatory](https://dills122.github.io/playroom/docs/research/layout-lab/interactions.html) adds timeline, cue, attachment and travel inspection to Layout Lab. The treehouse uses the three optional helpers. [Tidepool Detectives](https://dills122.github.io/playroom/starters/loading/) demonstrates picture retry and saved progress.

## 0.18.0 · Connected controls and page restoration

- **Linked choices.** [`linkControls`](https://github.com/dills122/playroom/blob/v0.18.0/docs/link-controls.md) is an optional import from `playroom-theme/links`. Share a selection across a picker, tabs, a select, a map and a sequence. Maps now emit `pr-activate` for location presses. Tab controllers accept `select(index, { silent: true })`.
- **Building with Web Components.** [Build a trail guide](https://dills122.github.io/playroom/docs/components/#trail-guide) combines a map, a picker and Previous/Next. Download the HTML page or copy the markup, CSS and JS module for Tailwind. Search and editor links point to working tag examples. The import finder can generate registrations for the tags you paste.
- **Pictures and menus.** [Connected layouts](https://github.com/dills122/playroom/blob/v0.18.0/docs/connected.md) can pair controls with a persistent directory by key. Mirror real links and dialog commands, position labels or an action from the resolved target, and use the shared screen frame inset.
- **Lifecycle.** A failed Connected mount releases its menu listeners. Focus follows the active picture target into view when a short screen switches to the directory. Synchronous registration during parsing preserves restored choices.
- **Controls.** [Picker and sequence](https://github.com/dills122/playroom/blob/v0.18.0/docs/choices.md) support keyed selection and silent restoration respectively. Picker callbacks receive the activation event. The elements entry exports `whenReady` for coordinating interactive hosts.
- **Catalog.** [Choose searchable fields](https://github.com/dills122/playroom/blob/v0.18.0/docs/catalog-options.md), opt into reconciling browser-restored values and use labeled favorite buttons. Existing matching and selection defaults remain available.
- **Printing.** Use `data-pr-print` with `stage.css` to print a nested article or craft sheet while keeping its illustrations.
- **Size.** The optional all-elements bundle grows by about 1.8 KB gzip versus 0.17.0. The standalone base stylesheet stays the same size. See the [field measurements](https://github.com/dills122/playroom/blob/v0.18.0/docs/research/after-school-018/README.md) for individual imports.
- **Examples.** All six [After School sites](https://dills122.github.io/playroom/after-school/) exercise the updated package. [Compare targets](https://dills122.github.io/playroom/docs/research/layout-lab/targets.html) shows how their controls fit and respond to resizing.
- **Connection diagnostics.** `playroom check` reports missing `links.js` for recognizable classic-script calls. A mismatched control now includes its element ID when available. See [checker limits](https://github.com/dills122/playroom/blob/v0.18.0/docs/check.md).
- **Local qualification.** Exercise standalone guide pages, generated interaction sequences, visual references, framework builds and independent sites against a packed candidate. Review each component’s evidence and record manual checks separately.

### Fixes since 0.17.0

- Sequence buttons recover their original text when refreshed or reconnected after the last item. Illustrated labels retain their icons and author edits survive teardown.
- A composition that switches to a full-width directory can return to its pictured arrangement when space becomes available. Genuine overlap and clipping still trigger fallback.
- The [Web Component guide](https://github.com/dills122/playroom/blob/v0.18.0/docs/web-components.md) covers activation, initialization and restoration. The [six-site review](https://github.com/dills122/playroom/blob/v0.18.0/docs/research/after-school-field-test/README.md) records where the published 0.17.0 package helped and where custom work remained.

## 0.17.0 · Interactive worlds

- **Linked sites.** [Link rooms in Layout Lab](docs/research/layout-lab/connected.html#orbit?rooms=1), preview the visitor experience and take it home as offline HTML or a ZIP. The optional [worlds module](docs/interactive-worlds.md) connects sections, native dialogs, activities and pages with text navigation, browser history, focus restoration and optional visit memory.
- **Responsive layouts.** Compare labels, actions, destinations and keyboard order with `auditFrames()`. Copy selected properties between layouts, attach artwork to moving layers and preview placement repairs across the slider. Existing `compareFrames()` and destination callbacks keep their behavior.
- **After School!** All six [sites](after-school/README.md) now use Web Components. The treehouse has a paper route when scripts fail. Bedroom focus survives the change to a text menu, and the chosen colors travel to the print page even with storage blocked. The TV remembers the schedule, Nick synchronizes saved shows across tabs, and the Valley and Bureau keep working links without scripts.
- **Authoring tools.** [Compare targets](docs/research/layout-lab/targets.html) measures the treehouse, bedroom and TV across two states. [Moonlight Post](starters/doorway/index.html) shows a plain HTML door, a Worlds preview and a Web Component that all lead to a second document. The classic script registers tags directly while module users retain named factories.
- **Examples.** Explore [Planetarium Plaza, The Curious Cabinet and Channel 99](worlds/index.html). Compare the layouts with six historical studies. Corrected the missing oval in the Generation Girl diagram.
- **Developer tools.** [Playroom check](docs/check.md) now reports missing literal registrations and common invalid Web Component settings. Existing checks may start reporting previously unnoticed problems. Use `npm run bench:worlds` to measure the built modules and all six starters locally.
- **Layout Lab.** The [editing guide](docs/connected.md#editing) explains local drafts, recovery, shared links and the current visibility and lock controls.
- **Studio compatibility.** The optional offline check now exercises both starter and freehand projects, additional pages with drawings and linked art that uses the destination name as its label.

## 0.16.6 · Illustrated controls and saved filters

- Connected reports the selected control after activation and keeps neighboring markers intact during redraws.
- Atlas rechecks collisions when pins become hidden or visible. Adding or removing a visit suffix preserves the artwork inside a pin.
- Sequence preserves nested artwork on Next. Use a text-only `data-pr-label` child to update the label on an illustrated button.
- Catalog restores an explicit empty filter or search from the URL while retaining defaults for missing and invalid selections. These fixes also apply to the corresponding Web Components.

## 0.16.5 · Preview history and a new way to explore Playroom

- **Preview history.** Closing a preview in an ordinary iframe preserves the browser’s Forward entry. Reopening a viewer quickly no longer lets a delayed close clear the new preview. Existing calls to `viewer()` and `viewport()` work without changes.
- **Getting started.** Try a working sketch on the [homepage](https://dills122.github.io/playroom/), or find a component by what you want to build. The [component guide](https://dills122.github.io/playroom/docs/components/) offers a short copy path and the [Web Components directory](https://dills122.github.io/playroom/docs/elements/) lists all 150 tags.
- **Layout Lab.** The six editable wireframes keep their slider setting, selection and orientation when you open the editor. Labels render once. The editor keeps local drafts, offers recovery and groups advanced settings. Scene tools can keep the canvas visible on phones.
- **Themes.** The [workshop](https://dills122.github.io/playroom/showcase/) keeps Midnight labels readable and carries your palette and edits into Theme Studio. Existing workshop section links still work.
- **Examples and research.** The [gallery](https://dills122.github.io/playroom/gallery/) remembers filters and links to six complete sites alongside the 51 demos. The [research archive](https://dills122.github.io/playroom/docs/research/) collects four field guides and the earlier layout studies.

## 0.16.4 · Fixes for stars, saves, toasts and scenes

This release only has fixes, found by building six sites with 0.16.3. There are no new components or options.

- **Stars.** A `pr-favorite` keeps its state when its table is sorted, its card moves or its `options` change. The button is now 44px.
- **Saving.** A second async save in the same tab no longer takes a second. Save slots and collections that share a `notice` no longer hide each other's warning.
- **Catalogs.** Decimal and negative numbers sort by value.
- **Toasts.** An Undo that nobody uses no longer blocks later messages. It makes way after the queue's default duration, but not while someone's pointer or keyboard focus is on it. See [Undo in a toast](https://github.com/dills122/playroom/blob/v0.16.4/docs/interaction-helpers.md#offer-undo-in-a-toast).
- **Scenes.** `data-ready` set in the HTML stays while the picture loads, so the page doesn't jump. A `pr-scene` element keeps its width in `pr-sidebar` and `pr-workspace`.
- **Paths and commands.** `<pr-path>` and `<pr-command>` keep their place when you write `onSelect` or `run` inline. Path buttons include their stop number for screen readers.
- **Tables.** Visually hidden text inside `pr-data-scroll` no longer widens the page. Headers with `data-sort` reserve room for their button, so the table doesn't grow when the script runs.
- **Colors.** A plain `pr-chip` uses `--pr-on-primary`, so it stays readable with a dark primary color. The `pr-command` backdrop follows the palette.
- **Small layout fixes.** `pr-field` controls keep the same height side by side. Breadcrumb arrows are not underlined. Radios are centered in `pr-choice` with `native.css`.
- Added guides for [Web Components in Vue](https://github.com/dills122/playroom/blob/v0.16.4/docs/web-components.md#vue-3) and [searching cards that Astro already rendered](https://github.com/dills122/playroom/blob/v0.16.4/docs/web-components.md#search-cards-that-astro-already-rendered).
- The gzip limits now allow 7 KiB for the collection script, styles and materials, and 41.5 KiB for `elements.js`.
- **Upgrade notes**
  - Set `duration: 0` on a toast with an action if it must hold back later messages.
  - Chip text changes from navy to brown in the default palette, matching primary buttons.
  - Tests that look up path buttons by their exact accessible name need the number, for example `2 Quick`.

## 0.16.3 · Fixes for boards, saves, tables and catalogs

This release only has fixes. There are no new components or options.

- **Boards on phones.** A `pr-composition` that falls back to rows grows to show every link, even with `--pr-reserve-ratio`. Boards in rows no longer cut off shadows, tilted parts and focus rings. See [what a reserved board does before its script runs](https://github.com/dills122/playroom/blob/v0.16.3/docs/interaction-helpers.md#reserve-space-before-a-scene-loads).
- **Saving before navigation.** With Web Locks, an ordinary same-origin link in the same tab waits for async saves started in the same click, for up to 1.5 seconds. The link opens even if a save fails. To keep an unsaved draft on screen, and for redirects, routers, or other navigation you control, [await the save and check its result](https://github.com/dills122/playroom/blob/v0.16.3/docs/data-helpers.md#save-before-leaving). A forced exit can only attempt a last write.
- **`hidden` with `native.css`.** It now works on every tag and class, as it does with `playroom.css`.
- **Keyboard focus.** A button in a sorted table keeps focus when its row moves. A catalog follows the same action when controls reorder. Replacing a checkbox with a submit button no longer transfers focus to it. Use a unique, stable `data-action` for controls with changing labels. Missing or ambiguous matches do not receive focus.
- **Scrolling menus.** `pr-nav` moves only when the current page changes. A new badge number leaves it where the visitor scrolled it.
- **Catalogs.** A Reset button in the same form refreshes the results. In React, `<pr-catalog>` settles when you write `render`, `only` or `change` inline. Callback changes preserve replacement data, sorting and filters. Failed setup releases its listeners before retry.
- **Console messages.** Tags that need options wait for the page to load before saying they are missing. A mistake in your own function is printed with the setup message, without `debug`.
- The gzip limits now allow 6.75 KiB for the collection script, styles and materials, 3.5 KiB for `progress.js`, and 41 KiB for `elements.js`. Both standalone scripts include the same save coordinator.
- Added a recipe for [following another tab](https://github.com/dills122/playroom/blob/v0.16.3/docs/data-helpers.md#follow-another-tab) without losing edits and a note on [when `controller` is ready](https://github.com/dills122/playroom/blob/v0.16.3/docs/web-components.md#wait-for-the-controller).
- **Upgrade notes**
  - Since 0.16.1, setting `options` with the same references leaves a catalog unchanged. After `items.push(owl)`, call `controller.update()`. Alternatively, skip the push and use `controller.replace([...items, owl])`.
  - Setting a new `render` or `only` function on a `<pr-catalog>` keeps its controller and draws the list again. It calls `change` only if the results differ, and doesn't send another `pr-ready`.
  - If you added `[hidden] { display: none !important }` for `native.css`, or your own reset listener for a catalog, you can remove it.

## 0.16.2 · Web Component reliability and field-level saves

- [Explore all 150 tags](https://dills122.github.io/playroom/docs/elements/#reference) and run a copyable example for each of the 40 interactive elements. Examples show required options, controllers and native children. Misconfigured tags report a named warning and a `pr-error`.
- **Loading and layout**. Add `playroom-theme/elements.css` after the base sheet for pre-registration display. Put the class on the element or native control for no-script styling. Pictures keep their preview through decoding and remove it behind transparent art. Orbs, stamps and light pads keep their own sizes on boards. A reserved board scrolls if its fallback content exceeds the reserved height.
- **Saving**. A conflicting field stays in your draft while unrelated edits can be saved. Both `partial` and `conflict` return false. Check `slot.conflicts`, call `keep(field)` before saving your choice, or `refresh()` to accept storage. Group related values in an object. See the [save guide](https://github.com/dills122/playroom/blob/v0.16.2/docs/data-helpers.md).
- Tables stay sorted through row changes, catalogs preserve plain lists, and scrolling navigation reveals the current page. Improved cleanup on disconnect, native heading and tab styles, word wrapping, prose spacing, select alignment, Midnight contrast and print colors. Custom palettes inherit the page’s color scheme.
- Added catalog rendering and event types. The checker recognizes more literal class expressions, Vite roots, common property typos and element tones. The core CSS budget is now 12.25 KiB gzipped. The separate fallback sheet is under 0.75 KiB.

## 0.16.1 · Stable previews, tabs and saves

- Fixed a page freeze when `pr-thread` observed its own SVG. Updates made by your callbacks still reach the component.
- Tabs select the initial panel once. An inline `change` callback can update React state without repeatedly starting the controller. Disconnecting inside that callback releases the new binding.
- **Preview sizing**. Give `pr-viewport` an iframe and optionally a height. The default shape is 16∶10. Standalone `viewport()` also keeps the iframe out of its parent’s height calculation. Opening a new URL on the element keeps its iframe and controller.
- Async saves and collection edits allow time for other tabs’ storage updates around a Web Lock handoff. Prefer `saveAsync()` and the collection’s async methods in every tab. Local storage still offers no transactional guarantee across processes or with synchronous writers.

## 0.16.0 · Web Components, Midnight and everyday usability

- Register individual elements from `playroom-theme/elements`, or load `dist/elements.js` to register them all. Includes a Custom Elements Manifest, typed controllers, React JSX opt-in and native child controls.
- Use `native.css` for existing sites, `pr-picture` for optional blurred previews and `midnight` for dark pages. Added prose, field errors, danger buttons, chip tones, a scrollable table region, sortable headers and navigation colors.
- Run `npx playroom check` after installation. Find Web Components, stylesheet dependencies, variables and prebuilt utilities in the component guide. Code samples now include syntax colors, wrapping and clipboard fallback.
- Merge edits from other tabs, detect conflicts and serialize cooperating async saves where Web Locks are available. Filter numbers and ranges, replace catalog entries and opt into title ranking and plural search. Use named imports from `playroom`, `collection` and `progress`.
- Fixed narrow text, field alignment, focus, segmented meters, SVG pivots, image connections, cropped artwork and command positioning. Toasts support actions in modal dialogs. Added cleanup, keyboard navigation and diagnostics to helpers.
- **Upgrade notes**. Invalid or duplicate IDs in an owned collection are now dropped. Set `stale: 'strict'` to reject them. Utility classes can now win over previously unlayered component rules. Check explicit widths and breakpoints on existing illustrated sites. Load a matching base sheet and add-ons together.

## 0.15.1 · Catalog filters and component search

- Checkboxes and radio buttons keep their usual size in a filter bar. The [catalog example](https://dills122.github.io/playroom/docs/components/#catalog) pairs a checkbox with a habitat menu.
- `Playroom.catalog()` applies checkbox filters only when checked. Reset and shared links restore the intended state, including filters that start checked.
- Catalog searches handle straight and curly apostrophes and common accents. Searching for `otter's cafe` finds “Otter’s Café”.
- Set `--pr-window-edge` to a complete CSS border to change a window’s edge independently of its controls.
- The [component guide](https://dills122.github.io/playroom/docs/components/) puts matching titles and exact class names first. The import finder labels each optional class with its stylesheet.

## 0.15.0 · Developer tools and component discovery

- Search the [component guide](https://dills122.github.io/playroom/docs/components/) by task or class name. See the stylesheets and scripts for each example. Copy Tailwind imports or versioned HTML links, or paste your own markup to find the CSS it needs.
- [Download Playroom CSS 0.1.0 for VS Code](https://github.com/dills122/playroom/releases/download/v0.15.0/playroom-theme-tools-0.1.0.vsix) and choose **Extensions → … → Install from VSIX**. Get component, palette and CSS suggestions, hover for stylesheet details and run **Playroom: Copy CSS Imports** on a selection.
- Build editor integrations with `playroom-theme/catalog.json`. The catalog maps 124 classes to stylesheets and guides, with palette and CSS property metadata.
- Preload fonts using public paths such as `playroom-theme/fonts/fredoka-700.woff2`. The [developer guide](https://github.com/dills122/playroom/blob/v0.15.0/docs/developer-tools.md) includes an Astro example.
- Import individual browser scripts for sequence, activity, guide, composition and viewport helpers. TypeScript declarations describe their registrations alongside the existing named module exports.

## 0.14.0 · Interactive artwork and Layout Lab 5.1

- Turn artwork into a keyboard-accessible button with a shaped hit area, optional caption, badge, description and destination ID. Hosts receive the current layer on activation and can decorate its button on each redraw.
- Reserve space for illustrations and external overlays. The fit checker catches partial intersections, respects intentional pairs and switches to the button list when a target is obstructed.
- The optional connected module now exports `findFreeSpace`, `inspectRange`, `moveLayer`, `screenToScene` and `compareFrames`. Existing version 1 drawings still open.
- In [Layout Lab 5.1](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#tree), choose **Add → Picture** or import a local image. Use **Find free space** to move it clear across all 101 slider values. Undo and offline export work with the new layers.

## 0.13.1 · Responsive layout fixes

- Fixed a resize notification loop when a connected layout switched between wide, tall and list views. Automatic resizing now schedules one redraw per changed width. Explicit updates remain synchronous.
- Fixed stale caption positions and readout styling when updating a layer with the same key.
- Layout Lab’s fit checks now identify controls that appear in only one layout, separately from collision warnings.
- The package includes a small MIT-licensed `connected-example.json` project. Open it in Layout Lab to try both layouts with plain shapes and no sample illustrations.

## 0.13.0 · Connected layouts and Layout Lab 5.0

[Open the six editable starters](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html#gears). Turn Clockwork’s three wheels together, bend the cable in Sky Lift or drag an Idea Tree branch to another leaf.

- The optional [connected layout module](https://github.com/dills122/playroom/blob/v0.13.0/docs/connected.md) joins controls, artwork sockets and joints with straight lines, curves, elbows, cables and stems. Tracks, nested groups and slider bindings keep the parts together.
- Use shaped HTML buttons, including polygons and custom paths. The interactive mode falls back to a button list when the drawing cannot fit usable targets. Presentation mode keeps the compact composition.
- Edit layers, play back changes, inspect a wireframe and test six viewport sizes in Layout Lab. Export and reopen a project or take an offline page and starter ZIP with you.
- Planet Play, Sky Lift, Clockwork, Bloom Box, Hive Mind and Idea Tree now use the same editable data in [Wireframes](https://dills122.github.io/playroom/wireframes/#all) and Layout Lab. The viewer keeps keyboard focus in the drawing when a portrait-only control disappears.

Existing direction and scene projects keep their APIs and original editor. The starter artwork stays outside the npm package.

## 0.12.1 · Interactive wireframes

[Browse all 24 sketches](https://dills122.github.io/playroom/wireframes/#all). Turn three sets of gears in [Clockwork](https://dills122.github.io/playroom/wireframes/#gears), adjust the cable in [Sky Lift](https://dills122.github.io/playroom/wireframes/#lift) or move the gutters in [Panel Pop](https://dills122.github.io/playroom/wireframes/#comic).

- Press **G** to see the bounds and centers of each control. Use the arrow keys to switch sketches.
- Use the hearts to save favorites in your browser and copy a numbered shortlist.
- Find Wireframes in the workshop, Demo Gallery and Layout Lab.

The examples use the existing v0.12 layout engine. This patch updates documentation and site navigation. The library API and runtime are unchanged. The sketches and preview images live on GitHub Pages and stay outside the npm package.

## 0.12.0 · Radio Club

[Play Radio Club](https://dills122.github.io/playroom/docs/v0.12/) and tune in to nine stations. Collect stamps, choose story endings and build a tape of sound effects. Try **Switch layout** to see the signs move without losing your place.

- Pin controls to artwork with picture-relative sockets. Frame the image with a focus point and protected reading area. Inspect the resulting crop in the direction report.
- Leave a measured opening on a continuous path and lay out groups inside independent rows, columns, arcs or orbits.
- Add a linked text directory through the optional world helper. Preserve one keyboard route, shared destinations and action state.
- Remix [Radio Club in Layout Lab](https://dills122.github.io/playroom/docs/research/layout-lab/#radio). Save editable scene JSON, copy self-contained HTML or download an offline ZIP. The new fields are optional in the scene schema and TypeScript declarations.
- The optional direction script and styles have a 14 KiB combined gzip budget, up from 13 KiB. The world script and styles now have an 8 KiB budget.

Install with `npm install playroom-theme@0.12.0`. [Read the engine guide](https://github.com/dills122/playroom/blob/v0.12.0/docs/spatial-engine.md) or [explore the 25 layouts that inspired this release](https://dills122.github.io/playroom/docs/research/where-links-live/).

## 0.11.0 · The illustrated web

- [Explore the release](https://dills122.github.io/playroom/docs/v0.11/) with an interactive sky chart and three new sites. See 21 comparisons for the six rebuilt activities and gallery.
- Place links around an illustration with fluid phone-to-wide layouts, relative positions, label-aware spacing and polygon protection. Smart fitting measures available space and control sizes before scaling.
- [Layout Lab 4.0](https://dills122.github.io/playroom/docs/research/layout-lab/) adds linked artboards, symbols, SVG path selection, snapshots, width and height sweeps and a preview of suggested fixes. Download one offline HTML file or an editable ZIP.
- [Theme Studio](https://dills122.github.io/playroom/docs/theme-studio/) adds seven starting looks, local WOFF2 previews, theme comparisons, CSS export and editable JSON. Send the colors to Layout Lab.
- Add curved titles, frames, decorative layers, connectors, dials and page turns with the optional art module. The studio module adds controls for building editors.
- Browse 112 component guides with 198 example states and 51 complete demos. The package includes TypeScript declarations and JSON schemas for scenes and themes.
- Added strict consumer type checks, module size budgets, visual comparisons and Firefox and WebKit coverage alongside Chromium. [Read the upgrade notes](https://github.com/dills122/playroom/blob/main/docs/v0.11/compatibility.md).

## 0.10.0 · Component guide

- [Get started](https://dills122.github.io/playroom/docs/components/#get-started) with a plain HTML or Tailwind 4 project. Both downloads include only the required styles and scripts, local fonts and a working page.
- [Search 90 guides](https://dills122.github.io/playroom/docs/components/) with 162 example states. Each has a live preview, file list, source, usage advice, a manual check and a shareable link.
- Try [Select](https://dills122.github.io/playroom/docs/components/#select), [Art button](https://dills122.github.io/playroom/docs/components/#object) and [Orbit buttons](https://dills122.github.io/playroom/docs/components/#orb?style=railroad). Take numbered routes into Layout Lab and back to a playable ZIP.
- Open **How it’s built** in any of the [48 demos](https://dills122.github.io/playroom/gallery/) for its source and matching guides. Shared gallery links remember the selected preview size.
- Fixed overflow on long single-select labels and sizing for animated SVG buttons. The Art button recipe includes world.js. The workshop sampler remembers variations and brings the result into view on phones.
- Preserved the [Docs Field Guide](https://dills122.github.io/playroom/docs/research/docs-field-guide/) alongside both historical collections. Documentation, demo art and offline starter bundles stay outside the npm package.

## 0.9.0 · Living Worlds

- Build illustrated layouts with drawn paths, named viewport variants, selective docking and connected controls. Keep links in keyboard order as the picture scales.
- Add world regions, artwork buttons, optional motion or the smaller activity entry. Reuse route, memory, matching, stamp, history and picture playback helpers.
- [Layout Lab 3.0](https://dills122.github.io/playroom/docs/research/layout-lab/) adds ten starters, drawing and SVG tracing, actions, size sweeps, autosave and offline ZIP exports. Existing drafts still open.
- Play [The Wacky Switchboard](https://dills122.github.io/playroom/adventures/switchboard/), [Deep Sea Explorer](https://dills122.github.io/playroom/adventures/deepsea/) and [The Clockwork Curiosity Museum](https://dills122.github.io/playroom/adventures/clockwork/). The [48-site gallery](https://dills122.github.io/playroom/gallery/) now previews landscape screens.
- The [six rebuilds and gallery](https://dills122.github.io/playroom/docs/v0.9/) use 29.9% less custom CSS and 33.0% less custom JavaScript. Compressed HTML and code including shared files once grew from 52,914 to 58,021 bytes. Artwork, previews and the editor stay outside npm.
- Added optional viewport fitting with a visitor toggle and a minimum readable scale. Try it on the 12 Time capsule sites, nine illustrated adventures and Layout Lab exports.
- Updated single-select carets, keyboard highlighting and native popup menus where supported. Improved narrow gallery filters and small-screen controls.
- Adjusted desktop dragging for scaled panels and made Professor Pixel’s windows switchable on phones.

## 0.8.0 · Art Direction

- [Layout Lab 2.0](https://dills122.github.io/playroom/docs/research/layout-lab/) adds 13 paths, grouped controls, picture layers, protected areas, pins and phone compositions. Compare sizes and export a working page or save a draft.
- Use the optional `direction.css` and `direction.js` with `composition.css` for measured placement, bounded adjustments and wrapping fallback. Existing v0.7 entry points remain available.
- Added `atlas` for image maps, `question` for answers with hints, `viewer` for live previews, and keyboard-accessible movable panels.
- Visit [Starhopper Station](https://dills122.github.io/playroom/adventures/starhopper/), [The Treetop Clubhouse](https://dills122.github.io/playroom/adventures/treetop/), [Professor Pixel’s Desktop](https://dills122.github.io/playroom/adventures/pixel/) and the [12 Time capsule sites](https://dills122.github.io/playroom/gallery/#?collection=Time+capsule). The gallery now has 45 demos.
- [Six rebuilds and the gallery](https://dills122.github.io/playroom/docs/v0.8/) use 17.3% less custom CSS and 4.6% less custom JavaScript. Including the expanded catalog and shared files once, compressed HTML and code grew by 5,934 bytes.
- Install with `npm install playroom-theme@0.8.0`. Example artwork stays separate.

## 0.7.0 · Showtime!

- Added six activity stages, instrument controls, storybooks, playback, results, character hints and feedback. Load `stage.css` and choose glass, metal, rubber or velvet finishes.
- Added optional `composition.css` and a [layout studio](https://dills122.github.io/playroom/designer/) for orbits, arcs and free placement. Real links wrap below the picture when space runs out.
- Import `sequence`, `guide`, `activity`, `viewport` and `composition` individually or use the combined `showtime.js` browser and CommonJS bundle. Existing imports and save keys still work.
- Try [Saturday Morning TV](https://dills122.github.io/playroom/adventures/saturday/), [Wonder Workshop](https://dills122.github.io/playroom/adventures/workshop/) and [Moonbeam](https://dills122.github.io/playroom/adventures/moonbeam/) in the [30-site gallery](https://dills122.github.io/playroom/gallery/).
- [Six rebuilds and the gallery](https://dills122.github.io/playroom/docs/v0.7/) use 27.7% less custom CSS and 16.7% less custom JavaScript. Excluding two story arrays moved to HTML, the JS reduction is 6.3%. Compressed HTML and code grew by 3,351 bytes counting shared resources once.
- Install with `npm install playroom-theme@0.7.0`. Artwork remains separate.

## 0.6.0 · My Stuff

- Added optional `collection.css` and `collection.js` for collectible cards, binders, searchable catalogs, favorites, inspectors, profiles and awards. Existing theme imports still work.
- Added six optional finishes. Import `materials.css` for all six or pick foil, plastic, cork, notebook, wood or sticker separately.
- Added six [workshop examples](https://dills122.github.io/playroom/#components) with copyable code. Try the [gallery](https://dills122.github.io/playroom/gallery/) with saved favorites and live previews.
- [Rebuilt six sites and the gallery](https://dills122.github.io/playroom/docs/v0.6/) with their existing save keys. Minified custom CSS fell 27.0% and custom JavaScript fell 15.4%. The compressed HTML and linked code grew by 4,512 bytes in total.
- Install with `npm install playroom-theme@0.6.0`.

## 0.5.0 · Pick up where you left off

- Added optional `path.css` and `progress.js`. Build an activity path with text, numbered or picture buttons. Let visitors explore freely or unlock stops in order.
- Added local save slots with validation, per-activity reset and an in-memory fallback. Four returning demos keep their existing save keys.
- Added linked views with deep links, history navigation and heading focus. See the [workshop](https://dills122.github.io/playroom/#components) and [print and PNG recipes](https://github.com/dills122/playroom#print-and-png-recipes).
- [Rebuilt six demos](https://dills122.github.io/playroom/docs/v0.5/). Minified page-specific CSS dropped 24.5% and JavaScript dropped 9.8%. Including shared code, the combined compressed download grew by 2,781 bytes.
- Existing theme imports continue to work. Install with `npm install playroom-theme@0.5.0`.

## 0.4.0 · Scenes and reactions

- Added optional scene and reaction styles and a small JavaScript helper for interactive scenes and reduced-motion support.
- Built Maplewood Elementary, Professor Puddle’s Discovery Lab and Pocket Planet. Rebuilt six earlier sites and [measured the changes](https://dills122.github.io/playroom/docs/v0.4/).
- Added the [searchable gallery](https://dills122.github.io/playroom/gallery/) with 27 live examples, desktop and phone previews, and favorites.
- Prepared the first public npm distribution with MIT-licensed code, font notices, a standalone CSS build and Story Spinner. The workshop, full demo collection and [separately licensed assets](https://github.com/dills122/playroom/blob/main/ASSETS.md) stay in the repository.

## 0.3.0 · Components

- Added windows, section titles, navigation, tiles, list items, swatches, notices and dialogs. Each component also has its own CSS import.
- Rebuilt six examples and added the Kids’ Web Atlas and The CD-ROM Shelf research guides.

## 0.2.0 · Layout and themes

- Expanded to six palettes and six layout primitives. Added semantic color roles and settings for density, shape, typography, surface and depth.
- Applied the new foundations to Recess Rush, Sprout Isles and Patchwork Studio.

## 0.1.0 · First workshop

- Introduced Tailwind CSS 4 tokens, three palettes, tactile controls, the optional theme helper and an offline workshop.
- Added 15 family activities and the seven-site ClickZip! web ring.
