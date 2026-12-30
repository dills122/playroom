# Layout Lab 6.4 · Journeys

Open [Cloud Nine](research/layout-lab/connected.html#cloud-nine) and choose **Journeys** below the starter pictures. You can follow the signs, compare layouts and try a visit without changing your draft. For the first steps in drawing and linking a scene, see [Connect a sign](lab63.md#connect-a-sign).

## Follow a visitor

1. Choose **On Air** in the drawing or list. The line shows which destination the sign opens. The path under the drawing continues through **Next stop** to **Fan Mail**.
2. Choose **Try it**. Open Fan Mail from the room and press Escape to dismiss the window. Choose **Back to Journeys**.
3. Select **Weather**, then **Compare**. Drag the slider and watch the wires follow the signs in both drawings. Choose another sign in either picture to see whether the actions match. Closing Journeys leaves the editor’s slider and selection alone.
4. Choose **Code**. Switch between the sign and its destination to see how the sign’s `destination` matches the entry’s `id`. Use **Copy JSON** for either entry. **Astro setup** shows the complete `src/scene.js` in the Astro ZIP for the current display mode.

## Try a shared window

Open [Bubble Bay](research/layout-lab/connected.html#bubble-bay) in **Wide** and select **Cave**. Choose **Edit link**, set the destination to **The coral concert**, uncheck **Link the matching sign in both layouts** and save. In **Journeys**, both Cave and Reef now lead to the same window in Wide. The original cave window, **Lights out!**, is still available under **Text menu only**. Try it from there, then use **Compare** to see the difference in Tall.

Two signs with the same destination normally earn one discovery between them. To count them separately, use **Edit link → Count discoveries** and give each sign its own key. Keep that key the same in both layouts. A directory visit has no sign key. Test each sign with **Try it** to see the actual count. Use the editor’s **Undo** control to reverse a trial edit.

## Before sharing

Open **Check export** in Journeys or choose **Export → Check this export**.

- **Journey checks** flag hidden signs, missing links, differences between layouts and loops in Next stops. Choose a sign warning to jump to the link editor or Layers. A wireframe with no destinations can keep selection-only signs. Deliberate loops and menu-only destinations can stay too.
- **Export checks** exercise the preview and offline player in temporary frames for each layout. They compare sign actions and discovery totals and leave web links unopened. The Astro check compares project data and source. To test the built Astro site, unzip the export, install its dependencies with Node 24 and run `npm run build` followed by `npm run preview`.

Test the final page by keyboard and on a phone. Visit from the text menu as well as the picture. See [Choose an export](lab63.md#choose-an-export) for the available files and licensing notes.
