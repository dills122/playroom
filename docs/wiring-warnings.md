# Find a broken connection

A connection that can never work says so in the browser console. [`playroom check`](check.md) reports the mistakes it can see without running your page. Both use the same codes, so you can search for the one you got.

| Code | What is wrong | Browser console | `playroom check` |
| --- | --- | --- | --- |
| [`PR-W1`](#pr-w1-an-id-is-used-twice) | An id that something connects by is used twice | `bindDialogs` | `.html` files |
| [`PR-W2`](#pr-w2-this-element-cannot-be-linked) | `data-pr-link` is on an element that cannot be linked | `autoLinks`, at once | HTML, JSX, TSX, Astro, Vue and Svelte |
| [`PR-W3`](#pr-w3-a-scope-cuts-off-a-panel-or-output) | `data-pr-scope` cuts a panel or output off from its control | `autoLinks`, after 5 seconds | `.html` files |
| [`PR-W4`](#pr-w4-refresh-received-an-event) | `links.refresh` was passed as a listener | `autoLinks`, at once | Scripts |
| [`PR-W5`](#pr-w5-a-group-never-connected) | A group is still not connected | `autoLinks`, after 5 seconds | Not checked |

## PR-W1: An id is used twice

A dialog trigger does nothing when two `pr-dialog` elements in its scope have the same id.

```html
<button data-pr-open="letter">Read</button>
<pr-dialog id="letter">…</pr-dialog>
<pr-dialog id="letter">…</pr-dialog>
```

Give each one its own id. This often happens after copying a widget.

`playroom check` reports a repeated id when it sits on a `pr-` element, or when `for`, `form`, `list`, `aria-controls`, `aria-describedby`, `aria-labelledby`, `data-pr-open`, `data-pr-parameter` or `data-pr-progress` names it. The three `data-pr-` attributes look inside their own `data-pr-scope`, so their targets may repeat in another scope.

## PR-W2: This element cannot be linked

Radio inputs, checkboxes and plain wrappers have no selection that `autoLinks` can share.

```html
<input type="radio" name="station" value="pond" data-pr-link="station">
```

Put `data-pr-link` on a `select`, `pr-select`, `pr-picker`, `pr-tabs`, `pr-sequence` or `pr-connected`. A row of radios usually becomes a [`pr-picker`](auto-links.md#try-a-radio) or a `select`.

`playroom check` skips capitalized and custom component names, which may pass the attribute on to a control.

## PR-W3: A scope cuts off a panel or output

`data-pr-scope` on the panel itself makes it look for a control inside the panel. The menu outside is no longer its partner.

```html
<select data-pr-link="channel">…</select>
<section data-pr-scope data-pr-panel="channel" data-key="red">…</section>
```

Move the scope one level inward.

```html
<select data-pr-link="channel">…</select>
<section data-pr-panel="channel" data-key="red">
  <div data-pr-scope>…</div>
</section>
```

## PR-W4: Refresh received an event

When the browser passes its event to `refresh`, Playroom refreshes every group and warns. Wrap the call so the scope of the refresh is explicit.

```js
button.addEventListener('click', links.refresh) // PR-W4
button.addEventListener('click', () => links.refresh()) // refreshes every group
```

## PR-W5: A group never connected

A group that is still `waiting` or in `error` five seconds after it was last rebuilt logs its [message](auto-links.md#diagnose-a-connection). The usual causes are mismatched keys, a missing partner, or a tag that was never registered. The second argument of the warning is the first element in the group.

Options that arrive in stages rebuild the group each time, so only a group that stays broken is reported. A control marked `manual` that you mount later than five seconds is reported too.

If your page shows errors itself, pass `onError` to `autoLinks`, or call `preventDefault()` on `pr-link-error`. Either one silences this warning for groups in `error`. A `waiting` group sends no error, so it is still logged. `PR-W2` is immediate even with `onError`. Calling `preventDefault()` on the error silences it.

A panel or output with no control of its own stays quiet when a control with that name sits outside the root given to `autoLinks`. Another owner may be driving it.
