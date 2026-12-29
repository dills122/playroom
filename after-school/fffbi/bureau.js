(() => {
  'use strict'

  const get = id => document.getElementById(id)
  // The free layout measures the painted links. Small viewports keep the in-flow row.
  document.querySelector('pr-composition').options = { gap: 2, minWidth: 680 }

  const memo = document.querySelector('pr-sequence.memo')
  memo.options = {
    items: [
      get('memo').textContent,
      'The invisible ink order arrived. We think.',
      'Do not feed the paper shredder after midnight.',
      'Lost a tail? Please see Izzy. Bring ID.',
      'Friday’s disguise meeting is now a surprise.',
      'The fish tank is not a water cooler. — Finn'
    ],
    next: get('next'), caption: get('memo'), end: 'wrap'
  }
  memo.addEventListener('pr-ready', () => { get('next').hidden = false })
  // Keep data-dependent hosts manual if this setup script fails to arrive.
  memo.removeAttribute('manual')

  const dossier = document.querySelector('pr-dialog')
  const dialog = get('dossier')
  const sheets = [...dialog.querySelectorAll('[data-sheet]')]
  const desks = get('desks')
  const reports = [...desks.querySelectorAll('article')]
  const exhibits = dialog.querySelector('pr-tabs')

  // Keep each exhibit and its signed report together, including keyboard selections.
  exhibits.options = {
    change(_, panel) {
      const key = panel.dataset.agent
      const witness = get('witness')
      witness.dataset.file = key
      witness.textContent = key[0].toUpperCase() + key.slice(1) + '’s desk »'
    }
  }

  function read(sheet, label) {
    const heading = sheet.querySelector('h2')
    dialog.setAttribute('aria-labelledby', heading.id)
    get('tab').textContent = label
    if (!dialog.open) dossier.controller.open()
    dialog.scrollTop = 0
    heading.focus({ preventScroll: true })
  }

  desks.options = {
    items: reports, initial: false,
    previous: get('previous-desk'), next: get('next-desk'),
    last: 'Final report »', end: () => openFile('final'),
    change(selected, index) {
      reports.forEach(report => { report.hidden = report !== selected })
      read(selected, 'Desk 0' + (index + 1))
    }
  }

  desks.removeAttribute('manual')

  function openFile(key) {
    if (key === 'home') return dossier.controller.close()
    const index = reports.findIndex(report => report.dataset.agent === key)
    const current = index < 0 ? get(key) : desks
    sheets.forEach(sheet => { sheet.hidden = sheet !== current })
    if (current === desks) return desks.controller.select(index)
    if (current === get('evidence')) exhibits.controller.select(0)
    read(current, current.dataset.sheet)
  }

  // pr-ready bubbles from workspaces too. Only enable the dialog when all its
  // interactive parts are mounted. The five portrait links never depend on them.
  dossier.addEventListener('pr-ready', () => {
    if (dossier.controller && desks.controller && exhibits.controller)
      document.querySelectorAll('footer [data-file]').forEach(button => { button.hidden = false })
  })
  document.addEventListener('click', event => {
    if (event.target === dialog) return dossier.controller.close()
    const button = event.target.closest('button[data-file]')
    if (!button) return
    // WebKit may leave pointer focus behind. Give the native dialog its opener.
    if (!dialog.open) button.focus({ preventScroll: true })
    openFile(button.dataset.file)
  })
})()
