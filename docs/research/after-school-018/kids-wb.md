# Kids’ WB! Saturday TV · Playroom 0.18

[Watch Saturday TV](../../../after-school/kids-wb/index.html) · [Visitor notes](../../../after-school/kids-wb/NOTES.md) · [Previous field test](../after-school-field-test/kids-wb.md)

**I would ship the Picker event, silent Sequence selection and `whenReady` together.** Tune to Boo Crew, open Comics, advance to panel two and follow the issue title to the printable comic. Back should bring up CH 03, Misty’s second line and the second drawing. Now the code that restores the dial never calls the handler that starts a fresh episode. That distinction was the hardest part of the previous build.

## What changed

The baseline was the entire site at `f83f846`, already using four pickers, two sequences and measured portraits. I checked it against the worktree at `758f562` before editing. On the local preview at port 4318 I compared the seven distribution stylesheets, classic `elements.js` and Fredoka font requested across the templates byte for byte with the installed `playroom-theme@0.18.0` tarball. All nine matched. The relative URLs for Pages stayed intact.

- **Mode keys.** The [Picker click handler](../../../src/playroom.js#L50-L80) now supplies the native event. I deleted the capturing click listener and its flag. [The site](../../../after-school/kids-wb/saturday.js#L65-L82) treats a zero-detail click as a request to move focus into the screen. Enter or Space on TV Guide lands on the tuned row. A mouse click can leave focus on the key. Assistive technology and synthetic clicks can also report zero, so the site uses this only to choose a focus destination.
- **Tuning.** The [channel sequence](../../../after-school/kids-wb/saturday.js#L83-L102) owns the index. The faces, bottom lineup and in-screen listings mirror it through Picker’s silent `.select(i)`. They all use the same ordered array, so I kept numeric selection. The comic sequence supplies the panel index when its caption changes. There are no parallel mutable channel and panel counters.
- **Startup and Back.** I removed the document-level `pr-ready` listener, repeated controller checks, manual unsubscription and boot flag. This page sets options before the deferred classic bundle runs. At DOMContentLoaded, [whenReady](../../../src/elements/ready.mjs) waits for six interactive hosts. The portrait layout can complete independently. Display-only hosts have no controller, so including them would prevent startup. The [restore path](../../../after-school/kids-wb/saturday.js#L104-L114) uses [silent selection](../../../src/showtime/sequence.mjs#L20-L39) only on the dial. The comic still fires its own change so the drawing, speech and saved position agree.

```js
keys.options = { change: (_, key, event) => switchMode(key.dataset.mode, event.detail === 0) }

// Inside the readiness callback, after validating the saved channel and mode
channels.controller.select(index, { silent: true })
drawTV(false, shows[index].story[saved?.panel] ? saved.panel : 0)
```

## Layout and cost

[TV controls](../../../after-school/kids-wb/saturday.css#L33-L49) use `pr-button` and [pr-sign](../../../src/direction.css#L85-L93) for tactile surfaces, borders and tilt. The cabinet uses `pr-illustration`, with a stacked overlay and the original SVG. The 31 inside pages share signs, [marquee lettering](../../../src/direction.css#L40-L52) and a single map of portrait and listing colors. I folded the logo gradients into each existing visible SVG. All path data stayed in place.

The [show profile](../../../after-school/kids-wb/boo-crew/index.html) uses a rail inspector for its handbook. [Episodes](../../../after-school/kids-wb/boo-crew/scare-school.html) use a pager for title and airtime and a stage caption under the still. Comics use a pager for issue navigation and keep print-specific layout. The [downloads instructions](../../../after-school/kids-wb/downloads.html) use a wrapping workspace. The catalogs for shows and downloads now choose one or two columns using the minimum item width.

| Site files | Before, bytes | After, bytes | Change |
| --- | ---: | ---: | ---: |
| HTML × 32 | 239,847 | 236,976 | −2,871 |
| CSS × 2 | 33,232 | 32,616 | −616 |
| JS × 2 | 6,840 | 6,725 | −115 |
| **Total** | **279,919** | **276,317** | **−3,602** |

During integration, the Pages check caught a hidden comic image with no initial source. The opening Jet Cat panel now loads lazily and selecting another story replaces it. The totals include that change.

These are raw file sizes excluding library, art and notes. Most of the byte savings came from repeated markup. The JavaScript improvement is the removal of timing dependencies. The site still owns show data, history, the comic link, focus destinations, the cabinet, speech balloons, artwork placement and the 700 px change from side keys to bottom keys. All 35 SVG and five PNG files matched the baseline byte for byte. The 32 HTML paths and the ordered targets of links, images, scripts and stylesheets also matched.

## Findings for maintainers

1. **Keep the classic setup easy to find.** The [choice guide](../../choices.md) explains silent restoration. During this run the [Web Components example](../../web-components.md) still showed manual checks of bubbling ready events. Link a deferred-script example from both guides, including the static fallback and the difference between the bundle being available and hosts being ready. To verify, start with a mounted sequence, append a picker later, detach it and reappend it. I observed zero callbacks before append, one after mount and still one after remount.
2. **Make the rail’s portrait width adjustable if more sites need this.** The [rail](../../../src/collection.css#L105-L124) hard-codes 9rem at 44rem, while split inspectors accept a pane width. My [tablet rule](../../../after-school/kids-wb/network.css#L213-L215) keeps a 100 px portrait between the site’s phone layout and the library breakpoint. Try a width token and container-based collapse. Verify the same profile in 550 and 900 px parents on one wide viewport. The mobile portrait beside the biography with the action underneath remains a custom choice.

I found no new blocking library defect. The old stale-label issue was already addressed in 0.17.1. On 0.18 the disposable two-item sequence read Finish on the last item, Continue on removal and Continue at index zero on reattachment. My own first CSS pass shrank recap headings through selector specificity. I corrected that and checked all 15 at 26 px.

## Verification

- The installed CLI’s `playroom check after-school/kids-wb` and the scoped whitespace check passed. I ran the [Kids’ WB journey](../../../test/after-school.mjs#L126-L143) as a site-only test. The full cross-site suite was outside this run.
- Headless Chromium, WebKit and Firefox followed the guide to Rain of Terror and back via its dated airtime. At 320 and 1024 px they exercised all five channels, keyboard focus, all 15 comic panels, panel-two Back restoration, wraparound, end labels and a real SVG download.
- Chromium loaded all 32 pages at both widths with scripts on and off, 128 loads. Every page was reachable from home in each pass. No resource, duplicate ID, registration or horizontal overflow failures. I checked all 15 dated episode links in both directions without scripts. Reloading panel three with scripts restored CH 03 and Back to show without a channel change event.
- Blocking `collection.css` changed All shows from two columns to a block at 1024 px. Blocking `elements.js` reduced the TV’s seven controllers to zero. The poster and Schedule link remained usable.
- Across 12 widths from 320 to 1280 px the guide stayed inside the TV and the channel arrows measured 44 px high. At 320 px the five in-screen rows are still only 28 px high. The full schedule offers larger targets. Chromium produced one page for every comic at both A4 and Letter. Physical printers, touch hardware and screen readers were outside this test.
