import { autoLinks } from 'playroom-theme/auto-links'
import { coordinateMotion } from 'playroom-theme/motion'
import { saveSlot } from 'playroom-theme/progress'
import { stations } from './stations.js'

const ids = stations.map(s => s.id)

export function mountRadio(root, signal) {
  const find = selector => root.querySelector(selector)
  const steps = find('pr-sequence')
  steps.options = {
    items: ids,
    previous: find('[data-prev]'),
    next: find('[data-next]'),
    initial: false,
    end: 'wrap',
  }
  steps.removeAttribute('manual')

  const slot = saveSlot(root.dataset.slot, { station: ids[0] }, {
    validate: data => ids.includes(data?.station),
    latest: ['station'],
    notice: find('[data-warning]'),
  })
  const lamps = coordinateMotion(root, {
    groups: '[data-lamp]',
    activeClass: 'lit',
    signal,
  })
  function light(station, instant) {
    return lamps.update(el => el.dataset.lamp === station, { instant })
  }

  let changes = 0
  const radio = autoLinks(root, {
    signal,
    render({ value: station, source }) {
      const show = stations.find(s => s.id === station)
      root.dataset.station = station
      find('output').textContent = show.number + ' FM · ' + show.show
      if (!source) light(station, true)
    },
    onChange({ value: station, signal: tune }) {
      slot.data.station = station
      slot.save()
      find('[data-changes]').textContent = String(++changes)
      const badge = find('[data-locked]')
      badge.textContent = 'Tuning…'
      light(station, false).then(() => {
        if (!tune.aborted) badge.textContent = 'On air'
      })
    },
  })

  radio.whenReady('station', () => {
    radio.restore('station', slot.data.station)
    root.dataset.ready = ''
  })
  find('[data-preview]').addEventListener('click', () => {
    if (radio.restore('station', ids[0])) find('[data-locked]').textContent = 'Preview'
  }, { signal })
}
