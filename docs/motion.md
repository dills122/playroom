# Coordinate a reversible sweep

Try the [treehouse](../after-school/sector-v/index.html). Choose **Cutaway** and quickly switch back to **Exterior**. Six hatches move in sequence. Two have split panels, and each pair shares one latch. A hatch that never started moving stays silent.

[The drawing](../after-school/sector-v/index.html) defines shapes. [CSS](../after-school/sector-v/field.css) defines the poses, pivots, easing and duration. [The page](../after-school/sector-v/plans.js) gives Playroom a selector for each hatch and its moving panels. Playroom applies the active class, staggers the transitions, handles interruptions and tells the page when a hatch reaches its stop.

## Try two shutters

Use `import { coordinateMotion } from 'playroom-theme/motion'` in a module. For classic HTML, load [dist/motion.js](../dist/motion.js) before your script and use `Playroom.coordinateMotion` as below. Adjust the path to your copy. The optional [motion stylesheet](../src/motion.css) supplies decorative effects such as drifting and bobbing. This helper works with your own CSS transitions, including those on SVG elements.

```html
<button id="switch" type="button" aria-pressed="false">Open shutters</button>
<div id="windows" aria-hidden="true">
  <div class="window"><span></span></div>
  <div class="window"><span></span></div>
</div>
<style>
  #windows { display: flex; gap: 1rem; margin-top: 1rem }
  .window { width: 6rem; height: 4rem; overflow: hidden; background: #ffe178 }
  .window span { display: block; height: 100%; background: #185398 }
  .window.open span { transform: translateY(-100%) }
  @media (prefers-reduced-motion: no-preference) {
    .window span { transition: transform 420ms ease-in-out }
  }
</style>
<script src="dist/motion.js"></script>
<script>
  const button = document.getElementById('switch')
  const shutters = Playroom.coordinateMotion(document.getElementById('windows'), {
    groups: '.window',
    parts: 'span',
    stagger: 83,
    onStop({ group, active }) {
      console.log(group, active ? 'Opened' : 'Closed')
    },
  })
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-pressed') !== 'true'
    button.setAttribute('aria-pressed', String(open))
    shutters.update(open)
  })
</script>
```

The button state changes immediately. Keep essential links and information available without the sweep. A [Connected](connected.md) map or [linked picker](link-controls.md) can provide the same input. To open just one hatch, use a predicate such as `doors.update(group => group.getAttribute('data-door') === selected, { stagger: 0 })`. The controller takes no ownership of selection, navigation or history.

## Share the choice across several inputs

[Saturday TV](../after-school/kids-wb/saturday.js) can tune the same channel from the dial, the portraits or a schedule. `linkControls` mirrors the choice silently to its partners. A `pr-change` listener on the portraits alone would miss a choice made on the dial.

For an existing `linkControls` group, call `update` inside its `render`. At that point the controls agree. A null source means initialization or restoration. Keep the directory usable while the picture catches up. Here is a variation on the TV example.

```js
const portraitMotion = coordinateMotion(document.querySelector('#portraits'), {
  groups: 'button[data-key]', parts: 'img', property: 'scale', activeClass: 'chosen'
})
// Inside the existing render({ channel }, source) callback
portraitMotion.update(button => button.getAttribute('data-key') === channel, {
  instant: source === null
})
```

Use `#faces img { transition: scale 220ms linear }` and `#faces .chosen img { scale: 1.08 }` in a reduced-motion-aware stylesheet. Keep one linking controller for the channel, and let that controller restore the selection. For independent choices such as the [Playhouse postcard](../after-school/playhouse/postcards.html), call `update` from the picker’s own change callback and make one explicit instant update after restoring the stamp.

An [isolated browser test](../test/paired-motion19.mjs) adds these motion effects to both sites at runtime. It exercises fast changes, a second control, Back, reload and reduced motion without changing either site. For the test, a delegated listener observes all source controls after the site handles each choice.

## Options

