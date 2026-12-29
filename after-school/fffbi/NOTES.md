# FFFBI · Bureau Headquarters

The [2004 reference](https://www.webdesignmuseum.org/gallery/fffbi-in-2004) sets the rhythm. A slab-serif masthead sits over a full-width black band, followed by three small illustrated links on teal. Five original agents reach around the initials in their own ways. Their names stay visible even when the desk subtitles drop out on a phone. The stories and 20 SVG illustrations are original to this study.

## Inside the site

Open [Headquarters](index.html) or the [live example](https://dills122.github.io/playroom/after-school/fffbi/). Select a portrait to meet an investigator. Each biography links to that agent’s signed reports and exhibits. **Quick Reports** keeps the first investigation’s short desk copies, including the switchable exhibits. Try **Next** beside the loudspeaker for another office memo.

The [Case Archives](archive.html) hold three complete trails. The yellow button follows the evidence in reading order. Use the file index to skip around or open a conclusion at any time.

- [The Missing Doughnut](cases/042.html) follows a coffee-cup scratch and a trail of pink icing through all five desks. The [Chief’s Hotline](hotline.html) links each call to the relevant page.
- [The Ghost Train](cases/041.html) starts with a midnight whistle. Compare two chalk marks, a recording and the feather in the announcer’s booth.
- [The Upstream Ducks](cases/040.html) follows a race back to the starting line. Read the two-duck test and see what happens when Buck swaps the flags.

The 33 interior documents use relative links, individual titles and native browser history. They work with JavaScript disabled. Keep the adjacent playroom folder intact when moving the site. No network service, build, storage or sign-in is required to read it.

## Playroom

- World regions order the homepage. Five composition anchors keep FFFBI in one line. Each is an image-backed Playroom object and a native link. A collection lays out the story banners.
- The desktop world places the file index beside the open dossier. A narrower layout puts the paper first and the index below it. Collections, stacks, clusters and the primary Playroom button handle the evidence, lists and reading controls. The original desk copies use workspace layouts inside a native dialog.
- With static composition anchors, setting only the horizontal coordinate left the other axis dependent on a missing step. Giving the row an explicit vertical center solved it. The short reports also needed a phone breakpoint to prevent a narrow text column next to the photograph.
- The site uses system typefaces. Rockwell and Bradley Hand have fallbacks on machines where they aren’t installed. The portrait art and initials are drawn as paths.

## Web Components pass

The 33 interior pages use `<pr-world>` for the dossier and its file rail. The links remain ordinary anchors. Try this seven-link trip with scripts disabled, then use browser Back to return to Faye’s report.

[Headquarters](index.html) → [Flo](agents/flo.html) → [Midnight watch](reports/041-flo.html) → [Chalk](exhibits/041-chalk.html) → [Izzy](reports/041-izzy.html) → [Feather](exhibits/041-feather.html) → [Faye](reports/041-faye.html) → [Conclusion](cases/041-closed.html)

At headquarters `<pr-sequence>` cycles the office memos without replacing the illustrated Next label. `<pr-dialog>` controls the native Quick Reports window and `<pr-workspace>` pairs each report with its exhibit. Controls appear after the corresponding component is ready. If either script fails, the complete case archive and agent directory are still available.

The site supplies the report text, file routing and focus changes when replacing the contents of an already-open dialog. The dialog controller opens and closes the window. It cannot infer which heading or selected exhibit should receive focus on an internal page change.
