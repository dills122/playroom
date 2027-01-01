# When a change event fires

> **Proposed for 0.25.0. Not implemented.** The "Today" columns describe the current build. The rest needs approval, change by change.

## The contract

**`pr-change`, `pr-link-change` and `onChange` mean the visitor chose something new. Save on these.**

**The `change` option and `pr-update` mean the element has something to show. Draw on these.**

`pr-update` is a new event that goes with every call of `change`. It fires where `pr-change` fires today.

| What happened | `change`, `pr-update` | `pr-change` | `pr-link-change`, `onChange` |
| --- | --- | --- | --- |
| Visitor chooses a new value | yes | once | once per linked group |
| Visitor chooses the same value again | as today | no | no |
| First mount, `refresh()`, new options | as today | no | no |
| Element moves in the page | no | no | no |
| Resize, layout pass or redraw | as today | no | no |
| Your code calls `select`, `set`, `reset`, `update`, `toggle`, `start` or `finish` | as today | no | no |
| `links.restore()`, Back or Forward | as today | no | no |
| Visitor uses a form's reset button | yes | if the value changed | once |

- A synthetic `click()` on an element's own button counts as the visitor, as it does for native inputs.
- `form.reset()` from code counts as the visitor. The browser reports it the same way as the button.
- A native `<select>`, checkbox or text field follows the browser: `input` and `change` for the visitor, nothing for `value =`.

## Linked groups

- A visitor's choice on any control moves the whole group, then reports once.
- `controller.select()` or `selectKey()` on one control moves the whole group and reports nothing. No `onChange`, no `pr-link-change`, no address change.
- Setting a native select's `value` from code is invisible to Playroom. Use `restore`.
- `pr-link-change` comes from `autoLinks` only. With `linkControls`, use `onChange`.
- `onHost(control, 'pr-link-change')` hears every change to that control's group, whichever control the visitor used. A listener on a parent hears exactly one event.

## Each interactive element

"Mount" covers first mount and, today, every move in the page. "Code" means a controller method.

| Element | Today: `pr-change` fires on | Proposed `pr-change` | Proposed `pr-update` |
| --- | --- | --- | --- |
| `pr-picker` | press, also a repeat press | press on another choice | press |
| `pr-tabs` | mount, press, arrows, repeat, code | another tab by press or arrows | mount, press, arrows, code |
| `pr-sequence` | mount, previous and next, code | previous and next | mount, buttons, code |
| `pr-pages` | mount, previous and next, code | previous and next | mount, buttons, code |
| `pr-scene-dial` | mount, press, arrows, code | press or arrows | mount, press, arrows, code |
| `pr-inspector` | mount, press, repeat, code | another item | mount, press, code |
| `pr-split` | mount, every drag move, keys at the limit, code | keys, or release after a drag, when the size differs | mount, drag, keys, code |
| `pr-favorite` | press, code | press | press, code |
| `pr-route` | mount, press, wrong stop, reset, code | the next stop, or the reset button | mount, press, wrong stop, reset, code |
| `pr-match` | second pick, match or miss | a new match | second pick |
| `pr-place` | sticker, undo, redo, tap, code | sticker, undo, redo, tap, arrows | same as today |
| `pr-atlas` | each press on a pin | each press (a pin has no selected state) | each press |
| `pr-connected` | mount, resize, code, press | a press that selects another place | mount, resize, code, press |
| `pr-activity` | mount, start button, code | the start button | mount, start, code |
| `pr-catalog` | mount, search, filters, form reset, code | visitor input that changes the results | mount, input, code |
| `pr-viewer` | code, previous, next, close | previous, next, close | same as today |
| `pr-composition` | mount, layout change | never | mount, layout change |
| `pr-direction` | mount, layout change | never | mount, layout change |
| `pr-fit-screen` | mount, fit change | never | mount, fit change |
| `pr-routes` | mount, any address change | never (the address owns the page) | mount, address change |
| `pr-path` | never | press on a stop (optional addition) | press, code |

These never emit `pr-change` today and would stay that way: `pr-actions`, `pr-arch`, `pr-command`, `pr-connect`, `pr-data`, `pr-dialog`, `pr-directory`, `pr-drawer`, `pr-grid`, `pr-guide`, `pr-movable`, `pr-pattern`, `pr-picture`, `pr-question`, `pr-scene`, `pr-storyboard`, `pr-thread`, `pr-toast`, `pr-viewport`. Several have their own callbacks, such as `run`, `round` or `onSelect`.

## Moving an element

Today a move tears the controller down and builds a new one. A `pr-sequence` returns to its first page and reports it, and a `pr-picker` returns to its starting choice.

Proposed: an element that is back in the page by the end of the current task keeps its controller and state, and reports nothing. Teardown still happens on removal, one microtask later than today.

## Not covered

`sound`, `discoveries` and `safePlacement` have their own `onChange` options. Those report state and are not part of this contract.
