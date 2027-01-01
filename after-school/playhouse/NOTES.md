# Playhouse Disney · The Valley

The [2005 reference](https://www.webdesignmuseum.org/uploaded/fullscreen/2005/playhouse-disney-2005.png) put preschoolers in a landscape with a narrow lane of paper tabs for adults. The stepped blue page, silver navigation, show signs and swirly clouds set the scene for this illustrated website.

Start at [the valley](index.html) and pick the sun. Find the [Big Blue House](bear.html), read [The Smallest Light](smallest-light.html) and follow **Let’s make it** to [A Starry Window](night-window.html). Read one illustrated step at a time or print all three on one sheet. At the [mailbox](postcards.html) choose a picture and greeting. Visit the mail carrier and go Back to find your card. Nothing is sent. The schedules are examples.

## What runs the site

The 58 HTML documents use public assets from [the pinned Playroom package](../../test/after-school-consumer/package.json). Keep the local `illustrations/` folder with the pages and preserve the relative paths to `../../dist/` and `../../fonts/`. The [migration report](../../docs/research/after-school-018/playhouse.md) records tests against the installed package.

- **Home.** World places the heading, stage and adult rail. Composition checks the illustrated links against one another and the frame. A narrow or crowded scene becomes a list using those same anchors. Guide displays hints on hover and focus. Sequence cycles the sun and moon. The day picture and six destination links live in the HTML.
- **Inside.** Two Sidebar layouts hold the show directory, Window, story and notes. Nav lays out the main menu, show tabs and footer. Collections arrange the grown-ups’ links and paper cards. List items carry pictures and copy, including the illustrated craft steps. Spotlight frames the five entrance signs.
- **Reading.** The 24 spreads and steps have individual URLs, described artwork, a skip link, native Back and Next links, Storybook, Pager and numbered Pagination. The first and last pages link to the relevant shelf or another read-through.
- **Mailbox.** `autoLinks` connects the picture picker and greeting sequence to their panels. Each control restores its own key when its group is ready. Only a visitor’s choice updates the current history entry, through `onChange` on the card or `pr-change` on the sun.
- **Print.** The eight printable pages use `data-pr-print` from Stage to isolate the printable content. The site sets the margins, sizes the artwork and hides links inside the instructions.

With JavaScript disabled, the sun and card editors stay hidden. You can follow all page links, read each story and print using the browser menu. The map starts in its illustrated arrangement and needs scripting for dynamic collision checks. Use **More shows** or the header links for a text directory.
