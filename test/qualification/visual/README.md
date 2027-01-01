# Reviewing the visual checks

Run `node test/qualification/visual.mjs` after building Playroom. It uses the repository build unless `PLAYROOM_QA_THEME` names a package directory containing `dist/` and `fonts/`. Captures go to a new temporary directory or to `PLAYROOM_QA_OUT`. The suite prints the location. A successful check writes `visual.json`.

- **Radio.** The live guide supplies the exact preview. Use Tab twice and Space. Acorn FM should be focused and selected, Channel 2 selected, Story hour visible and the change counter at one. Check the outline in Shelf and Midnight. The suite also checks all seven palettes with axe, target bounds and keyboard focus, then changes the selection using the menu with forced colors emulated.
- **Field notes.** Search for lake. Advance to the frog and open its fact. Check the dialog name, the Close focus ring, and Escape returning to Open fact. Search for moon to see the empty state with no stale detail.
- **Treehouse.** Look along both edges of the Command center shutters and the seam at the center. The actual CSS transitions are paused at 18% and 50% of opening and 73% of closing. The room target must stay available. Opening with Enter must move visible focus to the Enter link. Escape returns focus to the room opener. The [Pages test](../../treehouse.mjs) also compares the first and last frames of a six-room sweep against the resting artwork. A separate reduced-motion check verifies the room opens without animation.

The PNGs are Chromium references at device scale 1. The comparison checks mean RGB changes over 8 × 8 regions, including the strongest local change. On a mismatch, inspect the candidate next to the reference. A `diff-*.png` highlights larger local differences in magenta when image dimensions agree. Also watch for differences caused by a browser or font change.

To approve intentional visual changes, run `node test/qualification/visual.mjs --update`, inspect the changed images and rerun without the flag. The update command writes no passing report. Keep the reference folder separate from the output directory.

These samples cover specific moments in one engine. Human screen reader listening, live motion review and real device testing remain separate steps.
