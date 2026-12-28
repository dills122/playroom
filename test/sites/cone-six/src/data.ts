export const FAMILIES = ['Blue', 'Green', 'White', 'Brown', 'Black', 'Red'] as const
export type Family = (typeof FAMILIES)[number]
export type Surface = 'Gloss' | 'Satin' | 'Matte'
export type Kind = 'bisque' | 'cone6' | 'cone10'

export interface Glaze {
  id: string
  name: string
  family: Family
  surface: Surface
  cone: 6 | 10
  food: boolean
  /** 1 stays put, 2 softens, 3 runs. */
  movement: 1 | 2 | 3
  /** Where it is thin, its main colour, and where it pools. */
  colours: [thin: string, main: string, pool: string]
  speckle?: string
  note: string
  tip: string
  pairs: string[]
}

export const GLAZES: readonly Glaze[] = [
  { id: 'harbour', name: 'Harbour Blue', family: 'Blue', surface: 'Gloss', cone: 6, food: true, movement: 2, colours: ['#8a7f63', '#2456a8', '#122c6b'], note: 'The club favourite. A clear cobalt that goes toffee brown over any sharp edge.', tip: 'Two even coats. Leave a finger of bare clay at the foot.', pairs: ['oatmeal', 'eggshell', 'soot'] },
  { id: 'willow', name: 'Willow Wash', family: 'Blue', surface: 'Gloss', cone: 6, food: true, movement: 1, colours: ['#e9eef2', '#9fb9dc', '#5077bd'], note: 'A watery pale blue made for painting over cobalt brushwork.', tip: 'Stir every few minutes. It settles while you are looking at it.', pairs: ['eggshell', 'harbour'] },
  { id: 'nightshift', name: 'Night Shift', family: 'Blue', surface: 'Matte', cone: 6, food: false, movement: 1, colours: ['#5c6687', '#26305c', '#161c3c'], note: 'Flat, inky and a little chalky to touch. Best on things you look at, not drink from.', tip: 'Goes patchy if it is thin. Three coats, dry between each.', pairs: ['drift', 'ember'] },
  { id: 'floe', name: 'Ice Floe', family: 'Blue', surface: 'Satin', cone: 10, food: true, movement: 2, colours: ['#f0f1ea', '#b4ced6', '#6b98ad'], note: 'A reduction blue with almost no colourant in it. All of that comes from iron and patience.', tip: 'Needs thickness to turn blue. Dip for a slow count of four.', pairs: ['celadon', 'treacle'] },
  { id: 'floating', name: 'Loch Float', family: 'Blue', surface: 'Gloss', cone: 6, food: true, movement: 3, colours: ['#8b5a34', '#456f9c', '#a9c3cf'], speckle: '#d9dfd6', note: 'Mottled blue and rust that never lands the same way twice.', tip: 'It runs. Stop well above the foot and use a cookie under the pot.', pairs: ['treacle', 'harbour'] },
  { id: 'celadon', name: 'Pond Celadon', family: 'Green', surface: 'Gloss', cone: 10, food: true, movement: 2, colours: ['#e8eee0', '#a9c9ae', '#6f9f87'], note: 'Soft jade that collects in carving and shows off every line you cut.', tip: 'Carve deeper than feels right. The glaze fills in more than you expect.', pairs: ['floe', 'tenmoku'] },
  { id: 'lichen', name: 'Lichen', family: 'Green', surface: 'Matte', cone: 6, food: false, movement: 1, colours: ['#cfc79d', '#8d9a5b', '#5f6e3c'], speckle: '#e4deb6', note: 'Dry, crusty and mustard at the edges. Planters suit it beautifully.', tip: 'Brush it on thickly and unevenly.', pairs: ['drift', 'peat'] },
  { id: 'bottle', name: 'Bottle Bank', family: 'Green', surface: 'Gloss', cone: 6, food: true, movement: 2, colours: ['#7c8f4b', '#1f6b45', '#0e3f2c'], note: 'Copper green, as deep and shiny as the name suggests.', tip: 'Line mugs with Eggshell. Copper and lemon tea do not get on.', pairs: ['eggshell', 'peat'] },
  { id: 'sage', name: 'Kitchen Sage', family: 'Green', surface: 'Satin', cone: 6, food: true, movement: 1, colours: ['#d8d9c4', '#a3b295', '#7d9077'], note: 'Quiet grey green that makes a set of plates look planned.', tip: 'Very forgiving. A good first glaze.', pairs: ['oatmeal', 'eggshell'] },
  { id: 'verdigris', name: 'Verdigris', family: 'Green', surface: 'Matte', cone: 6, food: false, movement: 1, colours: ['#6d5a45', '#4f9e91', '#2f7a74'], note: 'Old roof copper. Turns almost black where it is thin.', tip: 'Decorative use only. Wear gloves while mixing.', pairs: ['soot', 'peat'] },
  { id: 'eggshell', name: 'Eggshell', family: 'White', surface: 'Satin', cone: 6, food: true, movement: 1, colours: ['#e0cdb2', '#f3efe2', '#e5e0cf'], note: 'Warm white liner that we use inside nearly everything.', tip: 'Pour in, swirl, pour out. Ten seconds at most.', pairs: ['harbour', 'bottle', 'oxblood'] },
  { id: 'oatmeal', name: 'Oatmeal', family: 'White', surface: 'Satin', cone: 6, food: true, movement: 1, colours: ['#b98f5e', '#e6dac0', '#d8c8a6'], speckle: '#8f6a43', note: 'Cream with iron specks. Breaks to golden brown on rims.', tip: 'Speckles come from the clay, so expect fewer on white stoneware.', pairs: ['harbour', 'sage', 'treacle'] },
  { id: 'snowfence', name: 'Snow Fence', family: 'White', surface: 'Gloss', cone: 6, food: true, movement: 3, colours: ['#cfd8dc', '#f7f9f8', '#dfe8ea'], note: 'Bright white that slides over other glazes and drags them down in streaks.', tip: 'Use it on the top third only and let gravity finish the job.', pairs: ['floating', 'oxblood', 'soot'] },
  { id: 'drift', name: 'Driftwood', family: 'White', surface: 'Matte', cone: 6, food: true, movement: 1, colours: ['#a59c8d', '#d9d4c8', '#c5beb0'], note: 'A bone white matte with the softness of worn timber.', tip: 'Cutlery can leave grey marks. Best kept for vases and bowls.', pairs: ['nightshift', 'lichen'] },
  { id: 'shino', name: 'Carrot Shino', family: 'White', surface: 'Satin', cone: 10, food: true, movement: 1, colours: ['#d56d2e', '#f0dcc2', '#fff3e2'], note: 'Fat white where it is thick and bright orange where it is thin.', tip: 'Glaze the day before the firing at the latest. It likes to dry slowly.', pairs: ['tenmoku'] },
  { id: 'treacle', name: 'Treacle', family: 'Brown', surface: 'Gloss', cone: 6, food: true, movement: 2, colours: ['#c98a3c', '#6d3a1c', '#381a0f'], note: 'Honey at the rim, dark toffee in the bowl. The classic teapot glaze.', tip: 'Looks grey and lifeless before firing. Trust it.', pairs: ['oatmeal', 'floating', 'snowfence'] },
  { id: 'peat', name: 'Peat', family: 'Brown', surface: 'Matte', cone: 6, food: true, movement: 1, colours: ['#a07c5d', '#5e4636', '#3b2b22'], note: 'Dry, dark and earthy. Hides fingerprints, mistakes and second thoughts.', tip: 'One coat gives milk chocolate, two gives soil.', pairs: ['lichen', 'verdigris'] },
  { id: 'caramel', name: 'Burnt Caramel', family: 'Brown', surface: 'Gloss', cone: 6, food: true, movement: 3, colours: ['#e3b15c', '#b06a26', '#6b3510'], note: 'Amber, glassy and in a hurry to reach the kiln shelf.', tip: 'Keep it on flat pieces until you know how far it travels.', pairs: ['eggshell', 'treacle'] },
  { id: 'tenmoku', name: 'Hare Tenmoku', family: 'Black', surface: 'Gloss', cone: 10, food: true, movement: 2, colours: ['#a5461c', '#2a1512', '#0f0a0c'], note: 'Black with rust streaks as fine as fur. Our oldest recipe.', tip: 'Thick at the rim, or the rust takes over.', pairs: ['celadon', 'shino'] },
  { id: 'soot', name: 'Soot', family: 'Black', surface: 'Matte', cone: 6, food: true, movement: 1, colours: ['#6c6a6b', '#2c2b2f', '#1a1a1d'], note: 'True matte black with a slight tooth to it.', tip: 'Wax the foot. It creeps into bare clay.', pairs: ['snowfence', 'harbour'] },
  { id: 'slick', name: 'Oil Slick', family: 'Black', surface: 'Satin', cone: 6, food: false, movement: 2, colours: ['#7d6a44', '#33363f', '#4b4a68'], speckle: '#9b8fb5', note: 'Black until the light catches it, then violet, brass and green.', tip: 'Fire near the front. It likes a slow cool.', pairs: ['nightshift', 'soot'] },
  { id: 'oxblood', name: 'Oxblood', family: 'Red', surface: 'Gloss', cone: 10, food: true, movement: 3, colours: ['#e9d9c9', '#8f1f24', '#4c0b17'], note: 'Copper red. It either sings or comes out liver brown, and nobody knows why.', tip: 'Ask for the middle shelf when you drop it off.', pairs: ['eggshell', 'snowfence'] },
  { id: 'ember', name: 'Ember', family: 'Red', surface: 'Satin', cone: 6, food: true, movement: 1, colours: ['#d9874f', '#b5432a', '#7b2417'], note: 'Reliable brick red from iron, with an orange glow at the edges.', tip: 'Cool and consistent. Good for sets.', pairs: ['oatmeal', 'nightshift'] },
  { id: 'rhubarb', name: 'Rhubarb', family: 'Red', surface: 'Gloss', cone: 6, food: true, movement: 2, colours: ['#f0dfd6', '#cf7f86', '#a34c62'], note: 'Chrome and tin pink that blushes darker wherever it gathers.', tip: 'Keep it away from Bottle Bank in the kiln. They swap colours.', pairs: ['eggshell', 'drift'] },
]
export const glazeById = (id: string | null | undefined) => GLAZES.find((g) => g.id === id)

