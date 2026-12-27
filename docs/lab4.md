# Layout Lab 4.0

[Open Layout Lab](https://dills122.github.io/playroom/docs/research/layout-lab/) · [Use the engine in code](spatial-engine.md) · [Scene schema](../src/scene.schema.json)

Make a menu that wraps around an illustration and still works on a short phone screen. Start with an orbit around a smiling planet, then replace the planet, its signs and the links with your own.

## First project

1. Choose **Starters**. Select **Planet club** and press **Use starter**. Every starter includes a wide path, a phone path and screen fitting.
2. Click **Show boards** to see the paths together. Pick **Phone** and drag a sign or focus it and use the arrow keys. Shift moves it farther. Choose **Wide** again. The wide placement stayed put. Editing a sign’s name or action updates it on every board.
3. Open **Links → Sign symbols**. Choose **New symbol**, give it a name and select a picture. Use **Apply to all** or choose the symbol on just a few other signs. **Detach** keeps a sign’s look and lets you edit it independently.
4. Choose **Fit → Blend phone and wide layouts**. Try a range of 400–900 px. In **Compare & export**, move the width slider and watch the signs follow their individual routes between the two canvases.
5. Under **Size checks & stress tests**, choose **Sweep widths**. Scrub the timeline or choose a size to inspect. Try **Long labels** and repeat the check. When there is room to improve, **Preview fix** tests changes on a copy. **Apply fix** changes the project, checks all sampled sizes again and adds an undo step.
6. **Projects → Save snapshot** keeps a named version in this browser. **Save draft** gives you an editable JSON file. **Download HTML** bundles the working page, required runtime files, fonts and licenses into a single offline file. **Offline ZIP** also includes Tailwind imports and the editable scene.

## Radio Club in v0.12

[Play Radio Club](v0.12/index.html) to explore the finished page. To edit it, [open the scene in Layout Lab](research/layout-lab/index.html#radio) or choose **Try a scene → Radio Club**. Turn on **Guides**. Try each change in the editor, then use **Compare & export** to test the actual page.

To play, open **Compare & export** and try either radio. The two previews are independent. In **Download HTML** and **Offline ZIP**, the last station, discoveries, best quiz score, effects tape, vote and postcard sticker stay in local browser storage when available. Sound starts off on every visit.

- Drag the red needle, use the arrow keys or tap a band repeatedly to find nine stations. **News** shows the signal log. Discover all nine to earn the Golden Antenna.
- **On air** opens the current station’s story. Choose an ending or move to the next story. **Vote** and **Mail** can tune the radio to another station. These are local activities with no messages sent or online tally.
- Try the three-question **Quiz**. In **Studio**, tap up to eight effect pads. Select **Play tape** to hear the sequence. The effects are synthesized locally without a microphone.
- **Switch layout** moves the signs between an orbit and two side columns. On a phone it swaps the two rows. The station, story discoveries and artwork attachments survive the change.

### Edit Radio Club

1. Click **AM**. Under **Links → Attach to the picture**, set Across to 28%. Watch the sign slide right. Undo the edit, then change **Art → Picture width**. All three buttons stay centered on their painted sockets. Dragging an attached sign updates its picture coordinates. **Rejoin path** releases it.
2. In **Shape → Leave a gap on the path**, move **From** from 4 to 10. Follow the pink line. Automatic positions skip this interval, leaving the lower part of the dial available for a different group. The interval follows distance along the path. A closed path can wrap across zero.
3. On **Layers**, open **Arrange a group in a frame**. Change the row to an arc, then undo and switch to **Phone**. The phone has separate frames for the two rows. To start a new group, check the signs in Layers and choose **Frame selected signs**. Each board can have six frames. Use **Remove frame** to return its signs to their paths.
4. In **Art → Crop the picture**, change the frame height. The green outline is the protected part of the original illustration. Try **Show the whole picture** and compare it with **Fill the frame**. The Lab reports when it limits the zoom.
5. Turn on **Links → Include a text directory**. Open **Compare & export**, choose **Text only** and press Tab. Open Quiz and close it with Escape. The directory keeps your place.

The starter uses the Lab’s **Send pr:action** option with event details from `radio:news` through `radio:mail`. You can rename and reorder signs without changing their behavior. Change the action to replace a sign’s built-in behavior. The example code is in [radio.js](research/layout-lab/radio.js).

Both **Download HTML** and **Offline ZIP** work without a connection. For the new features, **Copy code → Complete HTML** also embeds the Playroom runtime. Radio Club includes its original drawing. Other sample artwork still exports as a placeholder. The editable scene format remains revision 3 with optional settings. Open projects using these settings in the new Lab.

[Read the code example and coordinate reference](spatial-engine.md#a-radio-with-working-controls).

## Artboards

Wide and phone have separate geometry. Use **+ Artboard** for up to eight additional layouts. Give one a unique name and set its viewport limits. For a short landscape screen, try a minimum width of 640 and a maximum height of 480. Blank limits are unrestricted.

Choose **Create artboard**, then select its name above the drawing. Changes go directly to the new artboard. **Link to wide** or **Link to phone** lets you follow the base path, the picture placement or both. Turning a link on copies the base settings. Editing a linked setting on the named board releases that group while preserving the other one. Independent offsets, pins and layers stay on that board. Removing the phone layout leaves existing named copies intact and disconnects any phone links.

**Update range** changes the selected board’s name or limits. If ranges overlap, the first match takes priority. Use **Earlier** to change precedence. Named ranges use viewport dimensions. Fluid blending uses the actual composition width whenever no named range applies.

**Show boards** displays compact sketches of the authored placements. The simple visitor view compares the wide and phone paths and spacing policies. **Compare & export** uses the shipping engine for named layouts, blending, docking, actions, measured sizes and screen fitting.

## Artistic controls

- **Shape → Space by label size** allows extra room for wide labels along a continuous path. Try a short label beside a long one. Leave it off for evenly divided clock faces.
- **Links → Follow a sign** attaches one control above, below, left or right of another. The gap respects the minimum clearance under Fit. A pin takes precedence. Drag the follower to detach it. Removing the target releases its followers.
- **Layers → Draw polygon** protects an irregular area. Select three or more corners on the canvas and choose **Close polygon**. Press Escape to cancel. Use **+ Triangle** and edit corners numerically for keyboard placement. Follow the outline in order without crossing edges. A scene can have up to eight extra layers on each board.
- **Studio → Draw a path** reads an SVG up to 1 MB. A single path opens immediately. For multiple paths, select the one you want, inspect the miniature and choose **Use this path**. The importer samples the curve, applies numeric SVG transforms on the path and its ancestors, then centers and scales it to the canvas. CSS transforms, text, scripts, external assets and the rest of the SVG stay out of the project.
- **Art → Import theme colors** reads the palette and color roles from a [Theme Studio](https://dills122.github.io/playroom/docs/theme-studio/) JSON file. Type, dimensions and loaded fonts stay unchanged so a color change preserves the composition. Select another palette or restore the palette colors to remove the overrides.

### Reusable sign symbols

Each navigation sign keeps its own accessible label and action. A symbol holds just its frame, fill, type size and decorative picture. Choose a built-in motif or bring a PNG, JPEG or WebP up to 250 KB. The Lab measures the rendered sign with its picture in place. Check long names after increasing type size. Symbols are available for ordinary links and action buttons. Numbered orbit controls keep their circular appearance.

A project supports up to twelve symbols. Updating a symbol updates every linked sign. Removing it returns those signs to the default look. Detached copies keep their own style. **Undo** reverses either change. Exported pages contain ordinary links and buttons with decorative artwork hidden from assistive technology.

## Screen fit and diagnostics

**Find a better fit** in **Compare & export** enables smart fitting. In Contain and Adaptive modes Playroom tries other stage widths before scaling. The target size starts at 44 px for new scenes. Keep scrolling available for larger text and narrow spaces. Test a real exported page in both orientations, especially after replacing the sample art or changing the footer.

Each sweep result records the chosen layout, smallest target, list fallback, individually docked signs and scrolling. A change marker means adjacent samples differ in their layout, docking, scrolling or fallback. Results describe sampled sizes only. A check between two samples may expose another transition. Try **Sweep heights** with the width fixed to test short screens.

The repair preview checks candidate settings at the selected size and rechecks the strongest candidate across the sample set. It withholds a suggestion if its fit score worsens at another sampled size. The score weighs fallback or clipping, scrolling, small targets and docking. Projects and exports change only after applying the suggestion. Temporary stress tests have no effect on exports.

## Files and migration

- The editor accepts earlier drafts with internal `version: 1`. Legacy projects keep their original fitting behavior until you opt in. Saving or downloading a project writes `format: "playroom.scene"` and `revision: 3`.
- The [JSON Schema](../src/scene.schema.json) uses draft 2020-12. Import it from `playroom-theme/scene.schema.json` to validate the structure of an editable project. The Lab additionally checks destinations, image decoding, unique names, sign references and dependency cycles.
- Use **Download HTML** to share one offline file. The **Complete HTML · CDN** source is a lighter alternative once the pinned version is available from jsDelivr. Keep an editable draft alongside either format.
- **Runtime settings** is the configuration for `Playroom.direction`. Choose **Scene JSON** for a file the editor can reopen.
- Snapshots and autosave use browser storage. Large projects can exceed its quota. Keep a file backup. Demo art turns into a placeholder on export. Your own uploaded pictures travel with the file. External destinations need a connection.
- For local verification, run `node test/lab4.cjs`. Append `--webkit` or `--firefox` to test the same flows in the corresponding installed Playwright browser.
