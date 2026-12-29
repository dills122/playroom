# Barbie • My Room

An unofficial study inspired by the [2001 Barbie bedroom](https://www.webdesignmuseum.org/uploaded/fullscreen/2001/barbie-2001.png). The site follows Barbie and her friends through June 2004. The room illustration was generated for this study. The script lettering, icons, postcard, outfit, CD label and three printable projects are original SVG artwork.

## Start in the room

- [Pink Pages!](magazine.html) is the June issue of Barbie’s magazine. See what she forgot at the beach, read the [mailbag](letters.html) and look for Marshmallow’s answer.
- Choose a circled day on the [calendar](calendar.html). Read the [first entry](june-04.html), turn the pages or follow the notes tucked into the scrapbook. The other entries are [June 12](june-12.html), [June 17](june-17.html) and [June 26](june-26.html).
- In the bedroom, open the nightstand, closet or boombox. Your sticker appears in the diary and on the [photo strip](photo-strip.html). Your top and skirt set the colors of the [diary pocket](paper-pocket.html). The boombox label and [CD cover](cd-cover.html) share a name and colors.
- Use the [print shop](projects.html) to save a standalone SVG or print just the design. Choose actual size in the print dialog. The CD insert is 120 mm square. The pocket sheet measures 126 × 125 mm and the photo strip measures 54 × 180 mm.

## Local use

Open index.html or any interior page using the shared folder layout. Keep the repository’s `dist/` and `fonts/` folders in place. The pages use ordinary relative links. My room takes you home. Each of the six room dialogs also has a direct address, such as index.html#postcard. Hints reveals all eight interactive objects. Surprise me! gives priority to undiscovered ones.

The stories, calendar and magazine are static HTML. The interactive room, customizations and exports use JavaScript. Current project titles, sticker and palette choices use this tab’s session storage. If a write fails, the closet warns you and the pocket link carries the two color numbers in its fragment. The printable checks both numbers before applying them. Other choices, including typed titles, stay in the current document if storage is blocked. No external requests, account, tracking or music.

## Web Components in v0.17

All twelve pages load `dist/elements.css` and `dist/elements.js` alongside the theme. Explicit classes keep the layout readable before the components register. The diary, calendar and magazine still use plain links.

- [room.js](room.js) assigns a 1536 × 1024 project to `pr-connected.options`. The eight controls share keys with the menu. Two follow links. The other six open native dialogs through `dist/worlds.js`. The site owns the fragment history so a diary link can open the closet directly.
- The picture has its own text menu. When Connected reports fallback, move focus to the matching menu item before hiding the duplicate directory. Hints gives focus to Surprise me. Keep the board measurable so it can recover. If the phone rotates while a dialog is open, check `map.controller.report.fallback` when it closes and use the menu if the browser lost the opener.
- [pages.js](pages.js) gives the CD cover and photo strip a wrapping `pr-sequence` of palette pairs. `pr-stack` and `pr-cluster` arrange controls and page links. Try changing the label in the boombox, then returning to its cover with Back.

Two integration details still live here. The room replaces the generated pressed state with appropriate dialog hints and relies on its text menu for native link behavior. The floating yellow labels use a renderer layer and a site-specific scale calculation to stay readable. A supported label attachment point would make that easier to maintain.

## Checks

The Web Component pass covered all 12 pages at 1250, 375 and 320 CSS pixels in Chromium, Firefox and WebKit, plus the room at 314, 313 and 280 pixels. Checks included the diary focus handoff, Hints, open dialogs, Back, printable colors with blocked storage, and palette wraparound. The static stories were also opened with scripts off. Physical printing was not tested.
