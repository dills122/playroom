// Every station, person, band and song here is made up.
export const GENRES = ['Soul', 'Folk', 'Electronic', 'Punk', 'Jazz', 'Reggae', 'Classical', 'Speech']
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const daily = DAYS
const weekdays = DAYS.slice(0, 5)

const t = (id, title, artist, secs, genre, year) => ({ id, title, artist, secs, genre, year })
export const TRACKS = [
  t('kettle', 'Kettle on the Ledge', 'Dora Finch & the Lodgers', 201, 'Soul', 1971),
  t('paper-moon-tax', 'Tax on Moonlight', 'The Velvet Ushers', 244, 'Soul', 1974),
  t('second-coat', 'Second Coat of Paint', 'Marlon Oakes', 187, 'Soul', 1968),
  t('half-a-loaf', 'Half a Loaf Is Plenty', 'Dora Finch & the Lodgers', 226, 'Soul', 1972),
  t('stairwell', 'Stairwell Serenade', 'Corinne Abbey', 259, 'Soul', 2019),
  t('hedge-school', 'Hedge School', 'Wren Hallam', 232, 'Folk', 2008),
  t('ferryman', 'The Ferryman Wants Changing', 'Low Tide Choir', 301, 'Folk', 1979),
  t('nettle-soup', 'Nettle Soup', 'The Bramble Twins', 176, 'Folk', 2015),
  t('long-field', 'Long Field Home', 'Wren Hallam', 254, 'Folk', 2011),
  t('coal-barge', 'Coal Barge Lullaby', 'Low Tide Choir', 218, 'Folk', 1981),
  t('substation', 'Substation', 'Ohm Street', 342, 'Electronic', 1998),
  t('night-bus', 'Night Bus, Upper Deck', 'Sodium', 377, 'Electronic', 2006),
  t('dial-tone', 'Dial Tone Romance', 'Ohm Street', 288, 'Electronic', 2001),
  t('lamplighter', 'Lamplighter', 'Petra Voss', 316, 'Electronic', 2021),
  t('wet-tarmac', 'Wet Tarmac', 'Sodium', 351, 'Electronic', 2009),
  t('bin-day', 'Bin Day', 'The Overdrafts', 118, 'Punk', 1979),
  t('no-refunds', 'No Refunds', 'Sister Crowbar', 134, 'Punk', 2017),
  t('bus-replacement', 'Replacement Service', 'The Overdrafts', 142, 'Punk', 1980),
  t('beige', 'Everything Is Beige', 'Clipboard Riot', 109, 'Punk', 2022),
  t('blue-hour', 'Blue Hour at the Canteen', 'Teddy Marsh Quintet', 392, 'Jazz', 1961),
  t('brass-tacks', 'Brass Tacks', 'Ines Calloway', 287, 'Jazz', 1964),
  t('third-floor', 'Third Floor, No Lift', 'Teddy Marsh Quintet', 334, 'Jazz', 1963),
  t('pigeon-post', 'Pigeon Post', 'The Annexe Trio', 263, 'Jazz', 2018),
  t('slow-harbour', 'Slow Harbour', 'Prince Alder', 239, 'Reggae', 1976),
  t('sunday-iron', 'Sunday Ironing', 'The Quayside Regulars', 222, 'Reggae', 1978),
  t('copper-kettle-dub', 'Copper Pipe Dub', 'Prince Alder', 305, 'Reggae', 1977),
  t('good-shoes', 'Good Shoes, Bad Weather', 'Lorna Pike', 214, 'Reggae', 1982),
  t('suite-for-gulls', 'Suite for Gulls: Morning', 'Wharf Street Ensemble', 418, 'Classical', 1994),
  t('small-waltz', 'Small Waltz for a Large Room', 'Edith Rowntree-Vale', 247, 'Classical', 1922),
  t('lock-gate', 'Lock Gate Nocturne', 'Edith Rowntree-Vale', 362, 'Classical', 1926),
]
export const trackByName = (title, artist) =>
  TRACKS.find((x) => x.title.toLowerCase() === title.trim().toLowerCase() &&
    (!artist || x.artist.toLowerCase() === artist.trim().toLowerCase()))

const s = (id, name, host, genre, days, start, hours, blurb, about, playlist, colour) =>
  ({ id, name, host, genre, days, start, hours, blurb, about, playlist, colour })
