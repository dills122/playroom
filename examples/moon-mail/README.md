# Moon Mail

[Follow the six steps](https://dills122.github.io/playroom/starters/moon-mail/) or start with the finished page.

With Node 24 and npm installed, open a terminal in the folder containing this file. Run `npm ci`, then `npx astro dev`. Open the local address in the terminal. Edit `src/pages/index.astro` and save to see the result.

The ZIP includes the Playroom package. Keep it beside `package.json`. Three messages share one reader. If the script never loads, each letter still opens inline.

Add a fourth entry to `letters` with its own key. Open it with Enter, then press Escape. The message returns to its own row, the Read chip appears and focus returns to the sender. Reload to clear the chips. Switch `cosmic` to `shelf` or give the buttons a radius of `999px`. The illustration lives in `public/moon.svg`.

Stop the server with Ctrl+C. Run `npx astro build`, then `npx astro preview` to try the files Astro wrote to `dist/`. This is a static site. Only the contents of `dist/` need to go to a web host at the root of a domain.

Next, [build an illustrated map in Bubble Bay](https://dills122.github.io/playroom/starters/bubble-bay/) or [connect multiple controls in Pinecone FM](https://dills122.github.io/playroom/starters/astro/).
