# Time capsule

[Browse all twelve](../gallery/index.html#?collection=Time+capsule) · [Try Layout Lab 3.0](../docs/research/layout-lab/index.html) · [Explore the historical atlas](../docs/research/kids-web-atlas/index.html)

These original sites imagine what a child might have bookmarked between 1999 and 2006. The years indicate design inspiration. Follow **Next** to tour the collection offline. Each page defines its own activity and layout near the end of the file. [club.js](club.js) passes that layout to `Playroom.direction` with screen fitting enabled. Keep it alongside [club.css](club.css) when adapting a page.

| Year | Try it | Layout | Activity |
| --- | --- | --- | --- |
| 1999 | [Bloop Lagoon](lagoon/index.html) | Rising bubbles · `orbit` | Open bubble windows to identify three tide pool creatures. |
| 2004 | [Drake Deck](drakes/index.html) | Fan of cards · `fan` | Pick a creature and play an elemental card duel. |
| 2001 | [Scoops by Dot](scoops/index.html) | Wings · `wings` | Build a sundae and print a recipe for a friend. |
| 2002 | [Camp Firefly](stars/index.html) | Star chart · `free` | Connect stars by number to finish a constellation. |
| 2005 | [Blink-O-Matic](blink/index.html) | Twin banks · `orbit` to `free` | Repeat a growing light sequence on a silent memory machine. |
| 1999 | [Whistle Stop](rail/index.html) | Winding rail · `drawn` | Ride the mountain railway and punch a souvenir ticket. |
| 2003 | [Peachy Post](stick/index.html) | Scatter · `free` | Decorate a picture postcard with repositionable stamps. |
| 2000 | [Dino Dig Club](dig/index.html) | Perspective · `perspective` | Brush away layers of rock to assemble a fossil. |
| 2001 | [Pocket Picture Palace](show/index.html) | Stage arch · `arc` | Arrange three comic frames and play the story back. |
| 2002 | [Cloud Nine](wind/index.html) | Ribbon · `ribbon` | Read the winds and land a balloon in the valley. |
| 2006 | [Number Vortex](orbit/index.html) | Spiral · `spiral` | Collect number pairs to power the spaceship. |
| 2004 | [Sidewalk Lab](skate/index.html) | Zigzag · `constellation` | Chain three tricks and test your line at the skatepark. |

**Fit screen** is on by default. Switch it off in the footer for a full-size scrollable page. On very short screens Playroom allows scrolling automatically. You can still turn fitting on explicitly. [Read about the sizing options](../README.md#fit-a-single-activity).

## Six ways to adapt the artwork

[Placement guide](../docs/spatial-engine.md) · [Layout Lab](../docs/research/layout-lab/index.html)

- **Camp Firefly** blends the same seven points between two star maps. The `data-companion` layout keeps the guide beside a large chart and stacks both on phones.
- **Whistle Stop** spaces station names by measured label size on the cubic track. On a phone, Lake follows Ridge with a `relative` rule, leaving space to read the train route.
- **Blink-O-Matic** opens a single ring into two banks of lights. Each numbered button keeps the same identity during the blend.
- **Pocket Picture Palace** shares an arch between tickets of different widths. The Matinee variant shortens the theater for landscape phones.
- **Peachy Post** uses three-number tuples for each stamp’s position and tilt. A narrow page places stamps in rows below the postcard. The caption is a full-height input.
- **Number Vortex** blends the pitch of its spiral. `data-rings="fluid"` sizes the orbs relative to the board, and a short screen gets a shallower spiral.

Each of these activities uses the screen fitter built into `direction`. The minimum target is set per scene between 32 and 38 design pixels. Toggle **Fit screen** to compare the full-size activity.

## What to change first

- Start with Bloop Lagoon. Try a longer creature name, then change the radius or shift the button with a per-link offset. The phone view uses independent positions.
- Compare Whistle Stop with Dino Dig Club. The railway fits a trail to a drawn track. The dig places buttons directly over the artwork and lets the illustration fill the stage.
- Try Peachy Post at a narrow width. The controls move into rows so the postcard stays usable. Keep the links in their intended keyboard order even if you position them freely.
- Check the final page with the real labels, fonts and artwork. [The browser checks](../test/direction.mjs) exercise each activity at desktop size and check fit at six widths between 320 and 1,180 CSS pixels.

Reuse the MIT-licensed code with your own artwork. [Artwork terms](../ASSETS.md) apply to illustrations and previews.
