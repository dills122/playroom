# Layout Lab 6.5 · Rehearsal

Record a visit to your draft, play it back on two screen sizes and save a Playwright test for the exported page. Rehearsal uses an isolated copy of the offline HTML player. Your selection, links and slider stay untouched.

## Record your first visit

1. Open [Cloud Nine](research/layout-lab/connected.html#cloud-nine) and choose **Rehearsal** below the starter pictures. Recording begins when the preview is ready.
2. Choose **Wide**, then open **On Air** in the drawing. Choose **Fan Mail** inside the room. Press Escape and check that focus goes back to the control that opened the window. Choose **Main drawing** to go back.
3. Choose **Phone** and open **Weather**. Check **Found** for three discoveries. Try moving the frequency slider and choosing **Rotate**.
4. Choose **Replay**. Each step runs in the preview, including changes of size. Pause or resume to follow a particular step. After a successful replay you can add more steps.
5. Choose **Keep rehearsal** before going **Back to editor**. Edit the drawing, then reopen **Rehearsal**. Choose **Replay** to follow the same visit or **Check both layouts** to compare them.

The steps show which key you used or whether you used a pointer. The recording uses sign keys and destination IDs. Choosing the same destination from the directory records a separate kind of action. The Back step is the room’s **Main drawing** link. Your browser history stays outside the recording.

The Lab simulates the visit using the controls in the preview. If the browser asks, choose **Start replay** inside the preview so it can move keyboard focus. The downloaded test uses Playwright to send the recorded keys and pointer clicks to the exported site.

## Keep a visit with your draft

Each draft can keep one visit in this browser on this device. **Start over** clears the current recording at the current size. Your saved visit stays available until you choose **Replace saved visit** or **Remove**. Removing a visit keeps your drawing. Closing Rehearsal drops any unsaved steps.

The saved steps stay out of project JSON, HTML and Astro downloads. Download a Playwright test to share a visit. If another tab changed your draft, return to **Drafts** to review the saved drawing. If the browser blocks storage, you can still record, replay and download.

## Inspect an arrival

Choose **¼ speed** before entering a room or opening a dialog. Use **Pause motion** and drag the animation slider to inspect the arrival frame by frame. **Play motion** plays it again after it finishes. When your device requests reduced motion, arrivals are instant and these controls stay disabled.

**Show targets** marks the interactive parts of the drawing and highlights focus. Watch **Overflow** for extra horizontal width in the page, room, directory, notice or dialog. **Focus** reports the active element inside the preview.

## Check both layouts

**Check both layouts** starts fresh at 1080 × 680, then at 390 × 830. Each pass keeps its size fixed and skips recorded resizes. The player checks the room, dialog, discovery keys, count and notice after each step. Even two identical counts can represent different discoveries. The first mismatch, unreachable control or horizontal overflow stops the check. Closing a dialog should return focus to its opener, or a replacement if the layout changed.

Try [Bubble Bay](research/layout-lab/connected.html#bubble-bay). In Wide, open Cave in the drawing, then keep the visit. Back in the editor, [link Cave to a different window](lab64.md#try-a-shared-window) in just one layout. Reopen Rehearsal and run both checks. Choose **Review** on the failed step to open that sign in the affected layout. If the sign is gone, the report gives its name and key. Repair the link, then run the saved visit again.

## Run the downloaded test

Choose **Download Playwright test**. Choose **Export → Offline HTML** for the same draft and save it as `scene.html` beside the downloaded `.spec.mjs` file.

In a clean folder containing those two files, run the following commands. The test imports `test` and `expect` from `playwright/test`.

```sh
npm install -D playwright
npx playwright install chromium
npx playwright test
```

For the Astro ZIP, start the exported project using its README. In the folder with the test, pass the full running page URL, including any deployment prefix. This also works with HTML served over HTTP.

```sh
PLAYROOM_URL=http://localhost:4321/playroom/ npx playwright test
```

The test replays the original sequence with its recorded sizes. Web links show a notice during rehearsal. The downloaded test checks the first external link and stops before leaving the site. Also try the finished site on a real phone, with the keyboard and with your preferred assistive technology.
