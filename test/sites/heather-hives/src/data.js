export const HIVES = [
  { id: 'ling', name: 'Ling', place: 'By the top gate', keeper: 'Marn Oldroyd', paint: '#8a9fc9', boxes: 3, year: 'White dot, second season' },
  { id: 'bell', name: 'Bell', place: 'South wall, out of the wind', keeper: 'Tansy Creed', paint: '#e58fa9', boxes: 4, year: 'Yellow dot, first season' },
  { id: 'bilberry', name: 'Bilberry', place: 'Down in the hollow', keeper: 'Idris Vane', paint: '#6f5aa8', boxes: 2, year: 'Unmarked, caught as a swarm' },
  { id: 'gorse', name: 'Gorse', place: 'Old quarry shelf', keeper: 'Tansy Creed', paint: '#f2c94c', boxes: 3, year: 'Blue dot, third season' },
  { id: 'bracken', name: 'Bracken', place: 'Beside the beck', keeper: 'Wren Achebe', paint: '#c9764a', boxes: 2, year: 'White dot, second season' },
  { id: 'curlew', name: 'Curlew', place: 'Highest stand on the moor', keeper: 'Idris Vane', paint: '#8fb18a', boxes: 3, year: 'Yellow dot, first season' },
]
export const hiveBy = (id) => HIVES.find((h) => h.id === id)
export const KINDS = { check: 'Check', space: 'Make room', health: 'Health', feed: 'Feed', kit: 'Kit' }
export const FRAME_KINDS = { brood: 'Brood', honey: 'Honey', pollen: 'Pollen', empty: 'Empty' }
export const WEATHER = { sun: 'Sunny', cloud: 'Overcast', breeze: 'Breezy', rain: 'Rain' }
export const QUEEN = { seen: 'Saw her', eggs: 'Eggs, but no queen seen', none: 'Neither queen nor eggs' }
export const TEMPER = ['', 'Asleep on the job', 'Easy company', 'A bit lively', 'Following me about', 'Chased me to the wall']

