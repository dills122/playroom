# Nick after school

[All Nick](index.html) opens an unofficial fan portal. The [2004 reference](https://www.webdesignmuseum.org/uploaded/fullscreen/2004/nick-2004.png) suggested the silver portrait strip, lime bars, densely packed games and narrow TV listings. The surf cat, the other eight shows, the artwork, the activities and the schedule are original fiction.

## A trip through the site

- Pick Fin in the portrait strip. Open [the second episode](episode-fin-2.html), follow Tuesday’s airtime to [TV Times](tv.html#slot-fin) and scroll down to [Fin’s interview](fin-interview.html). The five weekdays cover 45 half-hour slots from December 6 to 10, 2004.
- Browse [nine shows](shows.html), each with a fact sheet and three episodes. Save two, open [myNick](mynick.html) in another tab and remove one with the keyboard. The next star gets focus. Removing the last one returns focus to the directory link.
- Try the [arcade](games.html). Pick Riddles and then Slime Surf in the side rail. The game link clears the incompatible filter. Pick the clear lane on five waves or try any of the eight short puzzles.
- In the homepage poll, choose a new liquid. The preview links to the big wave. Change vote returns focus to that choice. Votes last until reload. Favorites use this browser’s storage.
- Type Luna on the homepage to narrow the nine shows. Press Go! to search 58 destinations, including episodes, activities and [Nick Buzz](buzz.html).

## How to run it

Keep the 52 HTML documents and their `art/` folder together. The folder sits two levels below the matching `dist/` and `fonts/` directories from [the pinned Playroom package](../../test/after-school-consumer/package.json). Use one local HTTP origin for shared favorites. File URL storage varies by browser.

| Part | Playroom | Nick |
| --- | --- | --- |
| [Frame](nick.css) | Container, studio stage, sidebar, collections, wrapping toolbars, navigation and controls | 844px case, silver and lime palette, logo, starbursts and compact sizes |
| [Portrait strip](index.html#strip) | Strip grid and wrapping sequence with an announced first show | Nine native links, 49px crop and the visible subset |
| [Departments](departments.css) | Breadcrumbs, pager, prose, list rows, cards, notices and listing tiles | Show banners, props, numbered episodes, callouts and schedule columns |
| [Lists](departments.js) | Catalog search fields, browser-restored inputs, filters, reset, empty states, saved-only mode and `focusOnRemove` | Editorial field choices, direct game targets and a directory link when the last star disappears |
| [Activities and favorites](nick.js) | Native dialog controller, labeled favorites, collection persistence, count and write warning | Wave artwork, poll, puzzles, button copy and cross-tab refresh |

The portrait links, homepage show cards, listings, schedule and articles work with scripts off. JavaScript enables the activities, search, filters, poll and saves. See the [0.18 browser checks](../../docs/research/after-school-018/nick.md) and the [original layout field test](../../docs/research/after-school-field-test/nick.md).
