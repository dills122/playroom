# Saturday morning on Kids’ WB!

The [2005 Kids’ WB screenshot](https://www.webdesignmuseum.org/uploaded/fullscreen/2005/kids-wb-2005.png) inspired the crooked indigo cabinet, portrait tabs and side keys. A five-slot lineup keeps the television big enough to read. The shows, schedule, drawings and comics are original to this fan study.

Try Jet Cat’s delivery route, tune to Boo Crew in TV Guide, then open Freebies and pick a face to save its 1600 × 860 SVG. Changing portraits keeps Comics or Freebies open. The lineup always returns to the show’s title screen.

Playroom positions the five tilted portrait buttons with `pr-composition` and `pr-anchor`. The stage stylesheet supplies the screen, control layout, LED readout, grilles and channel buttons. These parts fit inside the hand-drawn SVG cabinet. The trickiest part was keeping the side keys within reach on phones. Custom CSS moves them below the set and gives the guide more vertical space. An option to move anchored controls into a row when space runs out would help with similar illustrated layouts.
## The TV opens onto a network

The second pass takes the Saturday lineup through October 15, 22 and 29, 2005. The programming is fictional. Choose **Show page** to meet the cast or follow the links below the TV to [All shows](shows.html), [Schedule](schedule.html), [Comic rack](comics.html) or [Downloads](downloads.html).

The 31 inner pages use regular relative links, individual page titles and locally drawn images. Each show has a portrait button, an illustrated guide, three episode pages and a three-panel comic. Print styles fit a strip on one portrait sheet. The schedule links a show name to its profile and each title to its episode. The time on the episode page returns to its slot. Browser Back restores the channel and panel you left.

Playroom’s composition anchors keep the crooked portrait tabs on the inner masthead. Its controls, readouts, pager and storybook parts tie together the navigation and comic reader. The art, CSS, HTML and downloads travel with the site. Keep the sibling Playroom folder beside it for the local library and fonts.

## Playroom 0.17 Web Components

Open the [TV](index.html) with the repository's `dist/` and `fonts/` in place. One `<pr-sequence>` runs the five-channel dial. Its previous and next buttons wrap without losing their SVG arrows. The LED is its position output. Portraits, guide rows and lineup buttons use the same controller's `select(index)`. The site decides which mode to keep and saves channel, mode and panel together in browser history.

Try TV Guide with the keyboard, then choose Boo Crew. Focus lands on **Show page** and Tab reaches **Read the comic!**. External controls retain focus when tuning. Open an episode from any of the three schedules and use its airtime to return to the same slot. All 31 inner pages use `<pr-controls>`, with `<pr-readout>`, `<pr-pager>` and `<pr-storybook>` where applicable. Their native links and printed comics work without JavaScript.

The cabinet exposed a layout tradeoff. At 700 and 701 pixels the keys change rows, but the channel arrows now keep a 44-pixel minimum target. The guide uses one text scale across the breakpoint. At 320 pixels its rows are still about 28 pixels tall. The full schedule offers a roomier alternative. A layout preview that reported the smallest live target and any overlap at each breakpoint would help catch these issues while positioning artwork.