export const SIGNS = [
  { id: 'eggs', name: 'Eggs standing up', where: 'Comb', mood: 'Good', look: 'A single white grain at the bottom of each cell, like a tiny grain of rice.', means: 'The queen was here within the last three days. You do not need to find her.', next: 'Close up sooner. Less disturbance is a kindness.' },
  { id: 'larvae', name: 'Pearly larvae', where: 'Comb', mood: 'Good', look: 'Fat white commas curled in a pool of food, wet and shiny.', means: 'Nurses are feeding well and there is enough coming in.', next: 'Nothing to do.' },
  { id: 'capped', name: 'Flat, biscuit caps', where: 'Comb', mood: 'Good', look: 'A solid slab of dry, slightly domed tan lids with few gaps.', means: 'Healthy worker brood. A new shift arrives in about twelve days.', next: 'Count the frames and think about space.' },
  { id: 'drones', name: 'Bullet-shaped caps', where: 'Comb', mood: 'Watch', look: 'Tall domes along the bottom edge, bigger than worker caps.', means: 'Drone brood. A strip is normal. A whole frame of it in worker cells suggests a failing queen.', next: 'Look for eggs. Note it and compare next time.' },
  { id: 'stores', name: 'Wax-white honey', where: 'Comb', mood: 'Good', look: 'Flat white lids across the top of the frame. Nothing drips when you tip it.', means: 'Ripe honey. It will keep.', next: 'Leave at least two full frames in the brood box.' },
  { id: 'queen', name: 'The queen', where: 'Comb', mood: 'Good', look: 'Longer than the rest with short wings, and a ring of bees facing her.', means: 'You found her. Put that frame back first and gently.', next: 'Check the dot colour against the hive card.' },
  { id: 'cups', name: 'Queen cells', where: 'Comb', mood: 'Act', look: 'Dimpled cells like peanuts, hanging from the face or lower edge.', means: 'They are raising a new queen and may swarm within the week.', next: 'Split the colony within a day. Ask for a second pair of hands.' },
  { id: 'chalkbrood', name: 'Chalk mummies', where: 'Comb', mood: 'Watch', look: 'Hard white or grey pellets that rattle in the cell and turn up on the doorstep.', means: 'Chalkbrood, a fungus that likes cold, damp boxes.', next: 'Improve the airflow and retire the oldest combs.' },
  { id: 'foulbrood', name: 'Sunken, greasy caps', where: 'Comb', mood: 'Act', look: 'Dark lids that have dropped inward, some with ragged holes. An unpleasant smell.', means: 'It may be foulbrood. This is a disease you must report.', next: 'Close the hive, move nothing, scrub your kit and call the bee inspector today.' },
  { id: 'varroa', name: 'Red-brown mites', where: 'Bees', mood: 'Watch', look: 'Shiny ovals, wider than long, on a bee’s back or on the floor tray.', means: 'Every colony has some. The number matters.', next: 'Count the tray. More than 10 a day needs treatment.' },
  { id: 'moth', name: 'Silk tunnels', where: 'Kit', mood: 'Watch', look: 'White webbing across empty comb with pale grubs underneath.', means: 'Wax moth. Strong colonies clear it up. Stored comb cannot.', next: 'Freeze stored frames for two days.' },
  { id: 'pollen', name: 'Loaded legs', where: 'Entrance', mood: 'Good', look: 'Bright pellets on the back legs of bees coming home.', means: 'There is brood to feed, so the queen is probably laying.', next: 'If you see plenty, you may not need to open the hive today.' },
  { id: 'fanning', name: 'Fanning at the door', where: 'Entrance', mood: 'Good', look: 'A row of bees, heads down, wings a blur.', means: 'They are cooling the hive and drying nectar.', next: 'Check there is a clear entrance and room above.' },
  { id: 'wasps', name: 'Wasps at the door', where: 'Entrance', mood: 'Watch', look: 'Smooth yellow raiders dodging the guards, or bees wrestling on the board.', means: 'Someone is after the stores.', next: 'Narrow the entrance to a finger’s width.' },
  { id: 'dead', name: 'Bees on the doorstep', where: 'Entrance', mood: 'Watch', look: 'A scatter of still bees below the board.', means: 'A few are housekeeping. A heap can mean poisoning or hunger.', next: 'Count them. Look again tomorrow.' },
  { id: 'damp', name: 'Damp and mould', where: 'Kit', mood: 'Watch', look: 'Drips under the roof, green patches on the outer frames.', means: 'Not enough air is moving through.', next: 'Tip the hive slightly forward and lift the crown board a match’s width.' },
]
export const signBy = (id) => SIGNS.find((s) => s.id === id)

