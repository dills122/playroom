# Time capsule

[Browse all twelve](../gallery/index.html#?collection=Time+capsule) · [Try Layout Lab 2.0](../docs/research/layout-lab/index.html) · [Explore the historical atlas](../docs/research/kids-web-atlas/index.html)

These original sites imagine what a child might have bookmarked between 1999 and 2006. The years indicate design inspiration. Follow **Next** to tour the collection offline. Each page has its own activity and a call to `Playroom.direction` near the end of the file. [club.css](club.css) holds shared styles.

| Year | Try it | Layout | Activity |
| --- | --- | --- | --- |
| 1999 | [Bloop Lagoon](lagoon/index.html) | Rising bubbles · `orbit` | Open bubble windows to identify three tide pool creatures. |
| 2004 | [Drake Deck](drakes/index.html) | Fan of cards · `fan` | Pick a creature and play an elemental card duel. |
| 2001 | [Scoops by Dot](scoops/index.html) | Wings · `wings` | Build a sundae and print a recipe for a friend. |
| 2002 | [Camp Firefly](stars/index.html) | Star chart · `free` | Connect stars by number to finish a constellation. |
| 2005 | [Blink-O-Matic](blink/index.html) | Twin banks · `clusters` | Repeat a growing light sequence on a silent memory machine. |
| 1999 | [Whistle Stop](rail/index.html) | Winding rail · `trail` | Ride the mountain railway and punch a souvenir ticket. |
| 2003 | [Peachy Post](stick/index.html) | Scatter · `free` | Decorate a picture postcard with repositionable stamps. |
| 2000 | [Dino Dig Club](dig/index.html) | Perspective · `perspective` | Brush away layers of rock to assemble a fossil. |
| 2001 | [Pocket Picture Palace](show/index.html) | Stage arch · `arc` | Arrange three comic frames and play the story back. |
| 2002 | [Cloud Nine](wind/index.html) | Ribbon · `ribbon` | Read the winds and land a balloon in the valley. |
| 2006 | [Number Vortex](orbit/index.html) | Spiral · `spiral` | Collect number pairs to power the spaceship. |
| 2004 | [Sidewalk Lab](skate/index.html) | Zigzag · `constellation` | Chain three tricks and test your line at the skatepark. |

**Fit screen** is on by default. Switch it off in the footer for a full-size scrollable page. On very short screens Playroom allows scrolling automatically. You can still turn fitting on explicitly. [Read about the sizing options](../README.md#fit-a-single-activity).

## What to change first

- Start with Bloop Lagoon. Try a longer creature name, then change the radius or shift the button with a per-link offset. The phone view uses independent positions.
- Compare Whistle Stop with Dino Dig Club. The railway fits a trail to a drawn track. The dig places buttons directly over the artwork and lets the illustration fill the stage.
- Try Peachy Post at a narrow width. The controls move into rows so the postcard stays usable. Keep the links in their intended keyboard order even if you position them freely.
- Check the final page with the real labels, fonts and artwork. [The browser checks](../test/direction.mjs) exercise each activity at desktop size and check fit at six widths between 320 and 1,180 CSS pixels.

Reuse the MIT-licensed code with your own artwork. [Artwork terms](../ASSETS.md) apply to illustrations and previews.
