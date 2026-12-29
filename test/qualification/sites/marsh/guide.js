const catalog = $('pr-catalog')
const viewer = $('pr-sequence')
const drawer = $('pr-drawer')
const query = $('#search')
const habitat = $('#habitat')
const visit = Playroom.saveSlot('wigglewater.guide.1', {page: null}, {latest: ['page']})
const saved = history.state?.guide ?? visit.data.page
let wanted = saved?.id
let matches = []
let ready = false
query.value = saved?.query ?? ''
habitat.value = saved?.home ?? ''

function remember(animal) {
  const guide = {id: animal?.id, query: query.value, home: habitat.value}
  try { history.replaceState({guide}, '') } catch {}
  if (animal) {
    visit.data.page = guide
    visit.save()
  }
}

const current = () => matches[viewer.controller.index]
function showStars() {
  $('#count').textContent = album.size
  for (const button of catalog.querySelectorAll('button')) {
    button.classList.toggle('saved', album.has(button.value))
    button.setAttribute('aria-current', String(current()?.id === button.value))
  }
  if (current()) album.mark($('#save'), current().id)
}

function select() {
  const index = matches.findIndex(a => a.id === wanted)
  wanted = null
  viewer.controller.select(Math.max(0, index))
  if (!matches.length) {
    $('#picture').replaceChildren()
    remember()
    showStars()
  }
}
viewer.options = {
  items: () => matches, initial: false,
  previous: $('#prev'), next: $('#next'), position: $('#position'),
  format: (number, total) => number + ' / ' + total,
  change(animal) {
    $('#name').textContent = animal.name
    $('#tag').textContent = animal.group + ' • ' + animal.home
    $('#cue').textContent = animal.cue
    $('#picture').innerHTML = portrait(animal)
    showStars()
    remember(animal)
  }
}
catalog.options = {
  items: animals, search: query, searchFields: ['name','group','home'],
  filters: {home: habitat}, plurals: true, restoreOnShow: true,
  render(animal) {
    const button = document.createElement('button')
    button.value = animal.id
    button.innerHTML = portrait(animal) + animal.name
    button.onclick = () => viewer.controller.select(matches.indexOf(animal))
    return button
  },
  change(rows) {
    matches = rows
    for (const id of ["#subject", "#prev", "#next", "#position"]) $(id).hidden = !rows.length
    $('#empty').hidden = !!rows.length
    $('#total').textContent = rows.length + (rows.length === 1 ? ' animal' : ' animals')
    if (ready) select()
  }
}
Playroom.whenReady([catalog, viewer, drawer], () => {
  ready = true
  select()
  $('#save').onclick = () => {
    if (current()) {
      album.toggle(current().id)
      showStars()
    }
  }
  $('#fact').onclick = () => {
    const animal = current()
    if (!animal) return
    const note = document.createElement("div")
    note.innerHTML = portrait(animal) + animal.clue
    // Field-test fix: WebKit pointer clicks can leave focus on the page.
    // Set the opener explicitly so Escape returns to Look closer.
    $('#fact').focus()
    drawer.controller.show(animal.name, note)
  }
  $('form').onsubmit = event => event.preventDefault()
  $('#all').onclick = () => {
    $('form').reset()
    query.focus()
  }
  for (const type of ['pageshow', 'storage']) addEventListener(type, () => {
    album.refresh()
    showStars()
  })
  $('main').hidden = false
})
