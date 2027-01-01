# Sixteen Playroom adventures

Each page runs locally with the repository’s `dist/` and `fonts/`. The Treetop Clubhouse and Starhopper Station share [quiz-map.js](quiz-map.js) and [quiz-map.css](quiz-map.css). Canopy, Sonar, Paper Moon, Switchboard, Deep Sea and Clockwork use the shared [footer styles](footer.css). Saturday Morning TV also uses the Parcel Pete art in `web/art/`. Open the [gallery](../gallery/index.html#?collection=Adventure) to try all sixteen. The [workshop](../showcase/index.html#components) shows how the pieces fit together.

| Site | What to try | What stays in the example |
| --- | --- | --- |
| [Lady International • After Hours](lady-international/index.html) | Explore Catherine’s office and compare three short films with her statements. | [Office controls](lady-international/README.md), illustrations, captioned films and sound effects |
| [Canopy Courier](canopy/index.html) | Read a clue and deliver each of three letters to its owner. | Tree houses, stamped mail, polygon around the owl, rope between signs |
| [Sonar Station 99](sonar/index.html) | Turn the dial and identify three ocean animals. | Layered reef, station meter, nested answer buttons and field log |
| [Paper Moon Theater](papermoon/index.html) | Cast the hero and set the scene for a two-act puppet show. | Paper puppets, scalloped curtains, nine-slice footlights and four story branches |
| [The Wacky Switchboard](switchboard/index.html) | Connect eight callers to the right shops. | Rotary telephone with a wire drawn through the selected numbers |
| [Deep Sea Explorer](deepsea/index.html) | Dive to three depths and record a creature at each stop. | Cockpit regions, drawn path and moving sea life |
| [The Clockwork Curiosity Museum](clockwork/index.html) | Answer four exhibit questions to fill your passport. | Painted clock tower, connected exhibits and a saved passport |
| [Starhopper Station](starhopper/index.html) | Recover five systems to help Zuzu get home. | Orbital station drawing and two groups of navigation signs |
| [The Treetop Clubhouse](treetop/index.html) | Spot the clues, collect four acorns and print a badge. | Hand-painted style tree and four-stop contour |
| [Professor Pixel’s Desktop](pixel/index.html) | Move windows with the title bars or arrow keys. Paint a stamp and export a postcard. | Drawing tools, message and PNG export |
| [Saturday Morning TV](saturday/index.html) | Change channels using the orbit, vote for an encore and print an activity sheet. | Comic frames, local vote and weekend schedule |
| [Professor Pickle’s Wonder Workshop](workshop/index.html) | Place controls around a machine. Operate the switches and motor to solve three challenges. | Invention rules and printable certificate |
| [The Moonbeam Story Machine](moonbeam/index.html) | Choose a story path and save a bookmark. Collect three words from the picture. | Page text, choices and personal shelf |
| [Maplewood Elementary](maplewood/index.html) | Visit four rooms in any order. Try a wrong answer for a hint. Use Escape to close a room and return to its sign. | Curriculum, star awards and saved school day |
| [Professor Puddle’s Discovery Lab](lab/index.html) | Predict what happens to a pine block, steel nut and glass marble in water and near a magnet. Open the notebook to review results. | SVG apparatus, simplified observations and session notebook |
| [Pocket Planet](planet/index.html) | Follow the four symbol patterns. Find every charm and visit the flower. | Puzzle rules, bag contents and the saved ending |

The two maps preserve the same controls when their images fail or there is too little room to place labels over the scene. Maplewood and Pocket Planet use Playroom save slots with set merging for stars and charms. Both keep existing saves and display a notice when progress can only last for this visit. The lab intentionally starts fresh on reload. Some illustrations use OpenAI image generation. All example artwork is excluded from the npm package.

The [adventure checks](../test/adventures.mjs) cover the two maps and the laboratory. [Showtime checks](../test/showtime.mjs) cover Saturday, Wonder Workshop, Moonbeam and the [layout studio](../designer/index.html). The [v0.5 comparison](../docs/v0.5/index.html) includes both the lab and the school.

[Art direction checks](../test/direction.mjs) exercise the station, clubhouse and desktop, including export, narrow widths and keyboard access. Explore [Layout Lab 4.0](../docs/research/layout-lab/index.html) to adapt these techniques to your own art or try [12 more layouts](../capsule/README.md).

The [art toolkit](../docs/art.md) explains the title, dial, scene layers, frames and navigation in the three newest adventures. Run `node test/art.mjs` from the repository root to test them at twelve sizes, exercise the keyboard controls and play every story branch. Add `--webkit` or `--firefox` to try the same checks in those browsers. Their illustrations are original, local SVGs. The npm package contains the helpers only.
