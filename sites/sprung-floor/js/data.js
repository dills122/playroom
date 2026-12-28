// Everything the hall knows: dances, their basic figures, and the weekly timetable.
window.Floor = (() => {
  // Each step: foot, landing spot on a 100 x 110 floor, what the foot does, how long it takes.
  // Drawn for the leader, facing up the page. The follower's half is mirrored from it.
  const dances = {
    waltz: { name: 'Waltz', figure: 'Box step', time: '3/4', bpm: 88, beats: 1,
      mood: 'Slow turns and long breaths. The one everyone thinks they know.',
      start: { L: [40, 74], R: [55, 74] },
      steps: [['L', 40, 36, 'forward', 1], ['R', 76, 36, 'side', 1], ['L', 61, 36, 'close', 1],
              ['R', 76, 74, 'back', 1], ['L', 40, 74, 'side', 1], ['R', 55, 74, 'close', 1]] },
    foxtrot: { name: 'Foxtrot', figure: 'Forward basic', time: '4/4', bpm: 120, beats: 2,
      mood: 'Strolling in time. The most useful dance at any wedding.',
      start: { L: [48, 92], R: [63, 92] },
      steps: [['L', 48, 62, 'forward', 2], ['R', 63, 32, 'forward', 2], ['L', 25, 32, 'side', 1], ['R', 40, 32, 'close', 1]] },
    tango: { name: 'Tango', figure: 'Five-step basic', time: '4/4', bpm: 116, beats: 2,
      mood: 'Low knees, quiet shoulders and a very deliberate stop.',
      start: { L: [30, 94], R: [45, 94] },
      steps: [['L', 30, 70, 'forward', 2], ['R', 45, 50, 'forward', 2], ['L', 30, 26, 'forward', 1],
              ['R', 74, 26, 'side', 1], ['L', 59, 26, 'touch', 2]] },
    rumba: { name: 'Rumba', figure: 'Slow box', time: '4/4', bpm: 104, beats: 2,
      mood: 'Unhurried. The hips arrive after the foot does.',
      start: { L: [58, 74], R: [73, 74] },
      steps: [['L', 24, 74, 'side', 1], ['R', 39, 74, 'close', 1], ['L', 24, 36, 'forward', 2],
              ['R', 73, 36, 'side', 1], ['L', 58, 36, 'close', 1], ['R', 73, 74, 'back', 2]] },
    chacha: { name: 'Cha-cha', figure: 'Side basic', time: '4/4', bpm: 112, beats: 1,
      mood: 'A rumba that has had two coffees.',
      start: { L: [66, 74], R: [82, 74] },
      steps: [['L', 66, 36, 'forward', 1], ['R', 82, 74, 'place', 1], ['L', 50, 74, 'side', .5],
              ['R', 64, 74, 'close', .5], ['L', 22, 74, 'side', 1]] },
    merengue: { name: 'Merengue', figure: 'Side march', time: '2/4', bpm: 124, beats: 1,
      mood: 'If you can walk to a drum, you can merengue by nine o’clock.',
      start: { L: [73, 82], R: [88, 82] },
      steps: [['L', 44, 58, 'side', 1], ['R', 59, 58, 'close', 1], ['L', 14, 34, 'side', 1], ['R', 29, 34, 'close', 1]] },
  }

  const nights = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const row = (id, name, dance, day, start, mins, room, teacher, level, price, size, solo, blurb, learn, bring) =>
    ({ id, name, dance, danceName: dances[dance].name, day, night: nights[day], start, mins, room, teacher, level, price, size,
       solo: solo ? 'yes' : 'no', blurb, learn, bring })

  const classes = [
    row('first-waltz', 'Waltz from Nothing', 'waltz', 1, '18:30', 60, 'Main floor', 'Odile Marrable', 'Beginner', 8, 24, true,
      'Six counts, one square, no spinning until everyone asks for it. We rotate partners every ten minutes so nobody is left holding the coats.',
      ['The box step, both halves', 'How to hold and be held', 'A quarter turn that gets you out of corners'], 'Any shoe that stays on and slides a little.'),
    row('turning-waltz', 'The Turning Waltz', 'waltz', 3, '20:00', 75, 'Main floor', 'Odile Marrable', 'Intermediate', 10, 20, false,
      'For people whose box step no longer needs counting out loud. We travel the long side of the room and come back again.',
      ['Natural and reverse turns', 'Changing direction without apologising', 'Sway, and when to leave it out'], 'Leather soles if you have them.'),
    row('wedding-waltz', 'Two Left Feet: Wedding Waltz', 'waltz', 6, '10:30', 90, 'Mirror room', 'Bram Oakhanger', 'Beginner', 14, 12, false,
      'Bring the person and the song. You will leave with ninety seconds of waltz that looks deliberate.',
      ['A first-dance entrance', 'Four safe figures', 'A finish the photographer can catch'], 'Your song on a phone, and the shoes you will wear.'),
    row('strolling-foxtrot', 'Strolling Foxtrot', 'foxtrot', 2, '18:30', 60, 'Main floor', 'Bram Oakhanger', 'Beginner', 8, 24, true,
      'Slow, slow, quick-quick. If you walked here, you have already done most of it.',
      ['The forward basic', 'Fitting the steps to real songs', 'Steering in traffic'], 'Comfortable flat shoes.'),
    row('big-band-foxtrot', 'Big Band Foxtrot', 'foxtrot', 5, '20:15', 75, 'Main floor', 'Dorrie Flint', 'Intermediate', 10, 22, true,
      'Brisker records, longer strides and a corner step for a crowded Friday floor.',
      ['Promenade walks', 'The corner step', 'Dancing the gaps in the music'], 'Water. The brass section does not slow down.'),
    row('lunch-foxtrot', 'Lunch Hour Foxtrot', 'foxtrot', 4, '12:15', 45, 'Balcony', 'Bram Oakhanger', 'Beginner', 5, 14, true,
      'Forty-five minutes, tea included, back at your desk by one with better posture.',
      ['The forward basic', 'A side step for tight spaces'], 'Your lunch. We have a kettle.'),
    row('tango-basics', 'Tango, Quietly', 'tango', 4, '19:00', 75, 'Mirror room', 'Inès Caldwell', 'Beginner', 10, 16, true,
      'No roses, no lunging. Just walking together with a great deal of attention.',
      ['The five-step basic', 'Leading with the chest, not the arms', 'Stopping on purpose'], 'Smooth soles. Trainers will grip and twist your knees.'),
    row('tango-corners', 'Tango for Small Corners', 'tango', 0, '18:00', 90, 'Mirror room', 'Inès Caldwell', 'Advanced', 12, 14, false,
      'Close hold, short steps and a room arranged to be in your way.',
      ['Rock turns', 'Navigating with your eyes shut (follows only)', 'Pauses that mean something'], 'A partner who will tell you the truth.'),
    row('rumba-slow', 'Rumba in No Hurry', 'rumba', 2, '20:00', 60, 'Balcony', 'Celio Varga', 'Beginner', 8, 16, true,
      'The slow box, then the same slow box with your weight in the right place. It is a different dance.',
      ['The slow box', 'Settling the hip', 'An underarm turn'], 'Something you can move your knees in.'),
    row('rumba-partners', 'Rumba for Two', 'rumba', 5, '18:30', 75, 'Mirror room', 'Celio Varga', 'Intermediate', 11, 12, false,
      'Bring a partner you like. We stay in couples and work on listening through the hands.',
      ['Open breaks', 'Cuban walks', 'Leading a turn with two fingers'], 'Your partner, and patience.'),
    row('chacha-first', 'Cha-cha Before Bed', 'chacha', 1, '20:00', 60, 'Balcony', 'Celio Varga', 'Beginner', 8, 16, true,
      'Two walks and three small fast ones. You will be humming it on the bus.',
      ['The side basic', 'New Yorkers', 'Keeping the three small'], 'Light shoes with a bit of heel, if you like.'),
    row('chacha-drills', 'Cha-cha Speed Lab', 'chacha', 3, '18:30', 60, 'Mirror room', 'Dorrie Flint', 'Advanced', 9, 14, true,
      'An hour of footwork drills, starting at a stroll and ending at 128 beats a minute.',
      ['Lock steps', 'Split-beat timing', 'Spot turns in a line'], 'A towel.'),
    row('merengue-start', 'Merengue by Nine', 'merengue', 5, '19:15', 45, 'Balcony', 'Celio Varga', 'Beginner', 6, 20, true,
      'The friendliest dance in the building. Come straight from work and stay for the Friday social.',
      ['The side march', 'Turning as a couple', 'Two ways to show off'], 'Nothing at all.'),
    row('merengue-family', 'Saturday Merengue, All Ages', 'merengue', 6, '14:00', 60, 'Main floor', 'Dorrie Flint', 'Beginner', 5, 30, true,
      'Grandparents, teenagers and anyone in between. Under-twelves come free with a grown-up.',
      ['The side march', 'Circle games in time', 'A long, silly line'], 'Socks are fine.'),
  ]

  const byId = (id) => classes.find((c) => c.id === id)
  const pad = (n) => String(n).padStart(2, '0')
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const day = (text) => new Date(text + 'T12:00:00')

  // The next four evenings this class runs, skipping tonight once the doors have shut.
  function dates(c, now = new Date()) {
    const first = new Date(now)
    first.setDate(first.getDate() + ((c.day - first.getDay() + 7) % 7))
    const [h, m] = c.start.split(':').map(Number)
    if (iso(first) === iso(now) && now.getHours() * 60 + now.getMinutes() >= h * 60 + m) first.setDate(first.getDate() + 7)
    return [0, 1, 2, 3].map((week) => {
      const d = new Date(first)
      d.setDate(d.getDate() + week * 7)
      return iso(d)
    })
  }
  // Places other people hold. Invented, but fixed for a given class and date.
  function taken(c, date) {
    let n = 7
    for (const ch of c.id + date) n = (n * 31 + ch.charCodeAt(0)) % 9973
    const week = dates(c).indexOf(date)
    if (week === 0 && n % 3 === 0) return c.size
    return Math.min(c.size, Math.round(c.size * (0.92 - Math.max(0, week) * 0.2)) - (n % 3))
  }
  const say = (date, style = 'long') => day(date).toLocaleDateString('en-GB', style === 'long'
    ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' })
  const clock = (time) => {
    const [h, m] = time.split(':').map(Number)
    return `${h % 12 || 12}${m ? '.' + pad(m) : ''}${h < 12 ? 'am' : 'pm'}`
  }
  const minutes = (time) => time.split(':').reduce((h, m) => h * 60 + Number(m), 0)
  const money = (n) => '£' + n
  const SHOES = 2
  const cost = (b) => byId(b.classId).price * b.places + SHOES * b.shoes

  return { dances, classes, byId, dates, taken, say, clock, minutes, money, cost, SHOES, iso }
})()