export const SHOWS = [
  s('clocking-off', 'Clocking Off', 'Bev Tranter', 'Soul', daily, 19, 1, 'Southern soul and kitchen-table chat for the walk home.', 'Bev drove the number 14 bus for twenty-six years and picked her records for how they sounded over a diesel engine. She still does. Expect one song she cannot explain and one phone call from her sister.', ['kettle', 'second-coat', 'half-a-loaf', 'paper-moon-tax', 'stairwell'], '#e2321f'),
  s('low-tide', 'Low Tide', 'Wilf Garrick', 'Folk', daily, 20, 1, 'Songs from the river, the rope works and the back bar.', 'Wilf records singers where they work, so you will hear gulls, kettles and the odd forklift. Requests are welcome for anything you half remember from a grandparent.', ['hedge-school', 'ferryman', 'nettle-soup', 'long-field', 'coal-barge'], '#1b7f8c'),
  s('substation-hour', 'The Substation Hour', 'Petra Voss', 'Electronic', daily, 21, 1, 'Machine music with the lights off.', 'Petra builds half of her own instruments out of decommissioned switchgear. The hour runs as one long mix, with a break in the middle for the shipping news from the canal.', ['substation', 'night-bus', 'dial-tone', 'lamplighter', 'wet-tarmac'], '#5b4b9a'),
  s('last-orders', 'Last Orders', 'Desmond Achike', 'Jazz', daily, 22, 1, 'Slow jazz until the caretaker wants his keys.', 'Desmond plays full sides where he can and talks as little as possible. The caretaker, Mr Lomax, gets the last record of the night and has never once explained his choice.', ['blue-hour', 'brass-tacks', 'third-floor', 'pigeon-post'], '#c98a12'),
  s('morning-shift', 'The Morning Shift', 'Ade & Colleen', 'Speech', weekdays, 6, 3, 'Traffic on four roads, weather out of one window.', 'Colleen reads the headlines and Ade argues with them. The bridge report comes from whoever is stuck at the bridge.', ['kettle', 'sunday-iron', 'nettle-soup'], '#e0b100'),
  s('spare-parts', 'Spare Parts', 'Jo Pellow', 'Speech', ['Tue', 'Thu'], 10, 1, 'Listeners describe a noise. Jo names the broken part.', 'Washing machines, bicycles, one memorable church organ. Jo has fixed most things in the postcode and is honest about the rest.', ['second-coat', 'brass-tacks'], '#3c7a3a'),
  s('bin-day', 'Bin Day', 'Sister Crowbar', 'Punk', ['Wed', 'Sat'], 17, 1, 'Forty songs in sixty minutes. Nobody is allowed a solo.', 'A strict two-minute limit is enforced with a bicycle horn. Send demos on any format that fits through the letterbox.', ['bin-day', 'no-refunds', 'bus-replacement', 'beige'], '#d1246c'),
  s('sunday-ironing', 'Sunday Ironing', 'Lorna Pike', 'Reggae', ['Sun'], 11, 2, 'Lovers rock and steam. Shirts optional.', 'Lorna sings on half of these records and has stories about the other half. Runs exactly as long as a basket of ironing.', ['slow-harbour', 'sunday-iron', 'copper-kettle-dub', 'good-shoes'], '#2f8f4e'),
  s('large-room', 'Small Waltz, Large Room', 'Hugh Penhallow', 'Classical', ['Sun', 'Wed'], 14, 2, 'Chamber music recorded in the old turbine hall.', 'The hall has an eleven second echo, so Hugh chooses pieces that enjoy it. Recorded with the doors open whenever it is warm.', ['suite-for-gulls', 'small-waltz', 'lock-gate'], '#7a5230'),
  s('allotment-line', 'Marrow Hotline', 'Pru Ogundele', 'Speech', ['Sat'], 9, 1, 'Growing advice, plus the feud about the shared hose.', 'Pru answers three questions a week and publishes corrections. The hose dispute entered its fourth year in spring.', ['nettle-soup', 'long-field'], '#6a8f1f'),
  s('brass-tacks', 'Brass Tacks', 'Ines Calloway Jr', 'Jazz', ['Fri'], 16, 2, 'Big bands, small bands and the bands that split up.', 'Ines inherited her mother’s collection and is playing it in shelf order. She is currently on shelf nine of forty.', ['brass-tacks', 'blue-hour', 'pigeon-post'], '#b5541c'),
  s('night-bus', 'Night Bus', 'DJ Sodium', 'Electronic', ['Fri', 'Sat'], 23, 3, 'The whole route from depot to depot, no talking.', 'Each show follows a real night bus timetable, with records matched to the stops. Ring in if you are on board.', ['night-bus', 'wet-tarmac', 'dial-tone', 'substation'], '#2a5caa'),
  s('school-gate', 'School Gate', 'Year 6, Tallow Primary', 'Speech', ['Mon'], 15, 1, 'Eleven-year-olds interview the council.', 'The questions are better than ours. Recorded in one take at the end of the school day, with a teacher on the fader.', ['beige', 'good-shoes'], '#0f8f8a'),
  s('rope-works', 'The Rope Works Sessions', 'Wilf Garrick', 'Folk', ['Thu'], 13, 2, 'Live singers, one microphone, no second takes.', 'A longer cousin to Low Tide. Three acts each week share one microphone and a plate of sandwiches.', ['ferryman', 'coal-barge', 'hedge-school'], '#8a3f2a'),
  s('second-hand', 'Second Hand', 'Marlon Oakes', 'Soul', ['Mon', 'Thu'], 12, 1, 'Every record cost under two pounds.', 'Marlon visits one charity shop a week and plays whatever he finds, scratches included. Prices are read out on air.', ['second-coat', 'paper-moon-tax', 'half-a-loaf'], '#a02c48'),
  s('polling-station', 'Any Other Business', 'Gita Farrow', 'Speech', ['Wed'], 11, 1, 'Council minutes, read with feeling.', 'Gita attends every public meeting in the ward so you do not have to. Planning applications are set to light music.', ['small-waltz', 'third-floor'], '#4d5a63'),
]
export const showById = (id) => SHOWS.find((x) => x.id === id)

