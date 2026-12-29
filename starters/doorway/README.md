# Moonlight Post

Open [index.html](index.html) directly in a browser. Each door previews the same mailroom. **Enter** is an ordinary link to [room.html](room.html), so opening a new tab and bookmarking the letter both work. **Back** leads to the door you used.

| Door | What to copy |
| --- | --- |
| HTML + CSS | Start with the first `details`, its `summary`, picture and Enter link. They work without scripts. |
| Worlds helper | The middle door uses `Playroom.worlds` for a local room. The `data-pr-open` button names the dialog. `data-pr-close` dismisses it. |
| Web Component | The last door wraps a native dialog in `<pr-dialog>`. Once the controller is ready, its `open()` and `close()` methods control the preview. |

[doors.js](doors.js) moves each enhanced preview into its dialog and leaves an open disclosure alone if a script arrives late. The doors change from a row to a list in [site.css](site.css). They keep their IDs and focus because only the layout changes. Press Escape in a preview, narrow the window and check that the same door has focus.

[letter.js](letter.js) uses `Playroom.collection` for one saved letter. Open the letter twice on the same origin and try Save in one tab and Remove in the other. The storage event updates both copies. Some browsers isolate local files. Use a local web server for the two-tab check. With storage blocked, the page explains that changes last only in memory and the letter still prints.

Keep the extracted folder structure. Both pages use relative paths to the bundled distribution and fonts. To customize the site, replace [door.svg](door.svg), edit the three previews and change the letter in [room.html](room.html). Keep the matching URL fragments when renaming a door.
