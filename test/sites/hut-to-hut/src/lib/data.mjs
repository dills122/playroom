import { height, trace, measure } from './geo.mjs'

export const FEATURES = {
  meals: 'Hot supper',
  shower: 'Hot shower',
  drying: 'Drying room',
  family: 'Family room',
  dogs: 'Dogs welcome',
  signal: 'Phone signal',
}
export const GRADES = {
  yellow: { label: 'Yellow', text: 'Valley and pasture paths. Walking shoes are enough.' },
  red: { label: 'Red', text: 'Mountain paths. Steep, sometimes loose. Boots and a head for heights.' },
  blue: { label: 'Blue', text: 'Alpine paths. Ladders, cables or old snow. Experienced parties only.' },
}
const raw = [
  ['sennel', 'Sennel Hut', 405, 75, 'North side', 46, 38, '05-22', '10-18', ['meals', 'shower', 'drying', 'family', 'dogs', 'signal'], 'Resa Imhof',
    'Cowbells, a long bench and the best first night in the range.',
    'Sennel sits on open pasture an easy morning above Varnbruck. Most trips start or finish here, so supper is loud and the drying room is generous. The cheese on the table comes from the byre next door.',
    'Fill bottles at the trough below the terrace. The upper tap is for the cattle.'],
  ['karrsee', 'Karrsee Hut', 405, 300, 'Lake basin', 38, 44, '06-12', '10-04', ['meals', 'shower', 'drying', 'family'], 'Benno Aschwald',
    'A shingled hut on the shore of a very cold green lake.',
    'The basin holds the sun until eight in July. Swim before supper if you are brave, then sit on the south wall with a blanket. Five trails meet at the door, which makes Karrsee the natural middle of a longer trip.',
    'The path along the outlet floods in June. Take the plank walk on the east shore.'],
  ['tornfluh', 'Tornfluh Bivouac', 238, 215, 'North side', 10, 18, '06-26', '09-20', [], 'No warden',
    'Ten bunks, one stove and a door that needs a shoulder.',
    'An unstaffed red box bolted to the west shoulder of the Tornfluh. Blankets, pots and firewood are provided. Everything else comes up on your back and goes down again with you.',
    'Bring gas as a spare. Wood is flown in once a year and has to last.'],
  ['weissrand', 'Weissrand Hut', 706, 140, 'Glacier side', 52, 52, '07-03', '09-19', ['meals', 'drying', 'signal'], 'Ottla Frey',
    'Copper roof, thin air and a dawn view over the ice.',
    'The highest staffed hut in the network. Rope parties leave at four, so the west dormitory is kept for walkers who would rather sleep. Water is meltwater and it is rationed on dry summers.',
    'Snow lies on the last traverse until mid July. Ask the warden before setting out.'],
  ['lindwurm', 'Lindwurm House', 905, 285, 'Glacier side', 64, 49, '05-29', '10-11', ['meals', 'shower', 'drying', 'family', 'signal'], 'Matti Brugg',
    'A former customs post with proper stairs and a piano.',
    'Four storeys of dark panelling at the head of the Ilgen valley. Lindwurm has small rooms as well as dormitories, a library of damaged paperbacks and the only bath above the tree line.',
    'The bath is one coin for ten minutes. The warden keeps the coins.'],
  ['murgel', 'Murgel Hut', 175, 420, 'South meadows', 28, 34, '06-05', '10-10', ['meals', 'family', 'dogs'], 'Ylva Dorn',
    'Marmots under the floor and pancakes at four o’clock.',
    'A low stone hut among boulders and alpenrose. Children do well here. The marmots are used to visitors but not to being fed, and Ylva will tell you so.',
    'Pack boots inside at night. Marmots like the salt.'],
  ['hohlicht', 'Hohlicht Hut', 600, 335, 'Lake basin', 34, 45, '06-19', '09-27', ['meals', 'drying', 'signal'], 'Corin Salis',
    'A bright, narrow hut on the balcony below the Varnspitz.',
    'Hohlicht hangs on a grass terrace with the whole south wall of the Varnspitz behind it. Two hundred metres of cable lead to the door from the west. From the east you can stroll.',
    'Stones fall after rain. Cross the gully before noon.'],
  ['zwerchjoch', 'Zwerchjoch Hut', 412, 190, 'North side', 24, 42, '06-26', '09-26', ['meals', 'signal'], 'Pia and Jost Renk',
    'Wind on both sides and soup all day.',
    'Built in the saddle between the Tornfluh and the Varnspitz. It is the shortest way from the north side to the lakes, and on a clear evening you can see both. Doors are roped in a storm.',
    'There is no sheltered water between here and Karrsee.'],
  ['auer', 'Auer Shelter', 890, 110, 'Glacier side', 14, 22, '06-26', '09-20', ['dogs'], 'No warden',
    'A shepherd’s shelter with a porch and a good stove.',
    'Auer was dry-stone walling and a tin roof until the volunteers got to it. Now there are fourteen bunks, a rain tank and a visitor book going back to 1931.',
    'The rain tank can run dry in August. Carry two litres a head.'],
  ['brennboden', 'Brennboden Hut', 455, 540, 'South meadows', 40, 36, '05-15', '10-25', ['meals', 'shower', 'drying', 'family', 'dogs', 'signal'], 'Hanno Vetsch',
    'Larch woods, a sauna shed and long autumn light.',
    'The lowest hut and the longest season. Come in October when the larches turn and the kitchen moves to game stew. The sauna shed is heated on Fridays and whenever it snows.',
    'Bring a towel for the sauna. Sheets are provided.'],
  ['stillwasser', 'Stillwasser Hut', 545, 440, 'Lake basin', 32, 41, '06-12', '10-04', ['meals', 'shower', 'dogs'], 'Lene Tobler',
    'Two black tarns, a boat and no road for a day.',
    'Stillwasser is the quiet one. The boat is free to use if you bail it first. Loons do not live here, whatever the visitor book says.',
    'Mosquitoes until mid July. The terrace is worse than the shore.'],
  ['kessel', 'Kesselgrat Hut', 742, 462, 'South meadows', 22, 43, '06-26', '09-27', ['meals', 'drying'], 'Aurel Stamm',
    'A ridge hut with ladders below and ibex above.',
    'You arrive at Kesselgrat by ladder from one side and by zigzags from the other. Ibex come down to the salt stone at dusk. The dormitory has portholes salvaged from a lake steamer.',
    'Shorten your poles and stow them before the ladders.'],
]
export const huts = raw.map(([id, name, x, y, area, bunks, price, open, close, features, warden, line, about, tip]) => ({
  id, name, x, y, area, bunks, price, open, close, features, warden, line, about, tip, alt: Math.round(height(x, y)),
}))
export const gates = [
  { id: 'varnbruck', name: 'Varnbruck', x: 520, y: 24, how: 'Railway station' },
  { id: 'untermoos', name: 'Untermoos', x: 300, y: 612, how: 'Bus every hour' },
  { id: 'ilgenau', name: 'Ilgenau', x: 958, y: 400, how: 'Bus every two hours' },
].map((g) => ({ ...g, alt: Math.round(height(g.x, g.y)) }))
export const places = Object.fromEntries([...huts, ...gates].map((p) => [p.id, p]))