export const HOURS = [
  { key: 'h19', start: 19, label: '7pm', show: 'clocking-off' },
  { key: 'h20', start: 20, label: '8pm', show: 'low-tide' },
  { key: 'h21', start: 21, label: '9pm', show: 'substation-hour' },
  { key: 'h22', start: 22, label: '10pm', show: 'last-orders' },
]
export const KINDS = { song: 'Song', talk: 'Talk', news: 'News', jingle: 'Jingle' }

let n = 0
const talk = (title, mins, kind = 'talk') => ({ id: 'seed' + ++n, kind, title, artist: '', secs: Math.round(mins * 60) })
const song = (id, requestId) => {
  const x = TRACKS.find((y) => y.id === id)
  return { id: 'seed' + ++n, kind: 'song', title: x.title, artist: x.artist, secs: x.secs, ...(requestId && { requestId }) }
}
export const DESK_SEED = {
  h19: [talk('Station ident', 0.5, 'jingle'), talk('Headlines and the bridge', 4, 'news'), song('kettle'), song('paper-moon-tax', 'r1'), talk('Bev on lost umbrellas', 6), song('second-coat'), song('stairwell'), talk('Phone call from Maureen', 9), song('half-a-loaf'), talk('What’s on at the Wharf Hall', 7.5), song('good-shoes'), talk('Handover to Wilf', 2)],
  h20: [talk('Headlines', 3, 'news'), song('hedge-school'), talk('Singer in the studio: Agnes Moor', 14), song('ferryman'), talk('Rope works recording, 1983', 8), song('nettle-soup'), song('coal-barge')],
  h21: [talk('Substation hum', 1, 'jingle'), song('substation'), song('dial-tone'), song('lamplighter'), talk('Canal shipping news', 5, 'news'), song('night-bus'), song('wet-tarmac'), talk('Listening in the dark', 11)],
  h22: [talk('Good evening from Desmond', 2), song('blue-hour'), song('brass-tacks'), song('third-floor'), talk('Letter from a night porter', 7), song('pigeon-post'), talk('Mr Lomax chooses', 6)],
  played: [], live: false, note: 'Agnes needs the high stool and a glass of water, no ice.', last: null,
}
const r = (id, name, song_, artist, hour, message) => ({ id, name, song: song_, artist, hour, message })
export const REQUEST_SEED = {
  requests: [
    r('r1', 'Oonagh, Lock Cottages', 'Tax on Moonlight', 'The Velvet Ushers', 'h19', 'For my dad, who is up a ladder.'),
    r('r2', 'Kit at the chandlery', 'Long Field Home', 'Wren Hallam', 'h20', 'Closing up now. Loud please.'),
    r('r3', 'Table 6, Wharf Hall', 'Slow Harbour', 'Prince Alder', 'any', 'It is Winston’s seventieth and he does not know we have rung.'),
    r('r4', 'Mags', 'Small Waltz for a Large Room', 'Edith Rowntree-Vale', 'h22', ''),
    r('r5', 'Priya on nights', 'Replacement Service', 'The Overdrafts', 'h21', 'I know it does not fit. Please try.'),
  ],
  declined: ['r5'],
}
