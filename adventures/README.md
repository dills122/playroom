# Three Playroom adventures

Each page runs locally with the repository’s `dist/` and `fonts/`. Pocket Planet also needs `web/shared.js` and `web/web.js`. Open any of the three and use its footer to visit the others. The [workshop](../showcase/index.html#components) shows how the pieces fit together.

| Site | What to try | What stays in the example |
| --- | --- | --- |
| [Maplewood Elementary](maplewood/index.html) | Visit four rooms in any order. Try a wrong answer for a hint. Use Escape to close a room and return to its sign. | Curriculum, star awards and saved school day |
| [Professor Puddle’s Discovery Lab](lab/index.html) | Predict what happens to a pine block, steel nut and glass marble in water and near a magnet. Open the notebook to review results. | SVG apparatus, simplified observations and session notebook |
| [Pocket Planet](planet/index.html) | Follow the four symbol patterns. Find every charm and visit the flower. | Puzzle rules, bag contents and the saved ending |

The two maps preserve the same controls when their images fail or there is too little room to place labels over the scene. Maplewood uses a v0.5 save slot. Pocket Planet uses the web ring’s original helper. Both display a notice when progress can only last for this visit. The lab intentionally starts fresh on reload. The three original illustrations were generated with OpenAI image generation for these examples and are excluded from the npm package.

The [adventure checks](../test/adventures.mjs) exercise all three activities. The [v0.5 comparison](../docs/v0.5/index.html) includes both the lab and the school.
