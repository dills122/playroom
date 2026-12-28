# Web Components in 0.16

## Why the tests exist

The 0.16.0 package passed ordinary interaction tests. Three smaller cases showed the need to check startup and teardown separately.

- A thread reacted to its own SVG. With empty markup, repeated binding could freeze the page.
- An iframe in an auto-height preview could size its own parent and grow on every resize observation.
- An inline React callback that updated its own state ran 201 times before a click in the bounded reproduction.

The original release also dropped changes in simultaneous saves, hid a picture preview too early, lost a server-rendered list and left sorted tables out of order after new rows arrived.

## Patch verification

| Area | Repeatable check |
| --- | --- |
| 150 tags | Empty hosts, text, unexpected spans and configured children. Check startup, diagnostics, disconnect, moves, updates and keyboard traversal with a renderer deadline. |
| 40 interactive elements | One observable action per binding per palette and browser. Remove the binding inside its own ready callback. |
| 40 live guide examples | Exercise the same generator as the copy panel and check every controller. |
| React 19 | Hydrate all 150 manual hosts. Rerender 40 live hosts with inline callbacks. Verify a changing table and tab selection counts of 1, 1 and 2 across mount, rerender and keyboard selection. |
| Persistence | Exercise independent and competing fields in two writers. Read results from a third page. Local storage has no cross-process transaction guarantee. |
| Appearance | Check the no-script fallback, scoped CSS, layout reservation, navigation, typography, theme contrast, decoding and transparent pixels. |

The [lab instructions](README.md) cover the three browser engines, seven palettes and two base sheets. Repetition across those configurations counts as coverage of environments. Each assertion still covers only the behavior it tests.

## Manual verification

The [Night Desk](voiceover.html) offers eight keyboard, speech and touch tasks. Browser automation exercises interactions and inspects accessibility trees. Live speech, physical phone input and first-time human use still require separate testing.
