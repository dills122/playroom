# Can a newcomer connect the pieces?

**Playroom 0.25.0 and Layout Lab 6.6** · [Try two radios](../../composing/index.html) · [Build your own](../../../COMPOSING.md) · [Trace a visit](../layout-lab/connected.html#cloud-nine)

A picker, a menu and a set of panels can now share one selection, even when the widget is copied, nested or updated. In the author trials, a single callback could handle saving. The hardest part was deciding **when a child’s new data was safe to read**. That still needs an explicit decision from the author when the page replaces the child’s options.

## Reproduce it in a minute

1. Open Treehouse Radio in a fresh browser tab. Press Trail AM twice on the porch. Pick Pinecone patrol. The counter should show two changes and the loft should still show Marsh FM.
2. Reconnect the porch. The episode survives and the counter stays put. Change the loft. The porch should stay put. Reload to test local storage.
3. In Cloud Nine choose **Connections**, select Fan Mail and follow the highlight from sign to directory. Open the sign and press Escape. Inspect the visit and return focus. Try it again from the directory. The second visit earns no new discovery.
4. Use **Check both layouts**, save a rehearsal and try the example code. The trace observes the rehearsal’s Playroom controls, visits and focus. Application-specific saves and unrelated JavaScript stay outside it.

## What changed at the call site

Use one owner for a group. Give a copied widget its own scope. Place a child’s scope inside its parent’s panel. Putting both attributes on the same node leaves the panel listening to the child. The inspector now explains how to repair it. The markup still needs a separate wrapper.

After a parent change, replace all the child’s views and wait for the framework to commit. A parent callback can see an old episode if the child has only partially rendered. The framework knows when it has finished. Playroom can then answer one precise question.

```js
const result = links.refresh('episode', strip)
if (result.status === 'ready') save(channel, result.value)
else showProblem(result.message)
```

Use `links.whenReady(name, callback, scope)` for initial restoration, `render` to draw and `onChange` for the save. A repeated activation can open a window without another save. For an element’s own typed events use `onHost`. A general bubbling listener may receive a child's event. The controller arguments of `whenReady` are in input order.

The app owns routing, storage keys, invalid saved records, audio policy and whether to preserve a different selection for each branch. A silent fallback updates the view. An app that persists fallback choices must decide when to rewrite its stored value.

## Six migrations

The baseline is the same interaction file at v0.24.0. Line counts include whitespace, comments and local logic. These are targeted rewrites of the difficult interactions. Artwork and existing site layouts were retained.

| Site and implementation | Before → after | Responsibility moved or clarified |
| --- | ---: | --- |
| [Kids’ WB](../../../after-school/kids-wb/saturday.js) | 135 → 138 | Four tuners agree on the channel key before the comic selects a panel. Back restores the episode without a new history entry. |
| [Sector V Treehouse](../../../after-school/sector-v/plans.js) | 162 → 165 | Receive the drawing and lever controllers together. Restore by key and let the drawing manage its directory. The site keeps the camera, doors and focus policy. |
| [Pinecone FM](../../../examples/astro-radio/src/radio.js) | 63 → 62 | Discover partners under each radio. Restore when the group is ready and release it when the page unmounts. |
| [Lady International](../../../adventures/lady-international/office.js) | 214 → 213 | The sequence owns the caption. A change of report can play a cue, while a silent restore cannot. |
| [Harrowmoor Bee Club](../../../test/sites/heather-hives/src/guide.js) | 64 → 63 | Prefer the next or previous favorite, then the filter. Catalog finds the candidate in the new results. |
| [The Sprung Floor](../../../test/sites/sprung-floor/site/js/classes.js) | 50 → 48 | The author nominates the result count as the fallback. Catalog decides when removal actually displaced focus. |

The six files total **688 → 689** lines. Direct `.controller` reads fell from eight to zero and explicit `.focus(` calls from eight to six. Including the related markup, lessons, entry scripts and Lady README, the 12 authored files changed by 64 insertions and 62 deletions. Generated builds and tests are separate. No CSS reduction is claimed.

## Nine independent assignments

Agents worked in separate consumer directories. Authors were instructed to use installed package interfaces and public documentation only. Five built against the candidate with guide copies, one tested a comparable radio brief on 0.24, one designed adversarial QA and two worked offline using only what shipped in the installed package. They did not receive the implementation or the other authors’ work as context. These are agent exercises under instructions, without OS isolation. Dependencies were preinstalled.

| Exercise | Result and friction |
| --- | --- |
| Treehouse Radio, plain HTML | Two copies and per-station child memories worked across reload and remount. Six choices made six writes. A complete runnable version is now in the docs. |
| Lookout Radio, 0.24 comparison | A different author succeeded with 23 lines of inline script versus 17 for the new radio. The 0.24 author reached a working click sooner, about 45 seconds versus 54. The episode models differ. This small comparison cannot measure human speed or a general code reduction. |
| Sunday Scoops, React 19 and strict TypeScript | StrictMode, option replacement, nested choices and repeated keys. Removing a selected item after reordering produced different fallbacks across engines. With the fix, both widths and all three engines selected Vanilla and Chips without the author’s explicit preference. |
| Storytime Radio, Astro | The test checked the pair at save time across 60 synchronous channel swaps and 12 immediate episode clicks, then tried invalid saved records. The app validates stored data and commits the child’s views together. |
| Fern Creek | One menu and a drawing with a reordered portrait layout. Four selection changes, seven map activations and nine focus returns. The new guide includes map setup, CSS and sizing. |
| Pocket Library | Keyboard sorting, filtering, deletion, a missing opener and return from a dialog. Added the external checkbox listener, descending sort example and dialog reference to [the catalog guide](../../catalog-options.md). |
| Trail desk, independent QA | Four of ten checks initially failed. Reset could miss a form added, renamed or replaced after setup. A detached field could save into the old owner in the same task. All ten passed after both fixes, including in Firefox and WebKit. |
| Alpine Post, package only | Two albums with matching keys, child printing choices and a Help command. Retirement restored the explicit default silently and left the other album alone. Added the full removal sequence to the package guide. |
| Studio switchboard, package only | The author extracted the picker and drawing examples from the installed guide and verified rotation, menu changes and repeat presses. Added relative paths for direct local use. |

## What the checks establish

- `npm run test:composition` exercises 21 unordered pairs including self-pairs across three engines, 96 state transitions per engine, readiness, replacement, ownership, form reset, focus, the six sites and copyable HTML. The six-site suite simulates audio playback to count effects.
- `node test/lab66.mjs --rebuild` tests the trace, focus, saved replay, a repair and HTML examples in the three engines. It also builds and exercises the Astro handoff.
- `npm run test:sites -- --publish` writes the local gallery copies of six framework fixtures. It does not upload them. Run `node test/sites/live.mjs` to exercise the local checklist. These fixtures and the six interaction migrations overlap in two sites.
- Build the starters and run `npm run test:gallery -- chromium`, then repeat with `firefox` and `webkit`. The 69-site audit visits 318 pages at four widths per engine, plus 46 Chromium fragment routes. The audit checks loading, layout and reported errors. It cannot prove every path in every site.
- Package and strict type checks run separately. The consumer builds temporarily install the candidate over pinned comparison dependencies. The clean package check covers all 133 guides across 23 CSS entries.
- The original exploratory probes include intentional misuse. A second history owner and a second linker on the same input now fail explicitly. Catalog’s removal behavior remains opt-in. A staggered child update can still report mismatched keys until all inputs agree. A native bubbling event stays conservatively typed.
- An initial Treehouse run timed out waiting for a room URL. A diagnostic pass and the original transition suite both passed on rerun. No timeout was increased and the cause was not established. WebKit on this Mac needed Option–Tab in the two author tests that traverse all controls. The same assertions then passed. Testing used isolated browsers and viewport simulation. Physical phones, screen readers and a timed human usability study remain unverified.

## Cost

Gzipped bytes measured locally with Node 24.18.0 on the standalone classic scripts. Pick the entries your site needs. Several include shared code, so summing the column would misrepresent a bundled app.

| Entry | 0.24.0 | 0.25.0 |
| --- | ---: | ---: |
| playroom | 1,404 | 1,946 |
| collection | 4,544 | 4,853 |
| links | 2,651 | 3,407 |
| auto-links | 4,808 | 7,150 |
| elements | 44,698 | 45,925 |
| worlds | 3,058 | 3,516 |
| scene-links | 2,501 | 2,679 |
| devtools | 6,665 | 6,705 |
| studio | 2,679 | 2,842 |

The optional size limits were raised where the implementation exceeded the old caps. Picker-specific redraw observation stays with the picker registration. The trace UI stays in Layout Lab. The largest individual increase is 2,342 bytes for automatic linking.

**Next usability check.** Give a developer the installed guide and ask them to change a parent menu that loads a child asynchronously. Capture the first incorrect saved pair, the diagnostic they see and the code they write to recover. The current tests establish behavior for completed updates. The usability of a multistage async update is still an open question.
