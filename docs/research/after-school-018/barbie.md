# Barbie’s bedroom on Playroom 0.18

**The wall calendar finally behaves like a link.** In the earlier [bedroom](../../../after-school/barbie/index.html), clicking the calendar worked because my script sent the browser to another page. Now I can open the picture’s calendar or diary in another tab, copy its address, or press Enter. The same two anchors in the menu supply the URLs. The closet, sticker drawer, portrait, postcard, cat and CD studio remain buttons that open dialogs. That distinction is the biggest improvement over my [earlier build](../after-school-field-test/barbie.md).

I would keep this API. I found one keyboard regression on short screens in the tested candidate. The maintainer fixed it in Connected. I verified the updated package code in three browsers and removed my temporary workaround.

## Where the code went

I compared the twelve documents at `f83f846` in the supplied before folder with this rebuild on the `758f562` worktree. The before server uses the earlier 0.17.0 npm build. The candidate server used the installed `playroom-theme-0.18.0.tgz`. I verified that all eight served distribution files used by this site matched the package byte for byte.

| Local source | Before, bytes | Candidate, bytes | Change |
| --- | ---: | ---: | ---: |
| Three CSS files | 28,090 | 27,707 | −383 |
| Three JavaScript files | 14,609 | 13,473 | −1,136 |
| Twelve HTML documents | 128,658 | 128,066 | −592 |
| **Total** | **171,357** | **169,246** | **−2,111** |

These are uncompressed on-disk sizes including whitespace and comments. They exclude the shared package, notes, fonts and external artwork. Inline SVG counts as HTML. I kept the illustration, artwork and content. The bedroom WebP and two standalone SVGs were byte-identical. These counts describe maintenance cost more directly than page weight. Each visitor loads only the documents they open.

### The room

