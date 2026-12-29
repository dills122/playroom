# FFFBI · Bureau Headquarters

The [2004 reference](https://www.webdesignmuseum.org/gallery/fffbi-in-2004) sets the rhythm. A slab-serif masthead sits over a full-width black band, followed by three small illustrated links on teal. Five original agents reach around the initials in their own ways. Their names stay visible even when the desk subtitles drop out on a phone. The stories and 20 SVG illustrations are original to this study.

## Inside the site

Open [Headquarters](index.html) or the [live example](https://dills122.github.io/playroom/after-school/fffbi/). Select a portrait to meet an investigator. Each biography links to that agent’s signed reports and exhibits. **Quick Reports** keeps the first investigation’s short desk copies, including the switchable exhibits. Try **Next** beside the loudspeaker for another office memo.

The [Case Archives](archive.html) hold three complete trails. The yellow button follows the evidence in reading order. Use the file index to skip around or open a conclusion at any time.

- [The Missing Doughnut](cases/042.html) follows a coffee-cup scratch and a trail of pink icing through all five desks. The [Chief’s Hotline](hotline.html) links each call to the relevant page.
- [The Ghost Train](cases/041.html) starts with a midnight whistle. Compare two chalk marks, a recording and the feather in the announcer’s booth.
- [The Upstream Ducks](cases/040.html) follows a race back to the starting line. Read the two-duck test and see what happens when Buck swaps the flags.

The 33 interior documents use relative links, individual titles and native browser history. They work with JavaScript disabled. The site expects the public files from `playroom-theme@0.17.0` in `dist/` and `fonts/` two levels above this directory. On a nested report the relative path is one level longer. No setup, network service or account is required to read a complete copy.

## What Playroom does

- At [HQ](index.html) a free `pr-composition` measures five native portrait links. The CSS supplies horizontal centers and a shared vertical center. Playroom owns the arrangement state. Its in-flow row also works before scripts load and on phones.
- The story collection uses two-part workspaces. The memo sequence cycles six messages. Open **Quick Reports → Evidence** and compare the three exhibits with Left, Right, Home and End. The `pr-tabs` controller changes the panel. The bureau associates each one with the correct desk. A second `pr-sequence` handles Previous, Next and the final report across all five desks.
- `pr-dialog` opens the native window. The site labels each file, moves focus inside the open window and remembers where to return through native dialog behavior. If scripts fail, the memo stays put and the shortcut controls are hidden. The long reports and exhibits still open from the archive.
- All interior pages use the desktop world, a studio stage for the folder, a card for the paper, windows with list rows for the file rail, navigation and breadcrumbs. The rail moves below the dossier at the package breakpoint. The paper tab, tilted stamps, photo tape and artwork belong to this site. Rockwell and Bradley Hand have local fallbacks.

Try this route with scripts disabled, then use Back to check the porter’s story.

[Headquarters](index.html) → [Flo](agents/flo.html) → [Midnight watch](reports/041-flo.html) → [Chalk](exhibits/041-chalk.html) → [Izzy](reports/041-izzy.html) → [Feather](exhibits/041-feather.html) → [Faye](reports/041-faye.html) → [Conclusion](cases/041-closed.html)

See the [field report](../../docs/research/after-school-field-test/fffbi.md) for package checks, a sequence refresh issue and reproductions. The [shared browser test](../../test/after-school.mjs) exercises the memo, Quick Reports, Escape and the Ghost Train trail.
