# When a change event fires

**`pr-change`, `pr-link-change` and `onChange` mean the visitor chose something new. Save on these.**

**The `change` option and `pr-update` mean the element has something to show. Draw on these.**

`pr-update` goes with every call of `change`, with the same `detail.value` and `detail.args`.

| What happened | `change`, `pr-update` | `pr-change` | `pr-link-change`, `onChange` |
| --- | --- | --- | --- |
| Visitor chooses a new value | yes | once | once per linked group |
| Visitor chooses the same value again | depends on the element | no | no |
| First mount, `refresh()`, new options | depends on the element | no | no |
| Element moves in the page | no | no | no |
| Resize, layout pass or redraw | depends on the element | no | no |
| Your code calls a controller method | depends on the element | no | no |
| `links.restore()`, Back or Forward | depends on the element | no | no |
| Visitor uses a form's reset button | yes | if the value changed | once |

- A synthetic `click()` on an element's own button counts as the visitor, as it does for native inputs.
- `form.reset()` from code counts as the visitor. The browser reports it the same way as the button.
- A native `<select>`, checkbox or text field follows the browser: `input` and `change` for the visitor, nothing for `value =`.

## Linked groups

- A visitor's choice on any control moves the whole group, then reports once. Read the group's new value from `onChange` or `pr-link-change`.
- Code moves the group too, and reports nothing: no `onChange`, no `pr-link-change`, no address change. This covers `select()` and `selectKey()` on a picker, `select()` on tabs or a connected map, and `select()`, `next()`, `previous()` and `reset()` on a sequence.
- A linked picker must keep one shared key. Clearing it or choosing a key a partner cannot take restores the current choice. On linked tabs and sequences, passing `{ silent: true }` skips the draw callback and still updates partners.
- A `select()` inside `render`, `onChange` or `pr-link-change` runs after the current group update. A selection made inside the same group’s input handler yields to the visitor’s choice. A canceled reset produces no save.
- Replacing or reordering buttons with the same keys preserves the queued selection. A later choice or teardown supersedes it. If a form resets to an unavailable default, its first shared enabled option becomes the selection without an extra save.
- Other methods, such as a map's `update()`, do not move the group. Setting a native select's `value` from code is invisible to Playroom. Use `restore` for both.
- `pr-link-change` comes from `autoLinks` only. With `linkControls`, use `onChange`.
- `onHost(control, 'pr-link-change')` hears every change to that control's group, whichever control the visitor used. A listener on a parent hears exactly one event. `addEventListener` on a partner hears nothing, so use `onHost` there.

## Each interactive element

The last column is the answer to "depends on the element". "Mount" is the first mount, `refresh()` or new options. "Code" is a controller method.

| Element | `pr-change` | `pr-update` |
| --- | --- | --- |
| `pr-picker` | press on another choice | press |
| `pr-tabs` | another tab by press or arrows | mount, press, arrows, code |
| `pr-sequence` | previous and next buttons | mount, buttons, code |
| `pr-pages` | previous and next buttons | mount, buttons, code |
| `pr-scene-dial` | press or arrows | mount, press, arrows, code |
| `pr-inspector` | another item | mount, press, code |
| `pr-split` | keys, or release after a drag, when the size differs | mount, drag, keys, code |
| `pr-favorite` | press | press, `toggle()` |
| `pr-route` | the next stop, or the reset button | mount, press, wrong stop, reset, code |
| `pr-match` | a new match | second pick |
| `pr-place` | sticker, undo, redo, tap, arrows | the same, and code |
| `pr-atlas` | each press (a pin has no selected state) | each press |
| `pr-path` | press on another stop | press, `select()`, `reset()` |
| `pr-connected` | a press that selects another place | mount, resize, press, code |
| `pr-activity` | the start button | mount, start, code |
| `pr-catalog` | search, filters or form reset that changes the results | mount, input, code, Back |
| `pr-viewer` | previous, next, and closing with its button or Escape | previous, next, close, code |
| `pr-composition` | never | mount, layout change |
| `pr-direction` | never | mount, layout change |
| `pr-fit-screen` | never | mount, fit change |
| `pr-routes` | never (the address owns the page) | mount, address change |

These emit neither event: `pr-actions`, `pr-arch`, `pr-command`, `pr-connect`, `pr-data`, `pr-dialog`, `pr-directory`, `pr-drawer`, `pr-grid`, `pr-guide`, `pr-movable`, `pr-pattern`, `pr-picture`, `pr-question`, `pr-scene`, `pr-storyboard`, `pr-thread`, `pr-toast`, `pr-viewport`. Several have their own callbacks, such as `run`, `round` or `onSelect`.

A connected map also emits `pr-activate` on every press, including the selected place. Use it to open something.

## Moving an element

An element that is back in the page by the end of the current task keeps its controller and state, and reports nothing. A removed element has no `controller` and reports nothing from the moment it leaves. Its helpers are destroyed, and your markup restored, a microtask later.

A moved modal closes because it loses its backdrop. It keeps its controller. Moving an element into another document binds it again.

## Not covered

`sound`, `discoveries` and `safePlacement` have their own `onChange` options. Those report state and are not part of this contract.
