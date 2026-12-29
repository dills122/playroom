# Nick after school

The [2004 portal](https://www.webdesignmuseum.org/uploaded/fullscreen/2004/nick-2004.png) suggested a silver portrait rail, lime section bars, beveled controls, tiny show listings and a two-column arcade with hexagonal portraits. The local study gives the big feature slot to an original surf cat. All nine shows, characters, illustrations and activities are original. The TV schedule is fictional. The poll changes the feature artwork locally. The featured activity is five rounds of lane selection, and each of the other eight is a short puzzle.

Playroom supplies the display type, tactile buttons, catalog grid, searchable catalog and local collection. The strip variant assumed more height than this tightly cropped face ribbon could use, so the ribbon has custom CSS. A configurable strip thumbnail height would help.

Chromium smoke check at 1024 and 375 pixels wide found nine entries with no page overflow. At phone width the test also completed the surf course, saved a show, checked myNick, searched for Luna and voted.

## Poll and layout refinements

Poll in the main navigation jumps to the choices, especially useful on phones where the schedule and poll follow the catalog. Each vote sets the water and foam colors on one shared SVG drawing. The result shows a cropped preview and a link to the full wave. Changing the vote returns focus to the chosen radio button. The vote lasts until reload, while myNick saves favorites on this device.

Small starbursts on the lime navigation and a dark edge and shadow on each hexagon echo the archive. A final unpaired catalog entry spans both columns. The original surf course and eight puzzles remain intact.

All four poll colors matched between preview and banner in Chromium, Firefox and WebKit at 320, 390 and 1024 pixels. Chromium also passed direct file loading for the poll, five layout sizes, and phone and desktop checks for the directory, schedule, saved shows and all nine activities.

## Second pass • Browsing beyond the homepage

The portal now contains 52 directly loadable HTML documents, including this week’s fictional TV Times for December 6–10, 2004. Use ordinary browser Back or the All Nick link to retrace a visit. The links are relative so the pages can be opened from the local album or from disk alongside its Playroom folder.

- Shows has nine illustrated profiles, each with a character fact sheet and three episodes. The episode guides include a synopsis, a detail to spot and linked air times.
- TV Times has 45 half-hour slots over five weekdays. Show names open profiles and episode titles open their guides. Each day has its own browser title and a Nick Buzz feature.
- Games groups the original surf activity and eight short puzzles by category. Each entry has instructions and a link to the show.
- Nick Buzz has five stories, including Fin’s interview, a tour of Luna’s locker and Ham’s mailbag.
- myNick remembers favorite shows on the current browser. Search covers 58 pages and activity links. Use Go! for the whole site.

The same original drawings appear in the portrait rail and department banners. Each show has its own colors and prop. The lime bars, silver controls, orange promos and little numbered episode tabs keep the visual language close to the [2004 reference](https://www.webdesignmuseum.org/uploaded/fullscreen/2004/nick-2004.png).

## Playroom 0.17 Web Components

Open [All Nick](index.html) with the repository's `dist/` and `fonts/` in place. All 52 pages load the local element styles and deferred script. The site scripts set `.options` before registration. The portrait strip uses `<pr-sequence>` with wraparound arrows, and `<pr-dialog>` opens a native game dialog. With scripts off, the show directory, episodes, articles and schedules still have ordinary links.

Five `<pr-catalog>` elements cover home, site search, shows, games and myNick. Each draws on mount. The game filter reuses the original HTML cards so [a direct game link](games.html#game-fin) can clear a conflicting category and reveal the same target. Browser Back can restore a form field silently after mount. The site checks for that mismatch after `pageshow`.

Try opening [Shows](shows.html) and [myNick](mynick.html) in separate tabs on the same local server. Save two shows, then remove them by keyboard. Focus moves to the next available star and finally to the directory link. Each `<pr-favorite>` sends its requested pressed state to the keyed collection. Two stale Save presses still mean Save. A storage event refreshes the other tab. Failed writes leave a visible warning, including inside the dialog, and the collection retries pending edits on the next write. Storage sharing on file URLs depends on the browser.

Two opportunities surfaced. Catalog searches every enumerable value, so `searchIndex` has to separate the printed text from URLs, colors and quiz answers. An explicit searchable-fields option could remove that step. A text-label size for `<pr-favorite>` could also replace the local overrides for its circular icon button.
