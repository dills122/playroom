# Layout Lab 6.3

For layout comparisons, sign code and export checks, see [Journeys in Layout Lab 6.4](lab64.md).

Use the [scene editor](research/layout-lab/connected.html) to turn a picture into a small site. A **sign** is a clickable part of the drawing. A **destination** is what opens when you press it. The editor keeps a local draft per starter when browser storage is available. Use **Export → Project JSON** to keep a separate copy.

## Try a first edit

1. Open [Cloud Nine](research/layout-lab/connected.html#cloud-nine) and choose **Visitor preview**. Press **On Air**, return to the main drawing, open **Fan Mail** and press Escape. **Weather** shows a short notice. Move the frequency slider and watch the wires follow the floating buttons.
2. Choose **Back to editor**, select the Weather sign and open **Edit link** in the inspector. On a phone, use **Inspector** below the drawing.
3. Under **Open a**, choose **Pop-up window**. Write a new forecast under **What’s inside**. Leave **Link the matching sign in both layouts** checked. Choose **Save link** and close the dialog.
4. Press **Try it** in the inspector to open your forecast directly. Then use **Restart** to test a full visit from the drawing. On a larger screen, **Phone** narrows the preview. The editor’s **Wide** and **Tall** controls let you edit the two compositions independently.
5. Pick [Bubble Bay](research/layout-lab/connected.html#bubble-bay) for the same illustration and project data used in the [Astro layout tutorial](../starters/bubble-bay/index.html). The six wireframes also work as starting points.

## Connect a sign

Choose **Link sign** in the inspector or use **Link rooms** in the toolbar. Choose a sign on the left and a destination on the right. Select **Create new** for independent content. Editing a shared destination changes every sign pointing to it. Changes take effect when you choose **Save link**.

| Kind | What a visitor sees |
| --- | --- |
| Room | The drawing gives way to a room with a title and text. Set **Next stop** to lead into another destination. |
| Pop-up window | A dialog appears over the picture. Escape closes it. |
| Notice panel | A short message appears while the picture stays interactive. The exported project uses a local activity handler. |
| Web page | The preview shows the address without leaving the editor. The exported site follows the link. Supply any local pages yourself. |

The discovery count normally gives one point per unique destination. To count two signs that open the same window separately, expand **Count discoveries** and give each sign its own key. Use the same key on that sign in both layouts. A directory visit to a shared window cannot identify which specific sign was pressed.

## Check the experience

- Select the link count above the editor to open **Interaction checks**. Select a warning to jump to its sign. Look for destinations that are missing or reachable only through the directory, hidden signs, duplicate discovery keys, and differences between wide and tall actions. Some sites intentionally handle an action in custom JavaScript.
- Under **Fit checks**, try the common screen sizes and **Test slider range**. The interactive layout falls back to a list when controls become too small or hard to reach. Presentation mode keeps the drawing fitted.
- Test with Tab, Enter and Escape. Try the text directory too. Restarting the visitor preview clears its temporary progress.

## Choose an export

| Download | Use it for |
| --- | --- |
| Project JSON | Reopen the editable drawing, links, slider value and both layouts with **Open JSON**. |
| Offline HTML | Send someone a self-contained page they can open from disk. |
| Starter ZIP | Get the offline version with separate local files, licenses and project JSON. |
| Astro ZIP | Start a project with an Astro page, Playroom imports, an editable stylesheet and project JSON. |

For Astro ZIP, unzip the download and run `npm install` followed by `npm run dev` in that folder with Node 24. Run `npm run build` for the static site. The hosted editor includes the Playroom package archive when available. Keep it beside `package.json`. If the editor cannot fetch that archive, the project pins `playroom-theme@0.23.0` from npm and needs that version to be published. Installing Astro 7.5.3 also needs npm access or a populated cache.

- Replace `project.json` after editing the scene. Imported project text stays in JSON.
- `src/pages/index.astro` supplies the controls, directory and a reading fallback without JavaScript.
- `src/scene.js` uses `worlds`, `bindScene` and `defineConnected`. Change the notice handler here to add your own local activity.
- `src/site.css` controls the page layout and colors.

Playroom's MIT license covers the library. Check permission for illustrations and other assets before publishing them.

## Verify the editor locally

Run `node test/lab63.mjs` for Chromium, Firefox and WebKit. Use `--chromium` or `--engines` to split the browser runs. Add `--rebuild` on Node 24 to install and compile the downloaded project in a temporary directory and visit it under `/playroom/`. The default checks do not install consumer dependencies.
