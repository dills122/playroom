# Layout Lab 6.5 · Rehearsal

Record a visit to your draft, play it back on two screen sizes and save a Playwright test for the exported page. Rehearsal uses an isolated copy of the offline HTML player. Your selection, links and slider stay untouched.

## Record your first visit

1. Open [Cloud Nine](research/layout-lab/connected.html#cloud-nine) and choose **Rehearsal** below the starter pictures. Recording begins when the preview is ready.
2. Choose **Wide**, then open **On Air** in the drawing. Choose **Fan Mail** inside the room. Press Escape and check that focus goes back to the control that opened the window. Choose **Main drawing** to go back.
3. Choose **Phone** and open **Weather**. Check **Found** for three discoveries. Try moving the frequency slider and choosing **Rotate**.
4. Choose **Replay**. Each step runs in the preview, including changes of size. Pause or resume to follow a particular step. After a successful replay you can add more steps. **Start over** discards the recording and returns to the drawing at the current size.

The recording uses sign keys and destination IDs. You can activate a sign by keyboard or with a pointer. Choosing the same destination from the directory records a separate kind of action. The Back step is the room’s **Main drawing** link. Your browser history stays outside the recording.

## Inspect an arrival

Choose **¼ speed** before entering a room or opening a dialog. Use **Pause motion** and drag the animation slider to inspect the arrival frame by frame. **Play motion** plays it again after it finishes. When your device requests reduced motion, arrivals are instant and these controls stay disabled.

**Show targets** marks the interactive parts of the drawing and highlights focus. Watch **Overflow** for extra horizontal width in the page, room, directory, notice or dialog. **Focus** reports the active element inside the preview.

## Check both layouts

**Check both layouts** starts fresh at 1080 × 680, then at 390 × 830. Each pass keeps its size fixed and skips recorded resizes. The player checks the current room, open dialog, discoveries and notice after each step. It stops at the first mismatch, unreachable control, lost focus after closing a dialog or horizontal overflow.

Try changing a single link in [Bubble Bay](research/layout-lab/connected.html#bubble-bay) with [the shared window exercise](lab64.md#try-a-shared-window). Record a visit to Cave in Wide and run both checks. The report should identify the step where the phone opens a different dialog. Return to the editor and compare the two links in **Journeys**.

## Run the downloaded test

Choose **Download Playwright test** before closing Rehearsal. Returning to the editor clears the recording. Choose **Export → Offline HTML** for the same draft and save it as `scene.html` beside the downloaded `.spec.mjs` file.

In a clean folder containing those two files, run the following commands. The test imports `test` and `expect` from `playwright/test`.

```sh
npm install -D playwright
npx playwright install chromium
npx playwright test
```

To check the same exported HTML on a local server, set `PLAYROOM_URL` to its full URL when running the test. For example, run `PLAYROOM_URL=http://localhost:4321/scene.html npx playwright test`.

The test replays the original sequence with its recorded sizes. Web links show a notice during rehearsal. The downloaded test checks the first external link and stops before leaving the site. Also try the finished site on a real phone, with the keyboard and with your preferred assistive technology.
