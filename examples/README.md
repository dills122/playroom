# The activity shelf

[Open the gallery](index.html) from the extracted checkout. Choose **Explore**, **Make**, **Read** or **Family**. Each page has an activity, a short explanation under **How this example works** and a link to the next activity. GitHub displays source when you click an HTML file, so open the local files to interact with them.

![The gallery with a theme workshop link, category filters and website previews](../docs/shelf.webp)

## Find a pattern

| Example | Base palette | What to try |
| --- | --- | --- |
| [Tidepool Detectives](tidepool/index.html) | Shelf | A specimen frame, a picture path, a visit-only notebook and progress for unique sightings. |
| [Patchwork Studio](quilt/index.html) | Arcade | Arrow-key navigation, mirror painting, undo and a real PNG export. |
| [Short Stack](pancakes/index.html) | Garden | Fractional quantities, a labeled `pr-range` and independent checkboxes. |
| [Orbit Room](space/index.html) | Shelf | An inspector with synchronized planet buttons, facts and step controls. |
| [Lantern Library](library/index.html) | Arcade | Search inside stories, open a reader, turn pages and return to the same book. |
| [Little Plot](garden/index.html) | Garden | Pressed tool buttons, an illustrated planting grid and derived counts. |
| [Saturday Matinee](cinema/index.html) | Arcade | Unavailable seats, reversible choices and a ticket preview. |
| [Dig Site 7](fossil/index.html) | Shelf | Keyboard-accessible reveal tiles, remaining work and an identification prompt. |
| [Postcard Club](post/index.html) | Garden | Linked thumbnails and paging, picture history, private text previews and printing. |
| [Tick Tock](clock/index.html) | Shelf | Two range inputs, an SVG dial and a text equivalent. |
| [Lantern Lake](camp/index.html) | Garden | Add and remove custom items while keeping the progress denominator correct. |
| [Word Express](train/index.html) | Shelf | Editable word order without a drag gesture, plus a retry path. |
| [Pocket Money](market/index.html) | Arcade | Integer coin totals, overpayment recovery and a next purchase. |
| [Cloud Diary](weather/index.html) | Shelf | One day picker shared by a chart and a menu, with editable sample readings. |
| [Paper Parade](club/index.html) | Arcade | One radio group per hour and a printable conflict-free plan. |

These are self-contained front-end demos. They use fictional settings and local state. Refreshing a page starts it over. Nothing is booked, sent or purchased. Postcard Club and Paper Parade use the browser print dialog. Patchwork Studio creates a local image download. Short Stack is a kitchen math exercise.

## What we learned

### Give choices a large target

On the camp checklist the name, checkbox and whitespace all need to be clickable. The same design works for a single choice in each hour at the craft fair. A label with a native input inside it handles both. Keep the radio group name unique for each question. The new `pr-choice` class reads the actual checked and disabled states.

```html
<fieldset class="grid gap-2">
  <legend class="pr-label mb-2">10 am workshop</legend>
  <label class="pr-choice"><input type="radio" name="morning" value="bird">Fold a paper bird</label>
  <label class="pr-choice"><input type="radio" name="morning" value="puppet">Make a puppet</label>
</fieldset>
```

### Count the work the visitor has actually done

The field guide counts distinct animals, the dig counts uncovered tiles and the packing list can grow. Each uses `pr-progress` with a meaningful maximum and a nearby text summary. Counting clicks would let someone finish the guide by visiting the same animal four times.

### Pair every slider with a number

The clock and pancake exercise use `pr-range` with a visible label and an output. The clock turns its short hand by half a degree per minute. The recipe uses quarter cups to keep fractions readable. Keep those calculations in the page.

### Keep layouts flexible

In v0.2, [Patchwork Studio](quilt/index.html) uses a `pr-workspace` for tools and canvas, then a `pr-collection` with eight columns for the quilt. In v0.3, the fabric basket shares its `pr-swatch` control with BuddyBits. [Compare the rebuild](../docs/v0.3/index.html#quilt). Grid also handles the planet lineup and garden. Flexbox handles toolbars whose contents can wrap. A narrow weather diary changes to four columns so all seven readings and their labels remain visible. The quilt uses a single Tab stop with arrow keys to avoid 64 separate Tab presses.

### Choose a connection by what changes

When two controls make the **same choice**, give them matching keys. [Cloud Diary](weather/index.html) pairs each chart column with a menu option. [Postcard Club](post/index.html) pairs each thumbnail with a step in a sequence. Only the picture goes into browser history. Try Back after writing a message.

When a choice **changes the available content**, pass the result forward. [Lantern Library](library/index.html) searches titles, settings and story text. Each Read button supplies the selected story’s pages to one reader. The sequence resets only when a book opens, so closing the dialog keeps the filtered shelf in place.

[Connect components](../docs/link-controls.md) explains the two patterns and the imports for each.

### Test a real change of state

A weather diary with example entries needs to preserve a visitor’s own observations when they clear the sample. The test enters a negative temperature, clears only the sample and checks the remaining entry. The browser suite also exercises disabled controls, print styles, downloads, dialog dismissal, note preservation and keyboard navigation.

The solid dark headers needed a lighter letter outline. This stays in [examples.css](examples.css) alongside shared spacing and footer styles. Seat geometry, illustrations, word ordering and lesson content also stay in the demos.

## Adapt a page

1. Start with one example’s `index.html`. Its CSS and JavaScript live there alongside the markup.
2. Keep `../examples.css`, the images the page uses from `../art/`, and the linked Playroom build with its fonts. Adjust paths if you move the page. The gallery previews are optional.
3. Replace the example footer and sample content. If you add utilities, run `npm run build` from the repository root so Tailwind scans the new HTML.
4. Run `npm run test:browser` after changes. The gallery test maps each link to a task in [the interaction suite](../test/activities.mjs). For a new preview, capture the first 1180 × 805 pixels at 1× and resize to 708 × 483 WebP.

The paintings in `art/` were generated for these examples with OpenAI image generation. The previews are screenshots of these pages. Neither directory is distributed in the npm archive.
