// Compile only. Import the same public entry points used by small applications.
import { grid, picker } from 'playroom-theme/playroom.js'
import { commands, toastQueue, type ToastOptions } from 'playroom-theme/studio'
import { direction, directionRatio } from 'playroom-theme/direction'
import { connect, pattern } from 'playroom-theme/activities'

const host = document.createElement('section')
const select = picker(host, 0, (i, button) => button.focus())
select(1)
select.destroy()
grid(host, 3).destroy()

const palette = commands(document.createElement('dialog'))
palette.refresh()
palette.destroy()
const undo: ToastOptions = { action: { label: 'Undo', run: () => {} } }
const notices = toastQueue(host, { dismissLabel: 'Close' })
notices.push('Removed', undo)
notices.push('Saved', { duration: 3000, dismiss: true })
notices.dismiss()
notices.destroy()

const reserve: number | undefined = directionRatio({ wide: { ratio: 175 } }, 680)
if (reserve) host.style.setProperty('--pr-reserve-ratio', String(reserve))
direction(host, { debug: (message) => console.warn(message) }).destroy()
connect(host, { layer: 1, debug: true }).destroy()
pattern(host, {
  start: document.createElement('button'),
  screen: document.createElement('output'),
  message: document.createElement('p'),
  messages: {
    go: 'Play',
    turn: 'Your turn',
    watch: 'Look',
    miss: (expected) => expected.toFixed(),
    win: (score) => score.toFixed(),
    continue: (position) => position.toFixed(),
    points: String,
  },
  round: ({ success, expected, score }) => {
    host.textContent = success ? score.toFixed() : expected.toFixed()
  },
}).destroy()
