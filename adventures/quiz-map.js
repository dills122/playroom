// The signs themselves are the path. Keep each map's art and lessons in its own page.
function quizMap(board, key, lessons, award) {
  const $ = (id) => document.getElementById(id)
  const signs = board.querySelectorAll('button')
  const names = Array.from(signs, (sign) => sign.textContent.trim())
  const slot = Playroom.saveSlot(key, { done: [] }, {
    notice: $('memory'),
    sets: ['done'],
    validate: ({ done }) => Playroom.indices(done, signs.length),
  })
  const path = Playroom.path(board, {
    done: slot.data.done,
    total: $('meter'),
    onSelect(i) {
      Playroom.question($('room'), {
        title: names[i],
        lesson: lessons[i],
        complete() {
          if (path.complete(i)) {
            slot.save()
            report()
          }
          return $('finish').hidden ? 'Back to map' : 'See award'
        },
      })
    },
  })
  function report() {
    const next = names.findIndex((_, i) => !path.done.includes(i))
    // A merged save can contain stops earned in another tab.
    path.select(next < 0 ? path.current : next)
    $('finish').hidden = next >= 0
    $('log').textContent = next < 0 ? award
      : path.done.length ? 'Next stop • ' + names[next] : $('log').dataset.start
  }
  $('again').onclick = () => {
    path.reset()
    slot.save()
    report()
    signs[0].focus()
  }
  report()
}