| Option | Meaning |
| --- | --- |
| `groups` | Required CSS selector under the root. Use distinct groups that do not contain one another. The controller evaluates the selector on each update. |
| `parts` | Selector for moving elements within each group. Omit to animate the group element itself. |
| `activeClass` | Class for the active pose. Defaults to `open`. |
| `property` | A single CSS transition longhand. Defaults to `transform`. A looping animation, a hover on a different property and a descendant outside the selected parts do not delay completion. |
| `stagger` | Nonnegative milliseconds per group, default 0. Active groups run in document order and inactive groups in reverse order. Six 420 ms hatches spaced 83 ms apart take 835 ms. On interruption, new transitions reverse from their visible poses without another stagger. |
| `onStop({ group, active })` | Once per moving group after its tracked transitions finish. Suitable for an optional latch sound. |
| `onSkip({ group, active, reason })` | A skipped stop. Reasons include `instant`, `reduced`, `stationary` and `seek`. Cancellation invalidates callbacks from the old request. |
| `signal` | An optional AbortSignal. Aborting calls `destroy()`. |

The controller observes CSS transitions through the Web Animations API. It treats a computed active duration under 16 ms as stationary. Some engines create extremely short reverse transitions for delayed leaves. This threshold filters incidental cues. It does not measure pixel travel. Sound is optional. Start muted, unlock audio on an explicit user action, provide an independent mute control and keep cue callbacks short. A rejected playback promise should be handled by the site.

## Completion and cleanup

`update(booleanOrPredicate, { stagger, instant })` returns a promise. The predicate receives the group and its zero-based index. A repeated in-flight destination shares its promise. Use `instant: true` to restore a saved choice silently. A reduced-motion preference also applies the requested pose without a stop, even if the preference changes during the sweep.

| Result | What happened |
| --- | --- |
| `finished` | The tracked movement completed. A scrub past an individual stop suppresses that cue. |
| `skipped` | No tracked motion was needed, or the controller applied the final state silently. |
| `cancelled` | Another update superseded this one, a transition was cancelled, or the controller was stopped. Ignore stale follow-up work. |

Pausing is separate from cancellation. Use `pause()` and `play()` on a live request. `seek(ms)` pauses and previews unfinished transitions. `duration` and `currentTime` are in milliseconds. Scrubbing past a stop suppresses its cue when playback resumes. To review the entire sweep after some groups have already finished, begin a fresh preview.

```js
shutters.update(false, { instant: true })
shutters.update(true)
shutters.seek(shutters.duration / 2)
// Later, resume the unfinished transitions.
shutters.play()
```

`finish()` applies the requested poses silently. `cancel()` retains the requested classes and cancels the operation. To reverse, call `update` with the previous selection directly. Canceling first would lose the in-between pose. `destroy()` cancels pending work and removes the preference listener. Call it on unmount or in `disconnectedCallback`, or pass an AbortSignal tied to that lifecycle.

[Typed API](../src/showtime/motion.d.mts) · [Three-engine regression tests](../test/motion19.mjs) · [Page changes](travel.md)

## A common rhythm for controls and scenes

A theme scope supplies four durations. Buttons use `--pr-duration-instant` (100 ms), pictures use `--pr-duration-quick` (160 ms), a turn can use `--pr-duration-normal` (280 ms), and a full [cover](effects.md) uses `--pr-duration-scene` (430 ms). The defaults become zero for reduced motion. JavaScript helpers also check the visitor's preference directly. Avoid depending on a transition-end event to unblock a control.

```css
.hatch {
  transition: transform var(--pr-duration-scene) var(--pr-ease-mechanical);
}
```

Use `--pr-ease-pop` for a springy turn, `--pr-ease-mechanical` for doors and `--pr-ease-camera` for a smooth pan. Tailwind consumers can use `ease-pr-pop`, `ease-pr-mechanical` and `ease-pr-camera` through the theme import. The [inspector](devtools.md) records motion outcomes and travel states.
