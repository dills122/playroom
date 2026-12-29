const radio = document.querySelector('#radio')
const frequencies = { lake: '88.1', hill: '93.9', city: '101.5' }
const keys = Object.keys(frequencies)
const dial = radio.querySelector('#dial')
dial.options = {
  project: {
    format: 'playroom-connected', version: 1, title: 'Hilltop FM', parameter: 'Band', value: 0,
    wide: {
      width: 540, height: 164,
      layers: keys.map((key, i) => ({
        type: 'control', key, label: frequencies[key], x: 90 + i * 180, y: 105, width: 126, height: 84,
      })),
    },
  },
}

let current = 'lake'
const lights = Playroom.coordinateMotion(radio, {
  groups: '.lamps i', activeClass: 'lit', property: 'opacity',
  onStop: ({ active }) => { if (active) tools.trace('Indicator', 'Lit') },
  onSkip: ({ reason }) => tools.trace('Cue skipped', reason),
})
const links = Playroom.autoLinks(radio, {
  onChange({ value, source }) {
    current = value
    radio.querySelector('output').textContent = frequencies[value] + ' MHz'
    tools.trace('Station', source.id + ' → ' + value)
    lights.update((_, i) => keys[i] === value)
  },
})
let tools
Playroom.whenReady([dial, radio.querySelector('pr-picker')], () => {
  queueMicrotask(() => {
    tools = Playroom.inspect(radio, {
      links, mount: document.querySelector('#tools'), tab: 'Connections',
    })
  })
})
const fault = document.querySelector('#fault')
fault.onclick = () => {
  const option = radio.querySelector('option')
  const broken = option.value === 'city'
  option.value = broken ? 'town' : 'city'
  fault.textContent = broken ? 'Repair connection' : 'Break a connection'
  document.querySelector('#message').textContent = broken
    ? 'The menu now says “town” where the other controls expect “city”. Repair the key to reconnect.'
    : 'The keys match. All three controls are linked again.'
  if (!broken) radio.querySelector('select').value = current
  tools.show('Connections')
}
document.querySelector('#palette').onclick = () => {
  radio.dataset.playroom = radio.dataset.playroom === 'arcade' ? 'garden' : 'arcade'
  tools.show('Theme')
}
