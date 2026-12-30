# Playroom 0.21 field notes

[Open the six sites](../../../after-school/index.html) · [Make a picture map](../layout-lab/author.html) · [Compare the 0.20 study](../after-school-020/README.md)

## What moved into the package?

The most reusable parts were small. A control can choose the visible panel. A cover can finish, reverse or stop. A drawing can zoom in without owning page navigation. History entries, editorial content, audio and art direction still belong to each example.

| Site and experiment | Package behavior | Page code |
| --- | --- | --- |
| [Treehouse](../../../after-school/sector-v/index.html) · try Command center, Enter, then Back | The new camera holds the drawing, a split cover waits for the next document and travel can restore a replaced opener. | [Hatch positions, shutter art and sound cues](../../../after-school/sector-v/transit.js) |
| [My Room](../../../after-school/barbie/index.html) · flip the postcard, close, reopen | A sequence controls the front, note and diary link. Worlds recovers focus when a phone rotation removes the opener. | [Fallback text and reset on close](../../../after-school/barbie/room.js) |
| [Saturday TV](../../../after-school/kids-wb/index.html?show=boo-crew) · switch channels, then use Back | Four controls render the same channel, including after a silent restore. | [Shareable URLs and the browser history entry](../../../after-school/kids-wb/saturday.js) |
| [Show central](../../../after-school/nick/shows.html) · open a show, then an episode | Travel waits for a CSS cover on show links. | [Link selection and tuning artwork](../../../after-school/nick/tuner.js) |
| [Postcards](../../../after-school/playhouse/postcards.html#rocket) · change stamp and greeting, leave and return | Named panels and a silent restore replace positional checks. | [Read older numeric history entries and save new choices](../../../after-school/playhouse/valley.js) |
| [FFFBI](../../../after-school/fffbi/index.html) · open a case, try Full case file and Escape | The same handoff works inside a dialog. | [A classified stamp on full copies only](../../../after-school/fffbi/filing.js) |

## Costs relative to 0.20.0

The [author file comparison](../../../test/after-school-consumer/measure.mjs) covers 196 pages. The [cold visit estimate](../../../test/after-school-consumer/transfer.mjs) compresses each homepage, its direct scripts and styles separately with gzip. It includes registration bundles and omits images, fonts, network overhead and later visits. The six totals treat each homepage as a fresh visit.

| Site | Change in custom JS bytes | 0.20.0 first visit | 0.21.0 first visit | Difference |
| --- | ---: | ---: | ---: | ---: |
| Treehouse | −2,613 | 99,035 | 73,691 | −25,344 |
| My Room | −114 | 55,419 | 60,453 | +5,034 |
| Saturday TV | +1,042 | 52,721 | 53,224 | +503 |
| Nick | −176 | 43,919 | 44,033 | +114 |
| Playhouse | +21 | 55,126 | 55,266 | +140 |
| FFFBI | −216 | 39,065 | 41,917 | +2,852 |
| **Total** | **−2,056** | **345,285** | **328,584** | **−16,701** |

- **The patch did most of the work on transfer size.** In 0.20.1 Treehouse switched to nine named registrations and reached 71,759 bytes. The new behavior in 0.21 adds 1,932 bytes there. Together the six homepages cost 10,575 bytes more than 0.20.1.
- **A shared helper has a cost.** The three trip scripts went from 251 to 178 lines. The optional effects file costs about 2.5 KiB compressed. My Room adds an entire connection helper for one postcard. A site with one simple flip could reasonably use the sequence callback alone. Reuse the helper across several groups to make the import worthwhile.
- **The site scripts shrank slightly.** JavaScript went from 112,033 to 109,977 bytes, or 87,577 to 86,469 after identical minification. Custom CSS stayed at 136,750 bytes. HTML grew 3,605 bytes including new script tags. No artwork changed. The main theme grew from 12,445 to 12,559 gzip bytes with the new motion tokens. Its test budget increased by 128 bytes to 12.375 KiB.
- **State still belongs to the site.** Saturday TV took more code because a channel is now shareable and survives browsing history changes. The [restore API](../../auto-links.md) gives a framework the same way to apply state without starting another write.

## Try the authoring workflow

In [Layout Lab 6.2](../layout-lab/author.html), press **Try map → Visit Lighthouse → Visit Porthole**. Back twice returns to the starting selection. Edit a box in Lantern Cove, then check Moonlight Cove. Variants share geometry, labels and order. Each has its own picture, notes and links. Choose **+ Scene** for an independent layout.

Remove a destination, use **Journey check** to find the missing link and repair it from **Edit scene links**. Try the four effects and the instant option. Download a standalone HTML file, an Astro page or editable JSON. The editor accepts 6.1 projects and limits projects to 12 scenes to bound embedded artwork.

## Recheck a change

```sh
npm run build
node src/check.cjs links . after-school
node test/after-school-consumer/measure.mjs v0.20.0
node test/after-school-consumer/transfer.mjs "$OLD_SITE" "$OLD_SITE" . "$PLAYROOM_CONSUMER/node_modules/playroom-theme"
npm run test:qualify
node test/treehouse-cache20.mjs
```

Use a checkout of v0.20.0 for `OLD_SITE` and a clean installation of the local tarball for `PLAYROOM_CONSUMER`. The browser checks include late registrations, interrupted effects, hidden openers, keyboard operation and real page changes. Physical device input, live screen-reader speech and a first-time human build still need separate review.
