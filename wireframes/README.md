# Playroom Wireframes

Open [the sketchbook](index.html) from disk or the Playroom site. Start at [the thumbnail browser](index.html#all) or link directly to a sketch such as [Clockwork](index.html#gears). All graphics and fonts are local.

- Move the slider to reshape a layout. Press **G** for the guides and **B** to browse. The left and right arrow keys switch pages unless you are adjusting the slider.
- Select a control in the drawing. Each sketch has its own response, such as tuning a channel, following a route or highlighting a branch. The labels stand in for site content.
- Hearts save favorites in local browser storage when available. Choose **All sketches → Favorites → Copy favorites** to share a numbered list. No account or server is involved.

## How the drawings work

[viewer.js](viewer.js) lists the sketches in display order. Each builder returns a Playroom layout, HTML buttons and a drawing function. The buttons are direct children of a composition. Playroom measures them, positions them and reports their centers. SVG draws the scenery and connectors using the same coordinates. The slider updates the configuration and refreshes the engine. The blue guides show actual element bounds, centers and panel frames.

The drawing space is 1000 × 580 in landscape and 520 × 775 in portrait. A sketch can use separate geometry for each orientation. The viewer keeps the whole layout visible, so a small window can make targets smaller than the 44 px goal used for a finished site. Recheck target sizes, readable labels and the list fallback before using a sketch for real navigation.

| Source | Examples |
| --- | --- |
| [Originals](originals.js) | Planet Play, Wiggle Way, Toon Tube, Idea Tree |
| [Routes](routes.js) | Sky Lift, Snail Mail, Sky Keys, Night Map |
| [Machines](machines.js) | Mixtape, Clockwork, Drop Shop, Robo Remote, Tilt Table |
| [Nature and objects](creatures.js) | Bug Club, Reef FM, Chomp!, Bloom Box, Hive Mind, Stack Attack |
| [Places and objects](places.js) | Panel Pop, Skyline, Warp Hall, Book Pile, Drift |

From the repository root, run `node scripts/wireframe-previews.cjs` after changing a drawing. Run `node test/wireframes.mjs --full` to check every slider step across four viewport sizes. Add `--webkit` or `--firefox` to change browser engines. The ordinary Pages test also checks the gallery, the clockwork sketch and its guides.
