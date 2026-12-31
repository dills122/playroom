# Lady International • After Hours

[Visit the office](https://dills122.github.io/playroom/adventures/lady-international/) · [Try all four gallery sizes](https://dills122.github.io/playroom/gallery/#lady-international)

Catherine’s quarterly report looks suspicious. Open the flip chart, safe and red phone in any order. Each object reveals a short film. Compare the chairwoman’s official statement with an eyewitness account. For a quiet moment, look on the bookshelf beside the green lamp.

## Build an illustrated room

1. Give the painting and the controls the same coordinate system. The [office markup](index.html) puts the desk in a `pr-composition` and the [scene configuration](office.js) defines five controls in the painting’s 1672 × 941 space. The shelf figurine is a separate `pr-anchor`.
2. Give each picture control and its matching directory button the same `data-key`. Playroom’s `pr-connected` in commands mode forwards picture clicks to the ordinary buttons. The keyboard, mouse and touch paths all open the same dialogs through `worlds()`. Style `[data-partner]` to highlight both ends of a pair on hover or keyboard focus.
3. Connect the two accounts with `pr-picker`, `data-pr-panel` and `autoLinks()`. Calling `restore('report', 'official')` when switching cases resets the displayed account. The profile’s `pr-sequence` cycles Catherine’s replies.
4. Check the smallest phone view. Two overlapping regions can send the picture to the fallback directory. Keep targets at least 44 CSS pixels wide and tall without covering adjacent objects. The artwork scales independently of the shelf button’s minimum size.
5. Three cases share the same dialog. Give the safe and its matching archive entry the same `data-pr-discovery="budapest"` value. The Next button points to the next city with the same attribute. The `onActivate` callback receives the destination (`file`), discovery (a city ID) and opener from any route. Only an accepted activation changes the incident. Calling `seen.mark('budapest')` marks both copies and counts the city once. Check the safe’s stamp, reopen Budapest in Case map and compare the total.
6. Open a case and choose Next. Focus moves to the new title, the statement resets and the media matches the city. Open Case map to find the last file highlighted. Escape returns to the office. The original office control is the fallback if a dialog replaces the opener.
7. Try reduced motion or block a film request to read the stills. Change Sound in the viewer, close the file and check its matching office control. The sound preference survives reload while cases reset each session.

[Theme overrides](tokens.css) set the palette. [Office styles](office.css) handle the illustrated desk, placement, hints and player. The [sound helper](../../docs/sound.md) coordinates the two mute buttons, native volume, short object sounds and pausing on close. [Office assets](sound.js) supply the cues and captions. Reduced motion starts each file with three stills. The films carry their own synchronized audio.

## Run it

Open `index.html` in a checkout or serve the repository root. For changes to the authored modules, run `npm ci` and `npm run build` at the repository root. The committed `app.js` bundle lets the gallery preview work over HTTP and from disk. The same imports work in a bundler using the published `playroom-theme` package. Load its `playroom.css`, `connected.css`, `composition.css` and `elements.css` stylesheets and configure the bundler to load MP3s as data URLs and WebVTT files as text.

This example uses Playroom 0.23.1. The site build uses the repository’s own package exports and shared stylesheets. Run `npm run test:pages` to check the gallery integration. Refresh the card with `node scripts/gallery-previews.cjs lady-international` using Playwright Chromium and cwebp.

## Credits

Catherine, Cynthia and the studio lore come from [Shwimp Studio](https://shwimp.studio/#studio). The desk and chair use *Quarterly Results* and *Plaid Throne* from [the studio’s art library](https://assets.shwimp.dev/). The office painting was generated for this project. The three original animations use custom artwork and edited effects from Sound. See [asset permissions](../../ASSETS.md) before reusing the artwork, characters, films or audio.
