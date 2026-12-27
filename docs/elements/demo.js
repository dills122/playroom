const get = (id) => document.getElementById(id)
get('switch').onclick = () => {
  const night = get('demo').dataset.playroom === 'midnight'
  get('demo').dataset.playroom = night ? 'garden' : 'midnight'
  get('switch').textContent = night ? 'Night mode' : 'Day mode'
}
const modal = document.querySelector('pr-dialog')
let stars = 0
function update(n) {
  stars += n
  get('total').textContent = stars
  get('log').textContent = stars === 1 ? '1 star logged' : stars + ' stars logged'
}
get('add').onclick = () => {
  modal.control.returnValue = ''
  modal.controller.open()
}
modal.querySelector('dialog').onclose = (e) => {
  if (e.target.returnValue !== 'yes') return
  update(1)
  document
    .querySelector('pr-toast')
    .controller.push('Star added', {
      dismiss: true,
      action: { label: 'Undo', run: () => update(-1) },
    })
}
