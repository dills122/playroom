// Board positions, in percent. The stylesheet reserves the same ratios at the same breakpoints.
const phone = { kind: 'free', ratio: 55, links: { shed: [25, 12.5], ling: [75, 17], bell: [25, 37.5], bilberry: [75, 42], gorse: [25, 62.5], bracken: [75, 67], curlew: [30, 88] } }
const mid = { kind: 'free', ratio: 94, links: { shed: [16, 17], ling: [48, 24], bell: [82, 17], bilberry: [74, 52], gorse: [28, 51], bracken: [40, 83], curlew: [82, 85] } }
const wide = { kind: 'free', ratio: 182, links: { shed: [10, 36], ling: [25, 74], bell: [40, 38], bilberry: [53, 78], gorse: [66, 37], bracken: [79, 78], curlew: [91, 34] } }
export const MOOR = {
  gap: 2, budget: 16, threshold: 0, wide,
  variants: [{ name: 'phone', maxWidth: 479, layout: phone }, { name: 'mid', minWidth: 480, maxWidth: 799, layout: mid }],
}
