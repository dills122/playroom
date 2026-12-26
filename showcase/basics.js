const patterns = [
  [
    'Native choices',
    '<div class="grid gap-2"><label class="pr-choice"><input type="checkbox" checked>Pack a flashlight</label><label class="pr-choice"><input type="checkbox">Pack a sketchbook</label></div>',
  ],
  [
    'Range input',
    '<label class="font-bold">Number of plates<input class="pr-range" type="range" min="2" max="8" step="2" value="4"></label>',
  ],
  [
    'Progress',
    '<label class="grid gap-2 font-bold">3 of 4 spotted<progress class="pr-progress" max="4" value="3"></progress></label>',
  ],
  [
    'Radio group',
    '<fieldset class="grid gap-2"><legend class="font-bold mb-2">Craft session</legend><label class="pr-choice"><input type="radio" name="craft" checked value="fold">Fold a paper bird</label><label class="pr-choice"><input type="radio" name="craft" value="print">Print a leaf</label></fieldset>',
  ],
  [
    'Buttons',
    '<div class="flex items-center flex-wrap gap-3">\n  <button type="button" class="pr-button">Start</button>\n  <button type="button" class="pr-button" data-tone="blue">Save</button>\n  <button type="button" class="pr-button" data-tone="paper">Back</button>\n  <button type="button" class="pr-button" disabled>Locked</button>\n</div>',
  ],
  [
    'Labels',
    '<div class="flex items-center flex-wrap gap-2">\n  <span class="pr-chip">Gold</span>\n  <span class="pr-chip" data-tone="mint">Ready</span>\n  <span class="pr-chip" data-tone="rose">Fragile</span>\n  <span class="pr-chip" data-tone="sky">New</span>\n</div>',
  ],
  [
    'Text input',
    '<label class="flex flex-col gap-2">\n  <span class="pr-label">Player name</span>\n  <input class="pr-input" type="text" autocomplete="nickname" placeholder="Enter a nickname">\n</label>',
  ],
  [
    'Toolbox panel',
    '<div class="pr-panel flex flex-wrap items-center gap-3 justify-between">\n  <strong class="font-pr-display">Packing list</strong>\n  <span class="pr-chip" data-tone="mint">4 of 5 loaded</span>\n</div>',
  ],
  [
    'Card & heading',
    '<article class="pr-card">\n  <p class="pr-label">Friday</p>\n  <h3 class="pr-heading">Field trip</h3>\n  <p>Bring your best binoculars.</p>\n</article>',
  ],
  [
    'Banner & title',
    '<div class="pr-banner p-5 rounded-pr">\n  <h3 class="pr-display text-4xl">Show &amp; tell</h3>\n</div>',
  ],
]
if (typeof module === 'object') module.exports = patterns