[Room setup](../../../after-school/barbie/room.js#L71) now gives Connected a directory and a host for hints.

```js
directory: { root: nav, mode: 'commands' },
hints: root.querySelector('.labels'),
```

The menu provides the keys, link destinations, dialog semantics and names. Previously I created eight spans, calculated their positions from each control’s bounds, forwarded pointer and focus events, stripped the generated pressed state and dispatched the picture action myself. [Connected](../../../src/showtime/connected.mjs#L559) and its [partner handling](../../../src/showtime/partners.mjs) do that work now. There are still eight picture targets, eight hint labels and eight interactive controllers. Two of the picture controls changed from buttons to anchors. All six picture buttons mirror the menu’s `aria-haspopup` and `aria-controls`, and none of the eight controls claim to be pressed.

[The drawing overlay](../../../after-school/barbie/index.html#L99) uses `data-inset="screen"`. The [stage stylesheet](../../../src/stage.css#L64) gives it the same inset as the image border. I removed the local 5 px margin. [Room styles](../../../after-school/barbie/room.css#L42) still give the labels their yellow paper look, respond to `data-partner` and nudge a few captions on narrow screens. The sticker stays at the illustrated spot on the book even when the map switches to a list. I kept it independent of the selected target and made sure clicks pass through it.

### Diary, magazine and print shop

The eleven interior footers use the package’s centered, wrapping controls on the footer itself. The project actions use the same layout. The [magazine](../../../after-school/barbie/magazine.html), [calendar](../../../after-school/barbie/calendar.html) and [mailbag](../../../after-school/barbie/letters.html) have no mutable craft state. Each used to load four scripts. Each now loads only `elements.js`. The dated entries still display the selected sticker. The project gallery still reads the live designs.

[The room](../../../after-school/barbie/room.js#L198) waits for its eight controllers with [whenReady](../../../src/elements/ready.mjs). A saved sticker is a key, so [picker.selectKey](../../../src/playroom.js#L72) replaces searching the button SVGs by href and converting the result to an index. The three palette sequences and the [print projects](../../../after-school/barbie/pages.js#L19) use `initial:false` and `select(index, {silent:true})`. One paint routine now serves both restored and edited projects. Previously I had a guard against saving the initial selection and separate color-update code inside the click path.

I counted storage writes. Loading the bedroom and restoring a saved outfit after reload wrote nothing. Choosing a top and a skirt wrote twice. In a separate CD-cover probe, a silent selection changed the sequence index with zero writes and zero `pr-change` events. One real press of New colors produced one write and one event. Silent selection updates the [sequence](../../../src/showtime/sequence.mjs#L21) itself. The site still has to paint its SVG.

## Highest priority for the maintainer

**A correct focus target can still be off screen.** The initial 0.18.0 tarball’s `partners.prepare` calls `focus({preventScroll:true})` when a control becomes too small. I reproduced this in Chromium, WebKit and Firefox. At 314 × 320 CSS pixels, focus the diary in the picture, then resize to 313 × 320. The boombox crosses the 44 px threshold and the directory takes over. The active element becomes the My diary link in all cases.

| Version | Focused link’s vertical bounds after resize | Visible inside 320 px? |
| --- | ---: | --- |
| Original, local focus transfer | 243–287 px | Yes |
| Candidate, package transfer alone | 479–523 px | No |
| Temporary site workaround, since removed | 266–310 px | Yes |
| Maintainer’s updated Connected build | 243–287 px | Yes |

The ordinary 768 px tall test passed before the fix. Checking only `document.activeElement` missed the regression. I tried `scrollIntoView({block:'nearest'})` on focus entering the menu and added a small scroll margin. That worked in all three engines. I removed both once the maintainer moved [focus transfer](../../../src/showtime/connected.mjs#L725) to [partners.handoff](../../../src/showtime/partners.mjs#L62), which calls `item.focus()` after the controls have been updated.

I reran the 314 → 313 px resize with the site workaround removed. I substituted the maintainer’s rebuilt worktree `dist/elements.js` for that one response on the candidate server. Chromium, Firefox and WebKit all restored the original visible position. The rest of this report covers the installed tarball. Keep both the active key and the fully visible target rectangle in the integration test. A nested scrolling container would be a useful follow-up. I did not test that case.

I kept two other decisions local. When Hints itself disappears, Surprise me! receives focus. If the World stylesheet fails, the picture and map can sit in separate rows even when the geometry inside the drawing is valid. The room detects the missing grid and hides the misplaced controls. The native menu remains. The app also owns the fragment history, no-repeat discovery order, storage-denied outfit URL, sticker artwork, title fitting and physical print sizes.

## Verification

- The installed `playroom check after-school/barbie` passed. I ran the site on the loopback server on port 4318, keeping the relative distribution paths used by Pages.
- Chromium, Firefox and WebKit loaded every document with JavaScript on and off at 1280, 768, 641, 390, 320, 313 and 280 px. Across 504 layout checks there was no page-level horizontal overflow, missing scripted component mount or failed resource. All twelve pages were reachable from the static bedroom at the narrowest width. Some tilted keepsakes extend beyond their own inner wrappers by design.
- At 1024, 390 and 320 px I changed `--pr-screen-edge` from 5 to 8 px on the room. In each engine the overlay origin matched the inner picture edge. All 144 target-center checks hit the right key. The largest measured center difference using the fractional image rectangle was under 0.51 CSS px. I did not test every point along the curved edges.
- I checked hover and keyboard pairing, Diary and Hints focus transfer, Escape after a resize, native link activation, eight distinct Surprise me! visits, the postcard, kitten, sticker keyboard grid, peeling, click-through, CD title and color restoration through Back, and the June 12 journey into the closet and pocket. Chromium also opened the diary in a new tab with a modified click.
- All three engines carried turquoise and lilac through a denied storage getter and rejected malformed outfit numbers. Chromium also passed denied writes and missing World CSS. Blocking `elements.js` left five visible bedroom links and an editable CD title with a working export URL.
- All three engines parsed the three generated project SVG data URLs with an ampersand in the title. In print emulation the cover was 120 × 120 mm, the pocket 126 × 125 mm and the strip 54 × 180 mm. The June 12 and pocket screenshots at the 1024 × 768 Chromium viewport matched the before captures byte for byte. I did not use a physical printer, a phone or a screen reader. Cross-site release checks are separate.
