// The archive's original diagrams are local. Historical screenshots stay at their sources.
const switcher = document.querySelector('.intro [role="group"]')
for (const card of document.querySelectorAll('article')) {
  const examples = card.dataset.studies
    .split(' ')
    .map((id) => studies.find((study) => study.id === id))
  const figure = document.createElement('div')
  figure.className = 'example'
  figure.hidden = true
  figure.setAttribute('aria-live', 'polite')
  const lesson = card.querySelector('.lesson')
  lesson.hidden = true
  const buttons = examples.map((study) => {
    const button = document.createElement('button')
    button.textContent = study.name + ' · ' + study.year
    button.onclick = () => {
      figure.innerHTML = diagram(study.id)
      figure.querySelector('svg').setAttribute('aria-hidden', 'true')
      const caption = document.createElement('p')
      caption.textContent = study.note
      const link = document.createElement('a')
      link.href = '../docs/research/where-links-live/index.html#site-' + study.id
      link.textContent = 'Study ' + study.name + ' →'
      figure.append(caption, link)
      for (const item of buttons) item.setAttribute('aria-pressed', String(item === button))
    }
    return button
  })
  const picker = document.createElement('div')
  picker.className = 'picker'
  picker.hidden = true
  picker.append(...buttons)
  card.querySelector('h2').after(picker, figure)
  buttons[0].click()
}
for (const button of switcher.children) {
  button.onclick = () => {
    for (const item of switcher.children) item.setAttribute('aria-pressed', String(button === item))
    const study = button.dataset.mode === 'study'
    document.body.classList.toggle('compare', study)
    for (const item of document.querySelectorAll('.example,.picker,.lesson')) item.hidden = !study
    for (const item of document.querySelectorAll('article > p')) item.hidden = study
  }
}
switcher.hidden = false