export const CLAYS = [
  { id: 'white', name: 'White stoneware', raw: '#c9c4bd', fired: '#ece6da', tint: 0 },
  { id: 'speckled', name: 'Speckled buff', raw: '#b5a48e', fired: '#d9c19c', tint: 10 },
  { id: 'iron', name: 'Dark iron', raw: '#7a5546', fired: '#6e3f2d', tint: 30 },
] as const
export type ClayId = (typeof CLAYS)[number]['id']
export const clayById = (id: string) => CLAYS.find((c) => c.id === id) ?? CLAYS[0]

export const FORMS = ['Mug', 'Bowl', 'Plate', 'Vase', 'Teapot', 'Planter', 'Jar'] as const
export type Form = (typeof FORMS)[number]

export const STAGES = [
  { name: 'Made', short: 'Thrown or built, still damp', guide: 'Keep it loosely wrapped for a day, then trim the foot. Leave it uncovered until it no longer feels cold against your cheek.' },
  { name: 'Bone dry', short: 'Ready for its first firing', guide: 'Handle it by the base. Dry clay is at its most fragile now. Book it into a bisque firing.' },
  { name: 'Bisque', short: 'Fired once, ready for glaze', guide: 'Wipe off the dust with a damp sponge, wax the foot, then pick a glaze from the wall.' },
  { name: 'Glazed', short: 'Ready for its glaze firing', guide: 'Check the foot is clean. Then book the firing that matches your glaze: cone 6 or cone 10.' },
  { name: 'Finished', short: 'Out of the kiln for good', guide: 'Sand the foot, sign the shelf book and take it home. Finished pots are kept at the studio for a month.' },
] as const

