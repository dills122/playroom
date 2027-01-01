# Saturday morning on Kids’ WB!

The [2005 reference](https://www.webdesignmuseum.org/uploaded/fullscreen/2005/kids-wb-2005.png) inspired the crooked indigo television, five portrait tabs and side keys. The shows, characters and October programming are fictional.

## Try the network

1. Open [Saturday TV](index.html) and select the ghost. Choose TV Guide with Enter. The selected show has focus. Press Enter again for **Show page**, or use Tab to reach the in-TV strip.
2. On [Boo Crew](boo-crew/index.html), open the episode guide and [Rain of Terror](boo-crew/rain-of-terror.html). Its airtime returns to [the October 29 slot](schedule-29.html#boo-crew). A show name opens a profile. An episode title opens its story.
3. Choose [Comics](comics.html) for a printable strip or [Downloads](downloads.html) for a wallpaper and buddy icon. On the TV, changing portraits keeps Comics or Freebies open. The lower lineup always returns to a title screen.

## Package and site

Use the public `dist/` and `fonts/` directories from [the pinned Playroom package](../../test/after-school-consumer/package.json) side by side, two levels above this folder’s index. The [0.18 field report](../../docs/research/after-school-018/kids-wb.md) compares that release with the [original npm field test](../../docs/research/after-school-field-test/kids-wb.md).

- [Portraits](portraits.js) sets a shallow trail on all 32 pages. Playroom measures the five tilted buttons or native links, chooses positions and can return them to normal flow.
- The [TV](saturday.js) uses [linkControls](../../docs/link-controls.md) to keep the portraits, lineup, on-screen guide and channel arrows on one show slug. The group’s `onChange` adds a history entry for a new channel. The mode picker restores by key and comic `pr-change` updates the current entry. The site chooses when to move focus and which panel to restore after Back.
- The cabinet shape, TV screen coordinates, key colors and placement and the side-to-bottom switch at 700 px are local. At 320 px the channel arrows are 44 px high and the in-TV listings are about 28 px high. The [full guide](schedule.html) offers larger rows.
- The [network styles](network.css) configure Playroom world regions, stages, collection grids, split inspectors, lists, cards, navigation and storybook pages. All 31 inner pages retain regular links without scripts. The home fallback shows Jet Cat with a link and the four departments.

The [shared journeys](../../test/after-school.mjs) cover tuning, Back, focus and navigation. To check the package boundary, block `dist/collection.css` and reload All shows at 1024 px. Its two columns become an ordinary stack. Block `dist/elements.js` on the TV and use the Schedule link under the poster.
