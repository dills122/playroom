if (window.Playroom?.collection) {
  const key = 'moonlight-post:letters'
  const notice = document.querySelector('#notice')
  const status = document.querySelector('#status')
  const box = Playroom.collection(['pip'], { key, notice })

  function paint() {
    box.refresh()
    status.textContent = box.has('pip')
      ? notice.hidden ? 'Saved on this device.' : 'Kept in this page’s memory.'
      : 'Letter not saved.'
  }

  // Explicit actions keep their meaning if another tab changes the collection.
  document.querySelector('#save').onclick = async () => {
    await box.addAsync('pip')
    paint()
  }
  document.querySelector('#remove').onclick = async () => {
    await box.removeAsync('pip')
    paint()
  }
  addEventListener('storage', event => {
    if (event.key === key || event.key === null) paint()
  })
  addEventListener('pageshow', paint)
  paint()
  document.querySelector('#actions').hidden = false
}
