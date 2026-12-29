'use strict'
const get = id => document.getElementById(id)
const clubs = { moon: 'Moon Scouts', wave: 'Wave Watch', bug: 'Bug Buddies' }
const jobs = { captain: 'Captain', artist: 'Artist', reporter: 'Reporter', snack: 'Snack chief', inventor: 'Inventor' }
const colors = ['blue', 'pink', 'green', 'purple', 'red']

// Use the fragment so a bookmark can restore a draft even when opened from disk.
function readSettings() {
  const params = new URLSearchParams(location.hash.slice(1))
  const option = (id, allowed) => allowed.includes(params.get(id)) ? params.get(id) : allowed[0]
  return {
    choices: {
      club: option('club', Object.keys(clubs)),
      role: option('role', Object.keys(jobs)),
      ink: option('ink', colors),
    },
    name: (params.get('name') || '').replace(/[\r\n]/g, '').slice(0,16),
    print: {
      copies: option('copies', ['1', '2', '4']),
      finish: option('finish', ['color', 'mono']),
    },
    blank: params.get('blank') === 'yes',
  }
}

function remember(pass, options) {
  const passHash = '#' + new URLSearchParams(pass)
  const printHash = '#' + new URLSearchParams({...pass, ...options})
  for (const link of document.querySelectorAll('[data-page]')) {
    link.href = link.dataset.page === 'index' ? 'index.html' + passHash : 'print.html' + printHash
  }
  const hash = options ? printHash : passHash
  if (location.hash !== hash) {
    try {
      history.replaceState(history.state, '', hash)
    } catch {
      // Even if the browser blocks history updates, direct links still carry the draft.
      document.querySelector('footer').textContent = 'To come back, bookmark the Print room link above.'
    }
  }
}

function editPass() {
  const settings = readSettings()
  get('name').value = settings.name
  get('flipper').options = {
    items: Object.keys(clubs), initial: false, end: 'wrap',
    previous: get('previous'), next: get('next'), position: get('count'),
    format: (index, total) => 'Club ' + index + ' of ' + total
  }
  function render(choices) {
    const pass = {...choices, name: get('name').value}
    get('ink-name').textContent = get('inks').querySelector('[aria-pressed="true"]').ariaLabel
    remember(pass)
    drawSheet(pass)
  }
  const controls = Playroom.linkControls({
    club: [get('clubs'), get('flipper')], ink: get('inks'), role: get('role')
  }, {initial: settings.choices, render})
  get('name').addEventListener('input', () => render(controls.value))
  get('shuffle').addEventListener('click', () => {
    const old = {...controls.value}
    function another(list, key) {
      const rest = list.filter(val => val !== old[key])
      return rest[Math.floor(Math.random()*rest.length)]
    }
    controls.restore({
      club: another(Object.keys(clubs), 'club'),
      role: another(Object.keys(jobs), 'role'),
      ink: another(colors, 'ink')
    })
    document.querySelector('pr-toast').controller.push('Fresh ink!', {
      action: {label: 'Undo', run: () => controls.restore(old)}, dismiss: true
    })
  })
  window.addEventListener('hashchange', () => {
    const draft = readSettings()
    get('name').value = draft.name
    controls.restore(draft.choices)
  })
}

function drawSheet(pass, copies=1, finish='color', blank=false) {
  const title = pass.name.trim() || 'Doodle'
  const card = document.createElement('article')
  card.className = 'pass'
  card.dataset.key = pass.ink
  card.innerHTML = `
    <h3></h3>
    <div class="details">
      <img alt="" width="220" height="220">
      <div>
        <span>Issued to</span>
        <b class="member" dir="auto"></b>
        <strong class="job"></strong>
      </div>
    </div>
    <div class="seal">Official club pass</div>
  `
  card.querySelector('h3').textContent = clubs[pass.club]
  card.querySelector('img').src = pass.club + '.svg'
  const name = card.querySelector('.member')
  name.textContent = title
  name.style.fontSize = Math.min(9, 49 / title.length) + 'cqw'
  card.querySelector('.job').textContent = jobs[pass.role]
  const sheet = get('sheet')
  sheet.dataset.finish = finish
  sheet.dataset.copies = copies
  sheet.replaceChildren(card)
  for (let i=1; i<copies; i++) {
    const extra = card.cloneNode(true)
    if (blank) {
      const line = extra.querySelector('.member')
      line.textContent = '\u00a0'
      line.style.fontSize = '9cqw'
      extra.querySelector('.job').textContent = 'Member'
    }
    sheet.append(extra)
  }
}

function printRoom() {
  let settings = readSettings()
  get('blank').checked = settings.blank
  function render({copies, finish}) {
    const pass = {...settings.choices, name: settings.name}
    const blank = get('blank').checked
    get('extras').hidden = copies === '1'
    remember(pass, {copies, finish, blank: blank ? 'yes' : 'no'})
    drawSheet(pass, Number(copies), finish, blank)
    get('summary').textContent = copies + (copies === '1' ? ' pass' : ' passes') +
      ' • ' + get('finish').selectedOptions[0].text + ' • 1 sheet'
  }
  const controls = Playroom.linkControls({
    copies: get('copies'), finish: get('finish')
  }, {initial: settings.print, render})
  get('blank').addEventListener('change', () => render(controls.value))
  get('print').addEventListener('click', () => window.print())
  window.addEventListener('hashchange', () => {
    settings = readSettings()
    get('blank').checked = settings.blank
    controls.restore(settings.print)
  })
}
if (get('clubs')) editPass()
else printRoom()
