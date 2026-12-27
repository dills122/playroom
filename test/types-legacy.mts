// Type-check public ESM helpers and their actual CommonJS bundle counterparts.
import { activity } from 'playroom-theme/activity'
import { sequence } from 'playroom-theme/sequence'
import { guide } from 'playroom-theme/guide'
import { composition } from 'playroom-theme/composition'
import { viewport } from 'playroom-theme/viewport'
import { atlas } from 'playroom-theme/atlas'
import { question } from 'playroom-theme/question'
import { viewer, previewCard } from 'playroom-theme/viewer'
import { motion, actions } from 'playroom-theme/world'
import {
  history,
  connect,
  place,
  storyboard,
  route,
  pattern,
  match,
  timeline,
  announce,
} from 'playroom-theme/activities'
import Showtime from 'playroom-theme/showtime.js'
import Activities from 'playroom-theme/activities.js'
import Viewer from 'playroom-theme/viewer.js'
import World from 'playroom-theme/world.js'

const root = document.createElement('main')
const dialog = document.createElement('dialog')
const button = document.createElement('button')
const pads = root.querySelectorAll('button')
const frame = document.createElement('iframe')
const image = document.createElement('img')

const episode = activity<{ score: number }>(root, {
  start: button,
  focus: () => button,
  change(state, result) {
    if (state === 'complete') result?.score.toFixed()
  },
})
episode.frame((time) => time.toFixed(2))
episode.finish({ score: 5 })
episode.destroy()
guide(root, { portrait: image, poses: { hint: 'hint.png' }, hint: button }).celebrate('Done!')
composition(root, { change: (reason) => reason.toUpperCase() }).refresh()
viewport(frame, { width: 860 }).fit(360, 780)
Showtime.viewport(frame).destroy()
Showtime.activity(root).reset()
const menu = [{ name: 'Forest', id: 'woods', address: './forest/' }]
const url = (item: (typeof menu)[number]) => item.address
const reel = sequence({
  items: () => menu,
  end: 'wrap',
  next: button,
  change(item) {
    url(item)
  },
})
reel.select(0)
const player = viewer(dialog, { items: () => menu, url, change: (item) => item?.id.toUpperCase() })
player.select(0)
Viewer.viewer(dialog, { items: menu, url }).destroy()
const render = previewCard({ image: (item) => item.id + '.png', url, show: (item) => url(item) })
render(menu[0], root)
const map = atlas(root, 'stop', (stop, pin) => (pin.dataset.name = String(stop)))
map.mark([0], { marks: [button], symbols: ['•'] })
question(dialog, {
  title: 'Sky',
  lesson: ['Which?', ['Mars', 'Jupiter'], 0, 'Look again', 'Great!'],
  complete: () => 'Next',
})
const saved = history([{ x: 0 }], {
  change(value, back, forward) {
    button.disabled = !back && !forward
    value[0].x.toFixed()
  },
})
saved.push([{ x: 5 }])
saved.undo()
const connection = connect(root, {
  items: pads,
  points: [1, 'first'],
  branches: [['first', 2]],
  closed: 'layout',
})
route(root, {
  items: pads,
  connection,
  change(_count, next) {
    next?.focus()
  },
}).reset()
pattern(root, { start: button, message: root, screen: root, items: pads }).destroy()
match(root, { items: pads, test: (a, b) => a.value === b.value }).reset()
place(root, { items: pads, undo: button }).stack.value[0].x.toFixed()
storyboard(root, {
  image,
  caption: root,
  frames: [['a.png', 'Map']],
  play: button,
  reset: button,
  strip: root,
  message: root,
}).clear()
timeline<{ duration: number; label: string }>({
  frame: (item) => announce(button, item.label),
}).play([{ duration: 200, label: 'One' }])
motion(root, button).toggle()
actions(root, { first: { action: 'message', text: 'Welcome' } }, { status: root }).destroy()
World.actions(root).destroy()
Activities.connect(root).destroy()
// @ts-expect-error Only data commands are supported.
actions(root, { first: { action: 'eval' } })
// @ts-expect-error The small activity bundle has no motion entry.
Activities.motion(root)
// @ts-expect-error A match needs a predicate.
match(root, { items: pads })
// @ts-expect-error The history stack preserves its input type.
saved.push([{ x: false }])

import Progress from 'playroom-theme/progress.js'
import Collection from 'playroom-theme/collection.js'
import Playroom from 'playroom-theme/playroom.js'

const save = Progress.saveSlot(
  'journey',
  { done: [] as number[] },
  {
    validate: (value) => Progress.indices(value.done, 3),
    notice: root,
  },
)
const stops = ['Sun', 'Earth', 'Moon']
const path = Progress.path(root, {
  done: save.data.done,
  labels: stops,
  progress: document.createElement('progress'),
  onSelect(index) {
    path.complete(index)
    save.save()
  },
})
const close = Progress.pages(root, {
  change(name, hash, panel) {
    panel.dataset.page = name || hash
  },
})
close()
Playroom.scene(root)()
Playroom.on(root, 'action', (key, target) => Playroom.react(target, key))()
Playroom.buttons(root, stops, (n, b) => (b.disabled = n === path.current))
Playroom.grid(root, 3)
Playroom.picker(root, 0, (index) => path.select(index))(2)
Playroom.stamps(root, stops, path.done)
const savedIds = Collection.collection(
  menu.map((entry) => entry.id),
  { total: root, key: 'saved' },
)
const list = Collection.catalog(menu, {
  list: root,
  search: document.createElement('input'),
  template: document.createElement('template'),
  render,
  saved: savedIds,
})
list.update({ onlySaved: true, where: { name: 'Forest' } })[0]?.address.toUpperCase()
const cards = Collection.catalog(menu, {
  list: root,
  render: (item) => document.createTextNode(item.name),
})
cards.destroy()
Collection.inspector(document.createElement('select'), {
  change(index, item) {
    item.selected = index === 0
  },
}).select(0)
Collection.inspector(root, {
  change(index, item) {
    item.type = 'button'
  },
}).destroy()
// @ts-expect-error Saved records retain the seed type.
save.data.done.push('moon')
// @ts-expect-error A string collection does not accept a numeric ID.
savedIds.toggle(3)
