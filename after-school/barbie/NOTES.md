# Barbie • My Room

An unofficial study inspired by the [2001 Barbie bedroom](https://www.webdesignmuseum.org/uploaded/fullscreen/2001/barbie-2001.png). The site follows Barbie and her friends through June 2004. The room illustration was generated for this study. The script lettering, icons, postcard, outfit, CD label and three printable projects are original SVG artwork.

## Start in the room

- [Pink Pages!](magazine.html) is the June issue of Barbie’s magazine. See what she forgot at the beach, read the [mailbag](letters.html) and look for Marshmallow’s answer.
- Choose a circled day on the [calendar](calendar.html). Read the [first entry](june-04.html), turn the pages or follow the notes tucked into the scrapbook. The other entries are [June 12](june-12.html), [June 17](june-17.html) and [June 26](june-26.html).
- In the bedroom, open the nightstand, closet or boombox. Your sticker appears in the diary and on the [photo strip](photo-strip.html). Your top and skirt set the colors of the [diary pocket](paper-pocket.html). The boombox label and [CD cover](cd-cover.html) share a name and colors.
- Use the [print shop](projects.html) to save a standalone SVG or print just the design. Choose actual size in the print dialog. The CD insert is 120 mm square. The pocket sheet measures 126 × 125 mm and the photo strip measures 54 × 180 mm.

## Local use

Open index.html or any interior page using the shared folder layout. Keep the repository’s dist, fonts and worlds/runtime folders in place. The pages use ordinary relative links. My room takes you home. Each of the six room dialogs also has a direct address, such as index.html#postcard. Hints reveals all eight interactive objects. Surprise me! gives priority to undiscovered ones.

The stories, calendar and magazine are static HTML. The interactive room, customizations and exports use JavaScript. Current project titles, sticker and palette choices use this tab’s session storage. If the browser blocks that storage, cross-page choices can reset. No external requests, account, tracking or music.

## Playroom

Connected scales controls in the 1536 × 1024 illustration and detects overlap. Worlds opens the six dialogs. Two objects use standard page navigation. Playroom stacks and clusters arrange project controls, navigation, captions and sidebars. The buttons, Fredoka, Nunito and Pixelify are local to Playroom.

A declarative page or dialog target for Connected would avoid wiring activate and replacing aria-pressed on refresh. The directory fallback can duplicate an authored menu. The site keeps the map measurable, hides it while the fallback is active and leaves the text menu available. That lets the map recover on resize.

## Checks

The 12 HTML documents and their destinations were checked on the local server and from disk in Chromium, WebKit and Firefox. Tests covered Back, dialog links, touch, keyboard, all eight surprises, titles and colors moving between pages, all four SVG downloads, and template dimensions in print emulation. Physical printing was not tested.
