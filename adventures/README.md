# Six Playroom adventures

Each page runs locally with the repository’s `dist/` and `fonts/`. Pocket Planet also needs `web/shared.js` and `web/web.js`. Saturday Morning TV also uses the Parcel Pete art in `web/art/`. Open the [gallery](../gallery/index.html#?collection=Adventure) to try all six. The [workshop](../showcase/index.html#components) shows how the pieces fit together.

| Site | What to try | What stays in the example |
| --- | --- | --- |
| [Saturday Morning TV](saturday/index.html) | Change channels using the orbit, vote for an encore and print an activity sheet. | Comic frames, local vote and weekend schedule |
| [Professor Pickle’s Wonder Workshop](workshop/index.html) | Place controls around a machine. Operate the switches and motor to solve three challenges. | Invention rules and printable certificate |
| [The Moonbeam Story Machine](moonbeam/index.html) | Choose a story path and save a bookmark. Collect three words from the picture. | Page text, choices and personal shelf |
| [Maplewood Elementary](maplewood/index.html) | Visit four rooms in any order. Try a wrong answer for a hint. Use Escape to close a room and return to its sign. | Curriculum, star awards and saved school day |
| [Professor Puddle’s Discovery Lab](lab/index.html) | Predict what happens to a pine block, steel nut and glass marble in water and near a magnet. Open the notebook to review results. | SVG apparatus, simplified observations and session notebook |
| [Pocket Planet](planet/index.html) | Follow the four symbol patterns. Find every charm and visit the flower. | Puzzle rules, bag contents and the saved ending |

The two maps preserve the same controls when their images fail or there is too little room to place labels over the scene. Maplewood uses a v0.5 save slot. Pocket Planet uses the web ring’s original helper. Both display a notice when progress can only last for this visit. The lab intentionally starts fresh on reload. The original illustrations were generated with OpenAI image generation for these examples and are excluded from the npm package.

The [adventure checks](../test/adventures.mjs) cover the two maps and the laboratory. [Showtime checks](../test/showtime.mjs) cover the other three and the [layout studio](../designer/index.html). The [v0.5 comparison](../docs/v0.5/index.html) includes both the lab and the school.