export const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10)
export const day = (n = 0, from) => { const d = from ? new Date(from + 'T12:00') : new Date(); d.setDate(d.getDate() + n); return iso(d) }
export const nice = (s) => new Date(s + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
export function due(s) {
  const n = Math.round((new Date(s + 'T12:00') - new Date(day() + 'T12:00')) / 864e5)
  return n < 0 ? `${-n} ${n === -1 ? 'day' : 'days'} late` : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : nice(s)
}

const F = (t) => [...t].map((c) => ({ b: 'brood', h: 'honey', p: 'pollen', e: 'empty' })[c])
export const tally = (frames) => Object.fromEntries(Object.keys(FRAME_KINDS).map((k) => [k, frames.filter((f) => f === k).length]))

// The club's rules of thumb. An inspection goes in, a list of jobs comes out.
export function judge(r) {
  const n = tally(r.frames), has = (s) => r.signs.includes(s), jobs = []
  const add = (kind, title, days, sign) => jobs.push({ kind, title, due: day(days, r.date), sign: sign || '' })
  if (has('foulbrood')) add('health', 'Keep closed and call the bee inspector', 0, 'foulbrood')
  if (has('cups')) add('space', 'Split the colony before it swarms', 1, 'cups')
  if (r.queen === 'none') add('check', 'Look again for eggs', 7, 'eggs')
  if (r.mites > 10) add('health', `Treat for mites (${r.mites} on the tray)`, 3, 'varroa')
  if (n.brood >= 7) add('space', 'Add a super, the brood box is full', 3, 'capped')
  if (n.honey < 2) add('feed', 'Feed syrup, stores are low', 1, 'stores')
  if (has('wasps')) add('kit', 'Narrow the entrance', 0, 'wasps')
  if (has('chalkbrood')) add('health', 'Swap out the oldest combs', 14, 'chalkbrood')
  if (has('damp')) add('kit', 'Tip the hive forward and vent the roof', 4, 'damp')
  if (has('dead')) add('check', 'Count the doorstep again', 1, 'dead')
  return jobs
}

export function seed() {
  const rows = [
    ['i1', 'ling', -3, 'sun', 'seen', 'pbbbbbhhhe', 1, 4, ['pollen', 'eggs'], 'Lovely calm half hour. She is on frame four.', 'Marn Oldroyd'],
    ['i2', 'ling', -13, 'cloud', 'eggs', 'pbbbbhhhee', 2, 3, ['pollen'], '', 'Marn Oldroyd'],
    ['i3', 'bell', -2, 'sun', 'seen', 'hhbbbbbbbp', 2, 6, ['cups', 'fanning'], 'Three queen cells on frame six. Need someone to hold frames.', 'Tansy Creed'],
    ['i4', 'bell', -12, 'breeze', 'seen', 'hhbbbbbppe', 2, 5, ['pollen'], '', 'Wren Achebe'],
    ['i5', 'bilberry', -5, 'cloud', 'none', 'hhbbpeeeee', 4, 8, [], 'Quiet box. Could be between queens.', 'Idris Vane'],
    ['i6', 'gorse', -4, 'breeze', 'eggs', 'hhhbbbbpee', 3, 14, ['varroa'], 'Tray was in for one day exactly.', 'Tansy Creed'],
    ['i7', 'gorse', -15, 'sun', 'seen', 'hhhbbbppee', 2, 7, [], '', 'Tansy Creed'],
    ['i8', 'bracken', -6, 'sun', 'seen', 'hhpbbbbbee', 1, 2, ['pollen', 'fanning'], 'Gentlest bees on the moor.', 'Wren Achebe'],
    ['i9', 'curlew', -1, 'cloud', 'eggs', 'hhbbbbpeee', 3, 5, ['damp'], 'Drips under the crown board.', 'Idris Vane'],
  ]
  const inspections = rows.map(([id, hive, d, weather, queen, f, temper, mites, signs, notes, by]) => ({ id, hive, date: day(d), weather, queen, frames: F(f), temper, mites, signs, notes, by }))
  const latest = inspections.filter((r, i) => inspections.findIndex((x) => x.hive === r.hive) === i)
  const jobs = latest.flatMap((r) => judge(r).map((j, i) => ({ id: `j-${r.id}-${i}`, hive: r.hive, ...j, done: '', from: r.id })))
  jobs.push(
    { id: 'j-a', hive: 'curlew', kind: 'kit', title: 'Tie the roof down before the wind', due: day(2), done: '', from: '', sign: '' },
    { id: 'j-b', hive: 'ling', kind: 'kit', title: 'Return the borrowed smoker', due: day(5), done: '', from: '', sign: '' },
    { id: 'j-c', hive: 'bracken', kind: 'kit', title: 'Clear nettles from the path', due: day(-4), done: day(-4), from: '', sign: '' },
    { id: 'j-d', hive: 'bell', kind: 'space', title: 'Bring two empty supers up the hill', due: day(-1), done: '', from: '', sign: '' },
  )
  return {
    inspections, jobs,
    harvests: [
      { id: 'h1', hive: 'bell', date: day(-20), kind: 'Heather', kg: 14.5 },
      { id: 'h2', hive: 'ling', date: day(-20), kind: 'Heather', kg: 11 },
      { id: 'h3', hive: 'gorse', date: day(-48), kind: 'Blossom', kg: 9.2 },
      { id: 'h4', hive: 'bracken', date: day(-47), kind: 'Blossom', kg: 6.8 },
    ],
    bookings: [{ id: 'b1', date: day(1), slot: 'Morning', name: 'Tansy Creed', mine: false }, { id: 'b2', date: day(3), slot: 'Evening', name: 'Idris Vane', mine: false }, { id: 'b3', date: day(4), slot: 'Afternoon', name: 'Wren Achebe', mine: false }],
    pins: ['foulbrood', 'cups'],
    label: { hive: 'bell', words: 'Slow honey from a high place', size: 340, finish: 'plain' },
    me: '',
  }
}
