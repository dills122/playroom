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

## What Playroom does

Use the public files from `playroom-theme@0.17.0` with `dist/` and `fonts/` side by side. All twelve pages use the theme, World regions, stage styles and Web Components. The interior pages keep native links and explicit layout classes so they can be read before upgrade or with scripts disabled. The static room offers Magazine, Calendar, My diary, Print shop and Mailbag. A printable pattern is still available with the browser’s Print command.

- [The room](index.html) layers a Connected project over the 1536 × 1024 illustration with a World overlay. [Room logic](room.js) positions the labels from the resolved centers and bounds. Worlds opens the six native dialogs. The site owns discovery order, direct fragments and Back. The menu takes focus from the matching picture button before the map hides. Hints transfers focus to Surprise me!
- Use arrow keys in the sticker drawer and Space or Enter to choose. A grid moves focus and a picker manages pressed state. Sequences turn the postcard, change the kitten’s response, choose the shirt and skirt, and cycle the CD and photo palettes.
- [The June diary](june-12.html) uses a sidebar, stacks and pager. The [calendar](calendar.html) combines a seven-column collection and an agenda. [The print shop](projects.html) uses a collection, followed by a workspace and a floating window in each project. [summer.css](summer.css) defines the common color, type and control settings.
- [Keepsakes](keepsakes.js) uses Playroom’s `saveSlot` with a guarded session storage adapter. This version uses one record called `barbie.summer-04.crafts`. Earlier experimental storage keys are separate. [Project logic](pages.js) applies those choices, measures labels and prepares printable SVGs.

## Field checks

See the [field report](../../docs/research/after-school-field-test/barbie.md) for the npm comparison, blocked assets, exact browser checks and remaining gaps. The shared [after-school journey](../../test/after-school.mjs) checks the bedroom focus handoff, diary link and outfit transfer with storage blocked. The field test used headless browsers, including print emulation in Chromium. Physical printing and screen reader use remain untested.