export const trails = [
  ['varnbruck', 'sennel', 'yellow', 0.12], ['varnbruck', 'weissrand', 'red', 0.1], ['varnbruck', 'auer', 'red', -0.12],
  ['untermoos', 'murgel', 'yellow', 0.1], ['untermoos', 'brennboden', 'yellow', -0.14],
  ['ilgenau', 'lindwurm', 'yellow', 0.1], ['ilgenau', 'kessel', 'red', -0.1],
  ['sennel', 'zwerchjoch', 'red', -0.12], ['sennel', 'tornfluh', 'blue', 0.35],
  ['tornfluh', 'murgel', 'red', 0.12], ['tornfluh', 'karrsee', 'red', -0.16],
  ['zwerchjoch', 'karrsee', 'red', 0.12], ['karrsee', 'murgel', 'yellow', -0.1],
  ['karrsee', 'hohlicht', 'blue', -0.18], ['karrsee', 'stillwasser', 'yellow', 0.1],
  ['stillwasser', 'hohlicht', 'yellow', -0.14], ['stillwasser', 'brennboden', 'yellow', 0.12],
  ['murgel', 'brennboden', 'red', -0.3], ['hohlicht', 'weissrand', 'blue', 0.16],
  ['hohlicht', 'lindwurm', 'red', 0.1], ['weissrand', 'auer', 'blue', -0.14],
  ['auer', 'lindwurm', 'red', -0.12], ['lindwurm', 'kessel', 'red', -0.12],
  ['stillwasser', 'kessel', 'blue', -0.38], ['brennboden', 'kessel', 'red', -0.3],
].map(([a, b, grade, bend]) => {
  const points = trace(places[a], places[b], bend)
  return { a, b, grade, points, ...measure(points) }
})
const hours = (km, up, down) => Math.max(1, Math.round((km / 4.3 + up / 480 + down / 850) * 4) / 4)
/** Trail from one place to another, in walking direction. */
export function leg(from, to) {
  const t = trails.find((t) => (t.a === from && t.b === to) || (t.b === from && t.a === to))
  if (!t) return
  const back = t.a !== from
  const up = back ? t.down : t.up, down = back ? t.up : t.down
  return {
    from, to, grade: t.grade, km: t.km, up, down, hours: hours(t.km, up, down),
    profile: back ? [...t.profile].reverse() : t.profile, points: back ? [...t.points].reverse() : t.points,
  }
}
export const next = (id) =>
  trails.filter((t) => t.a === id || t.b === id).map((t) => leg(id, t.a === id ? t.b : t.a)).sort((a, b) => a.hours - b.hours)

// ---- dates and bunks -------------------------------------------------
export const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
export const parse = (s) => new Date(s + 'T12:00:00')
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d) }
export const today = () => iso(new Date())
export const isDate = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(parse(s)) && iso(parse(s)) === s
export const isOpen = (hut, date) => date.slice(5) >= hut.open && date.slice(5) <= hut.close
export const day = (s, long) => parse(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: long ? 'long' : 'short', ...(long && { year: 'numeric' }) })
export const season = (h) => ['open', 'close'].map((k) => parse('2026-' + h[k]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })).join(' to ')
export function hoursText(h) {
  const m = Math.round((h % 1) * 60)
  return Math.floor(h) + ' h' + (m ? ' ' + m : '')
}
export const money = (n) => n.toLocaleString('en-GB') + ' fr'
/** Bunks other people have taken. Repeatable for the same hut and date. */
export function taken(hut, date) {
  let h = 2166136261
  for (const c of hut.id + date) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13
  const busy = [5, 6].includes(parse(date).getDay()) ? 0.42 : 0
  return Math.min(hut.bunks, Math.floor(hut.bunks * (0.25 + busy + ((h >>> 0) / 4294967295) * 0.62)))
}
export const MEAL = 29
