import { defineConfig } from 'vite'
import { HIVES, WEATHER, QUEEN, KINDS } from './src/data.js'
import { hive, shed, moor, PARTS, jar } from './src/art.js'

import { MOOR } from './src/boards.js'

// direction() places the signs once it runs. Printing the same positions as CSS keeps them still until then.
const early = (board, links, unit = (v) => v) => Object.entries(links).map(([k, [x, y]]) => `${board}:not([data-arranged],[data-fallback])>[data-key=${k}]{left:${x}%;top:${unit(y)}%}`).join('')
const still = (board) => `${board}:not([data-arranged],[data-fallback])>.pr-anchor{position:absolute;translate:-50% -50%}`
const nav = [['index.html', 'The moor'], ['jobs.html', 'Jobs'], ['honey.html', 'Honey shed'], ['guide.html', 'Field signs']]
const parts = {
  header: (page) => `<a class="skip" href="#main">Skip to the page</a>
<header class="top"><div class="pr-container top-in">
<a class="mark" href="index.html"><svg viewBox="0 0 44 44" aria-hidden="true"><path d="M22 2l17.3 10v20L22 42 4.7 32V12z" fill="#f2b632" stroke="#2a1a3e" stroke-width="3"/><path d="M13 20h18M12 26h20" stroke="#2a1a3e" stroke-width="4"/><ellipse cx="22" cy="23" rx="10" ry="12" fill="none" stroke="#2a1a3e" stroke-width="3"/></svg><span>Harrowmoor <small>Bee Club</small></span></a>
<nav class="pr-nav" data-layout="scroll" aria-label="Main">${nav.map(([h, t]) => `<a href="${h}"${h === page ? ' aria-current="page"' : ''}>${t}${h === 'jobs.html' ? ' <span id="badge" class="badge">&nbsp;</span>' : ''}</a>`).join('')}</nav>
</div></header><div id="save-warning" class="pr-notice pr-container" data-tone="warning" role="status" hidden></div>`,
  moorStart: () => `<style>@media (scripting:enabled){${still('#moor')}${early('#moor', MOOR.wide.links)}${MOOR.variants.map((v) => `@media (min-width:${v.minWidth || 0}px) and (max-width:${v.maxWidth}.98px){${early('#moor', v.layout.links)}}`).join('')}}</style>`,
  cutStart: () => `<style>@media (scripting:enabled){${still('#cut')}${early('#cut', Object.fromEntries(PARTS.map((x) => [x.id, [79, (x.y / 6.6).toFixed(2)]])))}}</style>`,
  footer: () => `<footer class="foot"><div class="pr-container pr-cluster"><p>Harrowmoor Bee Club is made up. Records stay in this browser. Nobody else can see them.</p><button type="button" class="pr-button" data-tone="paper" id="start-over" disabled>Start over</button></div></footer>
<pr-dialog id="reset"><dialog class="pr-dialog pr-stack" aria-labelledby="reset-title"><h2 class="pr-heading" id="reset-title">Start over?</h2><p>This wipes your inspections, jobs, honey and bookings on this device and brings back the starter records. You cannot undo it.</p><div class="pr-dialog-actions"><form method="dialog"><button class="pr-button" data-tone="paper">Keep my records</button></form><button type="button" class="pr-button" data-tone="danger" data-reset>Wipe and start over</button></div></dialog></pr-dialog>
<pr-toast class="pr-toast" role="status"></pr-toast>`,
  moor: () => moor(),
  spots: () => `<a class="pr-anchor pr-object spot shed" data-key="shed" href="honey.html" aria-label="Honey shed">${shed()}<b>Honey shed</b><small>Jars and labels</small></a>` +
    HIVES.map((h) => `<a class="pr-anchor pr-object spot" data-key="${h.id}" href="hive.html?id=${h.id}" aria-label="${h.name}">${hive(h)}<b>${h.name}</b><small data-mood>&nbsp;</small></a>`).join('\n'),
  parts: () => PARTS.map((p) => `<button type="button" class="pr-anchor pr-button part" data-key="${p.id}">${p.name}</button>`).join('\n'),
  hiveOptions: () => HIVES.map((h) => `<option value="${h.id}">${h.name}</option>`).join(''),
  kindOptions: () => Object.entries(KINDS).map(([v, t]) => `<option value="${v}">${t}</option>`).join(''),
  weather: () => Object.entries(WEATHER).map(([v, t]) => `<label class="pr-choice"><input type="radio" name="weather" value="${v}">${t}</label>`).join(''),
  queen: () => Object.entries(QUEEN).map(([v, t]) => `<label class="pr-choice"><input type="radio" name="queen" value="${v}">${t}</label>`).join(''),
}
const pages = ['index', 'hive', 'inspect', 'jobs', 'honey', 'guide']
export default defineConfig({
  base: './',
  plugins: [{ name: 'parts', transformIndexHtml: { order: 'pre', handler: (html, ctx) => html.replace(/<!--(\w+)-->/g, (m, k) => parts[k]?.(ctx.filename.split('/').pop()) ?? m) } }],
  build: { outDir: 'site', emptyOutDir: true, assetsInlineLimit: 0, rollupOptions: { input: Object.fromEntries(pages.map((p) => [p, p + '.html'])) } },
})
