// One shallow curve for the TV buttons and the interior pages' plain links.
// Playroom samples the path, measures tilted boxes and owns the in-flow fallback.
const portraits = document.querySelector('pr-direction')
const cast = {
  kind: 'trail',
  curve: [[10, 49], [36, 57], [64, 43], [90, 51]],
  links: {
    'jet-cat': { tilt: -7 }, 'bit-patrol': { tilt: 4 }, 'boo-crew': { tilt: -5 },
    'reef-riff': { tilt: 5 }, 'planet-p': { tilt: -6 }
  }
}
portraits.options = {
  gap: 0, budget: 3, threshold: 300,
  wide: { ...cast, ratio: 511 },
  phone: { ...cast, ratio: 465 }
}
