# ClickZip! The after-school internet

[Open the directory](index.html) locally and pick a site, or follow **Next** in the web ring to visit all seven. The years are creative settings for fictional sites. The artwork, games, stories and characters were made for this collection.

![Eight browser captures of ClickZip and the seven linked sites](../docs/web-ring.webp)

| Year | Site | Try this |
| --- | --- | --- |
| 2000 | [Kit’s Cosmic Corner](kit/index.html) | Find the shooting star, sign the guestbook and adopt a pixel critter. |
| 2001 | [ZapTV](zap/index.html) | Read three comics and give a favorite an encore in Saturday’s schedule. |
| 2002 | [Sprout Isles](isles/index.html) | Pick a pet, collect shells and visit four landmarks to fill the passport. |
| 2003 | [Recess Rush](rush/index.html) | Browse six games, bookmark one and beat your best score. |
| 2004 | [FizzFrenzy](fizz/index.html) | Change the dominant flavor, flip the cap and redeem the code to unlock wallpaper. |
| 2005 | [BuddyBits](buddy/index.html) | Design a chat icon, download a blinkie and make an away message. |
| 2006 | [Volt Vault](vault/index.html) | Start with three cards, open a pack and challenge a rival for more cards. |

## Period references

The busy TV portal and arcade draw on [Animation World Network’s July 2004 coverage](https://www.awn.com/news/nickelodeon-online-launches-dot-kids-domain-websites) and [PageRewind’s collection of Cartoon Network homepages](https://www.pagerewind.com/cartoonnetwork). They inspired the mix of games, stories, voting and small framed features. ClickZip contains no archived pages, third-party characters, Flash files or external ad networks.

## What this tested in Playroom

**Small controls and crowded pages.** The arcade and directory both need room for a large picture, short links and a sidebar. Each site sets a desktop width between 705 and 898 pixels. On phones the sidebar moves below the main feature. Recess Rush and Sprout Isles use Playroom’s compact density, classic web type and responsive sidebar. BuddyBits, ZapTV and the ClickZip directory join them in the [v0.3 comparison](../docs/v0.3/index.html). The other sites keep the earlier overrides in [web.css](web.css).

**Different brands under a shared theme.** Each page starts with a scoped Playroom palette. Compare the same `pr-button` with a pill-shaped rim in Sprout Isles and a nearly square rim in Volt Vault. Each site owns its logo, background, imagery and layout. The game board, comic viewer and trading cards remain specific to their sites.

**A reason to return.** A rerun vote changes the TV guide. New shells buy a treat or a treasure. Battles unlock packs with missing cards. All seven sites use [Playroom save slots](../docs/data-helpers.md) for local browser storage. Their existing save keys still work. No accounts or server are involved. The guestbook uses preset nicknames and messages. A browser can limit local storage for disk files, so keep the extracted folder in one place if you want to revisit a save.

**Files you can take away.** The sticker sheet in [art/stickers.js](art/stickers.js) embeds nine WebP images so a canvas can export PNGs from a local page without fetching an image across origins. The art was generated with OpenAI image generation. The directory and all seven sites are excluded from the npm package.

## Controls in v0.26

ClickZip searches the original directory links with `catalog`. Volt Vault uses the same helper for clan filters. Six sites use `pages` to follow local links and focus the destination. Sprout Isles uses an illustrated map instead. FizzFrenzy and Recess Rush give their collections the live arrays from `saveSlot`, so rewards and favorites keep one storage owner.

## Collections in v0.6

Recess Rush uses a catalog and saved favorites. Volt Vault pairs the binder with a beast inspector. Sprout Isles displays treasures on a wooden shelf and FizzFrenzy unlocks downloadable prizes. Their save keys still work. [Compare the seven rebuilds](../docs/v0.6/index.html).

## Returning visitors in v0.5

Recess Rush, BuddyBits and Volt Vault use the optional progress module. Try a link into a game, reload a buddy icon or return to a binder. Each reads the same save key as v0.4. Keep [shared.js](shared.js) for the collection’s small utility functions. [Compare all six rebuilds](../docs/v0.5/index.html).

## Scenes and reactions in v0.4

[Compare the five updated web ring pages and Patchwork Studio](../docs/v0.4/index.html). The map, character guide, comic captions and spotlight use `dist/scene.css`. Reactions and DOM helpers are optional for library consumers. Keep the linked files in `dist/` and the local `shared.js` beside this collection to run the examples.

## Run the checks

Use the [repository setup](../README.md#work-on-playroom). The [web ring test](../test/web.mjs) walks every **Next** link, plays the arcade, checks PNG headers and dimensions, and reloads pages to verify progress. The shared browser checks inspect images, local links, layouts at five widths and common accessibility issues on each homepage.
