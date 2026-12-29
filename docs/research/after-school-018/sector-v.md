# Sector V · One menu for the treehouse

[Open the treehouse](../../../after-school/sector-v/index.html) · [First field report](../after-school-field-test/sector-v.md) · [Station source](../../../after-school/sector-v/station.js)

Try the second room from the drawing and then the numbered list. Either can open the door. Press again to close it. Use Escape, then try the cutaway, enter the workshop, change both dials and go Back.

## What the package now owns

The first rebuild already used Playroom for the whole page, the illustrated targets, the workshop and individual buttons. It also had a second picker devoted to the directory. Keeping the two input systems in sync required translating positions into room names, marking the matching hover state, and converting the selected room’s rectangle into the Enter link’s position.

In [plans.js](../../../after-school/sector-v/plans.js), the menu buttons now have the same `data-key` as the picture targets. These are the relevant options from the treehouse.

```js
mode: 'presentation',
activate: choose,
directory: { root: menu },
attachments: [{ element: flag, offsetY: .3 }],
```

[Connected](../../../src/showtime/connected.mjs) and [the pairing helper](../../../src/showtime/partners.mjs) handle the common selection, hover, focus and placement. A single picker remains for the Exterior and Cutaway switch. The workshop uses `Playroom.whenReady(dials, show)` to wait for its two independent controls. If registration fails, the paper activities are still readable.

## Where the first pass failed

The initial attachment did follow the hatch precisely. At phone size it could also cover the hatch center or the next room. The first click opened the room. The second sometimes navigated away.

The [drawing stylesheet](../../../after-school/sector-v/field.css) now docks Enter over the lawn when the drawing is under 620px wide. Above that, Enter follows the target at 30% of the box height below its center. The package knows where the target is. It has no model of which patch of lawn is unused. Keep that placement local until a second site demonstrates a reusable rule.

## Did this save code?

| Source in eight documents | 0.17.0 | 0.18.0 | Change |
| --- | ---: | ---: | ---: |
| JavaScript | 43,898 | 42,662 | −1,236 |
| CSS | 12,207 | 12,481 | +274 |
| HTML | 60,690 | 60,678 | −12 |

Combined custom CSS and JavaScript fell 962 bytes, or 1.7%. Minifying both versions in the same way still saves 599 bytes. The camera, six shutter illustrations, audio, mission logic, URL choices and printable field file remain site responsibilities. This change removes a duplicated selection model. It does little to reduce the size of the drawings or the cost of the page transition.

## What I checked

- [The six-size test](../../../test/sector-v.mjs) opens every room, checks its center is still hittable, checks Enter is at least 44px tall and clear of other targets, and closes each room by clicking the same target. It also exercises Escape, the workshop and the completed field file.
- [Transition checks](../../../test/treehouse.mjs) cover cancellation, delayed navigation and returning to the drawing. They passed with motion enabled in Chromium, Firefox and WebKit.
- The Chromium dependency check removes the package sheets separately. The world grid and the room collection lose their layouts. Without the elements script, the ordinary links and paper activities remain.
- The drawing uses presentation mode and a permanent text route. The overlay still requires visual judgment at unfamiliar sizes. Real phone ergonomics and screen reader speech remain untested.
