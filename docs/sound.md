# Sound and native media

Use one **sound scope** for a part of your page that shares a mute setting. It can play short effects by name, synchronize the native controls on one video or audio element, and pause playback when visitors leave. Importing the module alone plays nothing. You supply any sound, video, captions and alternative content.

[Lady International](../adventures/lady-international/office.js) uses this helper for its office controls and case films. Each picture hotspot forwards a click to its corresponding directory button. Put the cue on that button so a click makes one sound.

## Start with a button

```html
<section id="office">
  <button type="button" data-pr-sound aria-pressed="true">Sound</button>
  <button type="button" data-pr-cue="file">Open case file</button>
</section>
```

```js
import { sound } from 'playroom-theme/sound'

const office = document.querySelector('#office')
const audio = sound(office, {
  effects: { file: '/sounds/folder.mp3' },
  preference: 'my-office:sound',
})
```

Run this after rendering the controls. With classic scripts load `playroom-theme/sound.js` and call `Playroom.sound(office, options)`. Cue names refer to your `effects` object. Opening the case is still your button's own action. A missing audio file or blocked playback leaves that action available.

- **Mute controls.** Every `data-pr-sound` button in the scope shares one `aria-pressed` value. A pressed button means sound is on. Keep the accessible label stable. Use `onChange(enabled)` for custom visible labels. It runs on mount and when the state changes.
- **Effects.** Put `data-pr-cue="file"` on a command, or call `audio.cue('file')` directly from a user action. Each cue interrupts the previous one. The promise resolves to `true` on successful start and `false` when the cue is muted, unavailable, blocked or interrupted before starting.
- **Preference.** By default the choice stays in memory. Give each independent scope its own optional `preference` key to remember `on` or `off` locally. If storage is unavailable the buttons still work. A saved setting takes priority over `enabled`, then the native player's initial state. With neither a player nor a preference, sound starts enabled.
- **Cleanup.** Use `audio.stop()` for the current cue, `audio.pause()` for both cue and player, and `audio.destroy()` when removing the scope. An optional `signal` also tears it down on abort. Mount once per root and remount when replacing controls. Keep independent roots separate.

## Offer a film and stills

Add these elements to the same section. Use native controls, captions and a description of the action. Offer a visible route to still images even when the movie cannot play.

```html
<video controls playsinline preload="none" src="/films/case.mp4" hidden>
  <track kind="captions" srclang="en" src="/films/case.vtt" label="English" />
</video>
<p id="stills">The safe opens. A cat leaves her business card on the empty shelf.</p>
<button type="button" id="watch">Watch film</button>
```

Replace the earlier initialization with the following code. A click on Watch film is an explicit request for motion. When opening a scene without an explicit request, use `audio.playMedia()` without a force option to respect reduced motion.

```js
import { sound } from 'playroom-theme/sound'

const office = document.querySelector('#office')
const video = office.querySelector('video')
const stills = office.querySelector('#stills')
const watch = office.querySelector('#watch')

function showStills(show) {
  video.hidden = show
  stills.hidden = !show
}

const audio = sound(office, {
  effects: { file: '/sounds/folder.mp3' },
  preference: 'my-office:sound',
  media: video,
  onMotionChange(reduced) {
    if (reduced) showStills(true)
  },
})

video.addEventListener('error', () => showStills(true))
watch.onclick = async () => {
  showStills(false)
  const result = await audio.playMedia({ force: true })
  if (result === 'unavailable' || result === 'stills') showStills(true)
}
```

Native mute and zero volume turn off cues. Changing the player volume also sets the cue volume. Use `audio.enabled` to read the setting and `audio.setEnabled(true)` to turn sound on. Muting leaves a film playing silently. A closed dialog pauses its player. Hiding the document pauses both channels. Neither resumes automatically.

| Playback result | What to show |
| --- | --- |
| `playing` | The native player started. |
| `stills` | Reduced motion is active for video. Show the alternative. |
| `blocked` | Keep native Play available for a second gesture. |
| `unavailable` | No player or playback failed. Show stills or a transcript. |
| `cancelled` | A newer request, pause or page change superseded playback. Leave the current view alone. |

`audio.reducedMotion` reports the current preference. When a visitor turns on reduced motion, a playing video pauses before `onMotionChange(true)` runs. The application chooses its alternative content. For errors after playback starts, use the player's native `error` event.
