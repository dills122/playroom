# Barbie’s bedroom on playroom-theme 0.17.0

**I would ship the layout primitives again. I would spend the next release on the boundary between a picture and a real link.** The nicest thing about this rebuild is that one sketch of eight objects now drives the buttons, the yellow labels and a usable small-screen alternative. The most expensive part was still deciding what happens to the visitor when one of those objects stops being a button.

Try the [bedroom](../../../after-school/barbie/index.html), then Calendar, June 12 and the yellow postscript. Change the top and skirt once each. The matching printable pocket should have a turquoise band and a lilac body. Try Back, Escape and the same trip after blocking storage. This short trip crosses a static calendar, a diary spread, a native dialog and a print workspace.

## What changed

I started from the 12 pages in this worktree. The baseline already used Connected, Worlds, two palette sequences, some stacks and clusters, and Playroom buttons. It already transferred focus on narrow screens and carried outfit numbers in the URL on a failed save. I kept those behaviors. I tested the public browser files from the clean npm installation on port 4296 against the server’s `/before/` pages. All asset references stay relative to Pages. The library source files linked here compared byte-for-byte equal to their copies in the installed package.

| Area | Starting point | Rebuild |
| --- | --- | --- |
| [Bedroom](../../../after-school/barbie/index.html#L72) | A positioned image wrapper, hand-built toolbar and menu, Connected underneath the hints | [World regions](../../../src/world.css#L4) place the masthead, screen, overlaid drawing and dock. The nav, dialog shells, tool buttons, swatches and inputs use package styling. |
| [Diary](../../../after-school/barbie/june-12.html#L99) | A two-column CSS grid, another grid for narrow dates, decorative labels on renderer nodes | The book is a wrapping sidebar with a stack for keepsakes. Dates use real anchors in `pr-nav` and the page turner is a `pr-pager`. The room’s hints use public geometry. |
| [Magazine](../../../after-school/barbie/magazine.html#L99), [calendar](../../../after-school/barbie/calendar.html#L99), [letters](../../../after-school/barbie/letters.html) | Local two-column grids and link rows | A collection for the cover and contents, sidebars for agenda and correspondents, list items for story links, a window around the month. A zero-gap collection with a 14% item minimum makes seven columns. |
| [Print shop](../../../after-school/barbie/projects.html) and [three studios](../../../after-school/barbie/paper-pocket.html#L99) | Fixed grid areas positioned the heading beside the bench | A collection for the three designs. Each project starts with its heading, followed by a workspace with a floating window and instructions. The same source order reads naturally on a phone. |
| [Activities](../../../after-school/barbie/room.js#L123) | Hand-written pressed state, next indexes, label changes and click handlers | A picker and three-column keyboard grid share the six sticker buttons. Sequences handle the postcard, cat, two closet choices and disc colors. The two print palettes still use sequences. |
| [Craft state](../../../after-school/barbie/keepsakes.js) | Individual storage keys and an in-memory Map | One validated `saveSlot` record, tab storage through a lazy adapter, one selected outfit, a check before refreshing unsaved work and the existing two-number fallback. |

These are the two changes I would show another author first. The old book declared `grid-template-columns:1.55fr 1fr` and switched to one column at a breakpoint. The [layout library](../../../src/layouts.css#L18) now owns wrapping and allocation. The local page sets the desired reading width and binds the halves together.

```html
<div class="book pr-sidebar sky">
  <article class="story">…</article>
  <aside class="scraps pr-stack">…</aside>
</div>
```

The old closet advanced an integer with `(top+1)%colors.length` in a click handler. Now [one helper](../../../after-school/barbie/room.js#L179) gives the package a next button and the actual palette. The same function drives the skirt and round CD label. This is the essential configuration, with the button lookup inlined.

```js
host.options = {
  next: button, items: colors, end: 'wrap', initial: keepsakes.data.top,
  change(_, index) {
    if (index !== keepsakes.data.top) dress(keepsakes.write('top', index))
  }
}
```

That guard matters. [Sequence selects the initial item during mounting](../../../src/showtime/sequence.mjs#L15) and also calls `change` on a programmatic selection. On Back, the page restores the saved choice before selecting it in the controller. Otherwise a simple visit can write over a draft.

## Where the package earned its place

I blocked one asset at a time in Chromium at 1024 × 768, using a new context for each run. These measurements describe this site only.

| Condition | Measured result |
| --- | --- |
| Before and after, all files available | The bedroom went from one mounted controller to eight. Both had eight active picture targets and six dialog entries in the text menu. |
| Block `playroom.css` | The three project links went from one row to three. The June 12 keepsakes moved from level with the story to 342 px below its top. |
| Block `world.css` | The map origin moved from 5 px to about 574 px below the image’s top. The site disables the misplaced picture controls. The six dialog buttons remained visible. I opened the closet and the calendar through the menu with the stylesheet blocked. |
| Block `elements.js` | Zero controllers and zero picture buttons. Five ordinary links remain visible on the bedroom, including direct access to the print shop and mailbag. The diary still has its two-column layout. |

The separate CSS entry points made the experiment easy. The [shared shelf](../../../after-school/barbie/summer.css) sets a palette, type, button spacing and navigation colors. An explicit component class on a semantic element lets the browser draw it without waiting for registration. I kept anchor navigation throughout. There is no reason to turn twelve independently readable pages into an in-memory route list.

## What was hard and what I would change

### 1. Give Connected a supported navigation mode

**Confirmed behavior.** [Connected creates a button](../../../src/showtime/connected.mjs#L547), [sets pressed state and clips it to the outline](../../../src/showtime/connected.mjs#L669). Click Calendar in the picture, then compare its context menu with the Calendar link below. A handler can navigate, but only the real link lets the visitor copy the destination or open it in another tab. The generated selection state makes sense for a choice. It is misleading on a closet opener.

**Workaround.** [The room decorator](../../../after-school/barbie/room.js#L78) removes pressed state, marks dialog openers and routes by ID through an authored menu. Worlds handles the native dialogs. [Room history](../../../after-school/barbie/room.js#L13) tracks discoveries and distinguishes a direct `#style` visit from a dialog opened inside the room. [Worlds](../../../src/showtime/worlds.mjs#L167) opens a dialog without adding that fragment. This is a deliberate routing decision.

**Recommendation.** Offer opt-in command and dialog semantics, plus a host resolver that can supply a real href for a link. Keep selection as the default and destination IDs opaque. Exercise an anchor’s modified click and a dialog’s Escape path after a resize. I retested the older activation-state concern against npm by activating Diary twice. Both times the callback and report agreed on `active === true`. [The shipped code](../../../src/showtime/connected.mjs#L557) resolves the control after selection. I found no stale callback defect in this package.


### 2. Make fitting an overlay and handing off focus one documented example

**Confirmed integration cost.** The [screen](../../../src/stage.css#L64) has a 5 px border. The [World overlay](../../../src/world.css#L33) fills the complete stage cell. The picture’s content rectangle is smaller. The hit layer needs the content rectangle. This is easy to miss with a plain screenshot. [Room CSS](../../../after-school/barbie/room.css#L29) currently knows the inset. The [room script](../../../after-school/barbie/room.js#L70) uses `center` and `box` to position ordinary, pointer-transparent labels outside the clipped buttons. Container units keep type readable at phone size. I could drop the previous dependency on `button.parentElement` and renderer layer classes. I still have to forward pointer and focus changes to the separate labels.

**My mistakes.** I initially forced the image’s 1.5 ratio onto the bordered screen. The button centers drifted by over 1.5 CSS pixels in my test. Letting the image determine its natural height fixed that. Moving the sticker into the overlay also invalidated my old CSS selector. Checking the element under the smiley caught that error. I fixed the selector and retested the diary. Neither fault was a package defect.

**What I would change.** Expose the frame inset through a documented token or a fitted content slot, ideally with a caption mount point. Show how to use an external menu when the drawing supplies its own directory. [Connected](../../../src/showtime/connected.mjs#L497) already gives the host the fallback decision and reasons. That was enough to transfer focus before hiding the duplicate controls. I chose to keep the map measurable so rotating back restores the picture.

**Acceptance test for the next release.** Put an eight-target picture inside a framed World with a 5 px border and change the border to 8 px. Include one decorative sticker over a control. Verify that all centers still hit their intended targets and that the sticker does not intercept clicks. At the original inset, focus Diary at a viewport width of 314 px, then narrow to 313 px. My diary in the text menu must receive focus. Expand again, then focus Hints and shrink. Surprise me! must receive focus. Repeat with the closet dialog open. Escape must land on its visible opener. Do this without accessing a generated parent or private class.

### 3. Document sequence initialization, restoration and keyboard composition together

The public options for [picker, grid and sequence](../../../src/elements/bindings.mjs#L56) were small enough to understand quickly. The controller shapes were less obvious. The [picker](../../../src/playroom.js#L47) returns a callable selector. Passing `-1` clears the pressed state. The [sequence](../../../src/showtime/sequence.mjs#L43) exposes `select` and `reset`. Their callbacks also differ. Programmatic picker selection updates the buttons silently. A sequence selection invokes its change callback. The [sticker code](../../../after-school/barbie/room.js#L139) must repaint after a silent restore, while the clothing code must avoid an unnecessary save during restoration.

I would add a two-control sample with an explicit event table covering mount, pointer, arrow, programmatic select and Back. Verify that ArrowRight moves focus from Daisy to Smiley without changing the chosen sticker, Space selects it once, Peel off clears the choice and returns focus, and Back restores both palette and title without a spurious write. A consistent controller interface in a future major release could remove some of that special knowledge.

### 4. Put the two-document save example beside Worlds

[SaveSlot](../../../src/progress.js#L18) already supports a custom storage object, validates a record and reports failed saves. That is the right capability. The detail worth surfacing is that even reading `window.sessionStorage` can throw before the helper receives it. My adapter reads it inside each method. That lets the helper report failure. A memory-only record still ends when a new document replaces this one.

I kept a small, validated `#outfit=1,2` fallback on the link. The pocket can recreate the outfit without storing a typed title in the address. The [receiving page](../../../after-school/barbie/pages.js#L18) rejects malformed numbers. A docs example should show this distinction between per-document memory and a durable second page. Test both getter denial and a write-only failure, then go Back to an unsaved title. I forced the getter failure in all three engines. A second Chromium check let reads succeed and made writes throw. The pocket still received both colors. The new slot has a distinct name and does not import the earlier experimental keys.

## What stayed local and why

I kept the original artwork and source URLs. The paper rings, tilted snapshots, flower pattern, lettering, selected sticker placement and print dimensions are specific to Barbie. The app still owns the correspondence between a shirt and a pocket band, the mapping of stickers to SVG symbols, the round label drawing, title fitting and serialization. The magazine, diary and print instructions are ordinary HTML. The most useful library additions here would make picture navigation and the existing helpers easier to combine.

For a reality check I summed the uncompressed local CSS and JavaScript files in the supplied starting folder and the rebuild. CSS went from 29,651 to 28,090 bytes. JavaScript went from 12,828 to 14,609 bytes. These counts include comments and formatting and exclude HTML and all shared distribution files. I removed individual palette counters, direct pressed-state loops and the custom storage Map. The adapter, guarded restoration and independent hint layer more than consumed those savings. **I got better keyboard behavior and clearer layout ownership, with a 220-byte increase in the combined local CSS and JavaScript.** I found integration costs and documentation gaps. I did not confirm a new release-blocking library defect.

## Checks actually run

- The installed `playroom check after-school/barbie` passed. The rebuilt pages use the npm package served under `../../dist/`. I used the source files to interpret observed results, with no imports from source.
- Headless Chromium, Firefox and WebKit each loaded all 12 pages with scripting both enabled and disabled at 1280, 768, 641, 390, 320, 313 and 280 CSS pixels. That is 504 page, width and script combinations. There was no document-level horizontal overflow, missing component mount on scripted runs, reported component error or failed resource in that sweep. All 12 pages were reachable through visible links in the narrow static run. I gave the five tabs two rows at 280 px after seeing crowded text. The tilted keepsakes still project beyond their own inner wrappers by design.
- In each engine I measured the eight button centers at 320, 390, 1024 and 1440 px, with a 768 px viewport height. Every projected center hit its key. The maximum measured discrepancy was below 0.27 CSS px, using the image’s client dimensions. At 320 px the shortest target was about 45.07 px. I measured centers only. Curved edges need separate checks.
- The three engines also passed Diary and Hints focus handoffs, resize with an open closet, Escape, the June 12 journey, blocked storage, invalid outfit numbers, sticker arrow navigation, removal, hit testing through the sticker, palette wrap, postcard, kitten, profile, CD title and color restoration through Back, and the pocket title in the SVG data URL.
- Chromium print emulation measured a 120 × 120 mm cover, 126 × 125 mm pocket and 54 × 180 mm strip. I did not test a physical printer, assistive technology, a real phone, every combination of failed assets or the full cross-site suite.