export interface Pot {
  id: string
  name: string
  form: Form
  clay: ClayId
  width: number
  height: number
  stage: number
  glaze: string | null
  made: string
  note: string
}
export interface Booking {
  id: string
  firing: string
  pots: string[]
  units: number
  fee: number
  name: string
  collected: boolean
}

/** One shelf is eight spaces wide. A wider pot takes more of them. */
export const spaces = (width: number) => (width <= 10 ? 1 : width <= 18 ? 2 : width <= 28 ? 4 : 6)
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`
export const money = (n: number) => '£' + n.toFixed(2)

export const KINDS: Record<Kind, { name: string; temp: string; rate: number; needs: number; about: string }> = {
  bisque: { name: 'Bisque', temp: '1000°C', rate: 1.5, needs: 1, about: 'First firing for bone dry pots. Turns clay into something you can glaze.' },
  cone6: { name: 'Cone 6 glaze', temp: '1222°C', rate: 2.5, needs: 3, about: 'Electric glaze firing. Most of the glaze wall belongs here.' },
  cone10: { name: 'Cone 10 glaze', temp: '1285°C', rate: 3.5, needs: 3, about: 'Gas reduction firing for celadon, tenmoku, shino and copper red.' },
}

/* Dates are plain local days, so nobody's firing moves when the clocks change. */
const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const day = (s: string) => {
  const [y = 2026, m = 1, d = 1] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const today = () => iso(new Date())
export const longDate = (s: string) => day(s).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
export const shortDate = (s: string) => day(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

export function hash(text: string) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  // Mix once more so neighbouring dates land far apart.
  h ^= h >>> 15
  h = Math.imul(h, 2246822519)
  return (h ^ (h >>> 13)) >>> 0
}

export interface Firing { id: string; kind: Kind; date: string }
export function firing(id: string): Firing | undefined {
  const m = /^(bisque|cone6|cone10)-(\d{4}-\d{2}-\d{2})$/.exec(id)
  if (!m) return
  const kind = m[1] as Kind, date = m[2]!
  return iso(day(date)) === date && kindOn(day(date)) === kind ? { id, kind, date } : undefined
}
function kindOn(d: Date): Kind | undefined {
  const week = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 6048e5)
  return ({ 2: 'bisque', 4: 'cone6', 6: week % 2 ? 'cone10' : 'bisque' } as Record<number, Kind>)[d.getDay()]
}
/** The next four weeks of firings, starting tomorrow. */
export function upcoming(): Firing[] {
  const now = new Date()
  return Array.from({ length: 28 }, (_, i) => addDays(now, i + 1)).flatMap((d) => {
    const kind = kindOn(d)
    return kind ? [{ id: `${kind}-${iso(d)}`, kind, date: iso(d) }] : []
  })
}
export function lastBisque() {
  const now = new Date()
  for (let i = 1; ; i++) {
    const d = addDays(now, -i)
    if (kindOn(d) === 'bisque') return `bisque-${iso(d)}`
  }
}
/** The kiln cools overnight. Pots can be collected the morning after. */
export const unloaded = (f: Firing) => today() > f.date

/* Shelf packing. Other members' pots go in first and stay where they are. */
export const SHELVES = 3
export const PER_SHELF = 8
export interface Placed<T> { item: T; shelf: number; at: number; units: number }
export function pack<T>(rows: number[], items: { item: T; units: number }[]) {
  const used = [...rows]
  const placed: Placed<T>[] = []
  const left: T[] = []
  for (const { item, units } of [...items].sort((a, b) => b.units - a.units)) {
    const shelf = used.findIndex((n) => n + units <= PER_SHELF)
    if (shelf < 0) left.push(item)
    else {
      placed.push({ item, shelf, at: used[shelf]!, units })
      used[shelf]! += units
    }
  }
  return { placed, left, used }
}
export interface Neighbour { form: Form; shade: number }
export function neighbours(id: string) {
  const h = hash(id)
  const target = h % 6 === 0 ? 24 : 6 + (h % 14)
  const items: { item: Neighbour; units: number }[] = []
  for (let i = 0, sum = 0; sum < target; i++) {
    const r = hash(id + i)
    const units = Math.min([1, 2, 2, 4, 1, 2][r % 6]!, target - sum)
    const size = units === 3 ? 2 : units
    items.push({ item: { form: FORMS[(r >>> 8) % FORMS.length]!, shade: (r >>> 16) % 3 }, units: size })
    sum += size
  }
  return pack(Array(SHELVES).fill(0) as number[], items)
}
