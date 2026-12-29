# Playhouse Disney · The Valley

The [2005 reference](https://www.webdesignmuseum.org/uploaded/fullscreen/2005/playhouse-disney-2005.png) puts preschoolers in a landscape and gives adults a narrow lane of colored paper tabs. I kept that hierarchy, the stepped blue page, the silver navigation bar and the swirly clouds. The new SVG drawing uses the paths, show signs and colors of each building to lead visitors around the valley. On phones the map stays together and the paper tabs move underneath.

Try the Blue House for a four-page read-aloud, or pick a picture and greeting at the mailbox. The sun changes the time of day. The schedules are examples. Cards and coloring pages use the browser’s print dialog. Nothing is sent online.

## Playroom

- The map uses `pr-scene`, `pr-hotspot` and percentage positions. The native links and sun button carry the artwork, so the illuminated building and its keyboard target are the same element.
- `pr-storybook` and `pr-pager` frame both the story and the illustrated craft. `pr-controls` and `pr-button` support the postcard and helper choices. The local Fredoka and Nunito faces work well for lettering and read-aloud text.
- Below the scene’s 28rem breakpoint, the default brings hotspots into flow. I kept the percentage positions there, with a 44px minimum hit area and separate sizing for the small drawings. A per-scene option to keep the arrangement on narrow screens would help for illustrated buttons. Resetting native buttons also needed care because unlayered CSS wins over Playroom's component layer.
- Keep the shared Playroom distribution and its fonts in place to run these pages offline.

## Second pass · a site behind every landmark

Each stop now has its own HTML document. The five show entrances use the same silver bar and paper tabs as the valley, with different mastheads, scene art, and local links. Each read-aloud and craft sequence gives every spread or step a stable URL. The book controls use native links in Playroom’s pager. A fragment on the page-turn links lands at the content on phones.

The TV guide has weekday and weekend routes with direct links to both shows and activities. Times are illustrative. There are four craft sheets and four other printable pages. Only the current browser history entry holds the sun setting or postcard choices. Back can restore them without a login, cookie, storage database or server.

The pages are ready to open from disk alongside the shared Playroom distribution. Use the ready-made HTML files for the gallery and archive.

## Web Components pass

All 58 documents include the shared element styles and registration script. The home page uses a `<pr-sequence>` for day and night. The sun button keeps its SVG during a turn. The postcard greeting uses a second sequence with real headings. The picture and print controls appear only when their handlers are available.

Each of the 24 reading pages uses `<pr-storybook>` with a native article, a named `<pr-pager>` with real links, and a skip link to the reading heading. Back and Next precede the numbered links in the document and on screen. Each illustration has a description. The four directions sheets repeat those descriptions beside the same steps. Follow the [window craft](night-window.html) and open print preview to check all three steps.

### What the site still owns

- The six landmark links, logo and required subset of the original `art.js` drawings live in the HTML. This adds bytes and means refreshing the inline copies after an illustration changes. In return, every picture is available directly from disk, even with scripts disabled. The map uses the scene CSS because its background is inline SVG. The scene helper checks a direct image child to decide when positioning is ready.
- The site owns history for postcard choices and the time of day. Sequences handle cycling, while document navigation stays in anchors.
- Printing a nested article still needs local CSS. The print rules reset the parent grid, hide navigation and keep each picture with its step. Hiding every direct child of the body except the article would hide the entire portal.
