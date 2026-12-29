const clues = $('#clues')
$('#mascot').innerHTML = portrait(animals[0])
$('#print').onclick = () => window.print()

function clueCard(animal) {
  const card = document.createElement('div')
  const answer = portrait(animal) + '<h3>' + animal.name + '</h3>'
  card.className = 'pr-panel clue'
  card.innerHTML = `
    <div id="question-${animal.id}" class="question">
      <p class="pr-label">${animal.home}</p>
      <p>${animal.clue}</p>
    </div>
    <details>
      <summary class="pr-button" data-tone="secondary"><span>Peek at answer</span><span>Hide answer</span></summary>
      ${answer}
    </details>
    <button class="remove" aria-describedby="question-${animal.id}">Remove card</button>
    <div class="on-paper">${answer}</div>`
  card.querySelector('.remove').onclick = () => {
    const index = [...clues.children].indexOf(card)
    album.remove(animal.id)
    clues.controller.update()
    const next = clues.children[Math.min(index, clues.children.length-1)]
    const target = next?.querySelector('summary') ?? $('#blank a')
    target.focus()
  }
  return card
}
clues.options = {
  items: animals, saved: album, only: () => true,
  render: clueCard,
  change(rows) {
    $('#count').textContent = album.size
    $('#blank').hidden = Boolean(rows.length)
    for (const id of ['#print','#directions','#sheet']) $(id).hidden = !rows.length
  }
}
Playroom.whenReady([clues], () => {
  for (const name of ['storage','pageshow']) addEventListener(name, () => {
    const old = album.items.join(',')
    album.refresh()
    if (old !== album.items.join(',')) clues.controller.update()
  })
  $('main').hidden = false
})
