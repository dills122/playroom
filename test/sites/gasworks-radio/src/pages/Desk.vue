<script setup>
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { HOURS, KINDS, TRACKS, trackByName } from '../data.js'
import { clock, current, desk, deskEdit, evening, me, newId, pile, requestState, say, seat, sit, total, upNext } from '../store.js'

const route = useRoute()
const router = useRouter()
const active = ref(Math.max(0, HOURS.findIndex((h) => h.key === route.query.hour)))
const hour = computed(() => evening.value[active.value])
const tabOptions = {
  change(i) {
    active.value = i
    if (route.path === '/desk' && route.query.hour !== HOURS[i].key) router.replace({ path: '/desk', query: { hour: HOURS[i].key } })
  },
}
const seats = ['Presenter', 'Producer']
const seatOptions = { change: (i) => sit(seats[i]) }
const spoken = ref('')
const label = (key) => HOURS.find((h) => h.key === key).label
const conflictFields = computed(() => Object.keys(desk.conflicts.value))
const cleared = computed(() => desk.status.value === 'conflict' && !conflictFields.value.length)

// Moving, removing and playing
async function move(item, step) {
  const at = hour.value.items.findIndex((x) => x.id === item.id)
  const done = deskEdit(`moved “${item.title}”`, (d) => {
    const list = d[item.hour]
    const [x] = list.splice(at, 1)
    list.splice(at + step, 0, x)
  })
  spoken.value = `${item.title} moved to position ${at + step + 1} of ${hour.value.items.length}`
  await nextTick()
  const row = document.getElementById('row-' + item.id)
  const want = row?.querySelector(step < 0 ? '[data-up]' : '[data-down]')
  ;(want?.disabled ? row.querySelector(step < 0 ? '[data-down]' : '[data-up]') : want)?.focus()
  await done
}
async function remove(item) {
  const at = hour.value.items.findIndex((x) => x.id === item.id)
  const { id, kind, title, artist, secs, requestId } = item
  const row = { id, kind, title, artist, secs, ...(requestId && { requestId }) }
  document.getElementById('add-item')?.focus()
  await deskEdit(`removed “${title}”`, (d) => { d[item.hour] = d[item.hour].filter((x) => x.id !== id) })
  say(`“${title}” taken off the list${requestId ? '. The request is back in the pile' : ''}`, {
    action: { label: 'Undo', run: () => deskEdit(`put back “${title}”`, (d) => { if (!d[item.hour].some((x) => x.id === id)) d[item.hour].splice(at, 0, row) }) },
  })
}
const mic = () => deskEdit(desk.view.value.live ? 'closed the microphone' : 'opened the microphone', (d) => { d.live = !d.live })
async function played() {
  const item = current.value
  await deskEdit(`played “${item.title}”`, (d) => { if (!d.played.includes(item.id)) d.played.push(item.id) })
  spoken.value = current.value ? `Now on air: ${current.value.title}` : 'The evening is finished'
}
const canStepBack = computed(() => desk.view.value.played.length > 0)
const stepBack = () => deskEdit('stepped back one item', (d) => {
  const last = evening.value.flatMap((h) => h.items).filter((x) => x.played).at(-1)
  if (last) d.played = d.played.filter((x) => x !== last.id)
})

// Add and edit dialog
const dialog = ref(null)
const freshDialog = ref(null)
const form = reactive({ id: null, kind: 'song', title: '', artist: '', length: '3:30', hour: 'h19' })
const errors = reactive({})
let opener
function openForm(event, item) {
  opener = event.currentTarget
  for (const k of Object.keys(errors)) delete errors[k]
  Object.assign(form, item
    ? { id: item.id, kind: item.kind, title: item.title, artist: item.artist, length: clock(item.secs), hour: item.hour }
    : { id: null, kind: 'song', title: '', artist: '', length: '3:30', hour: hour.value.key })
  dialog.value.controller?.open()
}
function fill() {
  const known = trackByName(form.title)
  if (form.kind === 'song' && known) {
    if (!form.artist) form.artist = known.artist
    form.length = clock(known.secs)
  }
}
async function saveItem() {
  for (const k of Object.keys(errors)) delete errors[k]
  const match = /^(\d{1,2}):([0-5]\d)$/.exec(form.length.trim())
  const secs = match ? match[1] * 60 + +match[2] : 0
  if (!form.title.trim()) errors.title = 'Give it a title so both desks know what it is.'
  if (form.kind === 'song' && !form.artist.trim()) errors.artist = 'Songs need an artist for the log.'
  if (!secs || secs > 3600) errors.length = 'Use minutes and seconds, such as 3:30. The most is 59:59.'
  if (Object.keys(errors).length) {
    await nextTick()
    document.querySelector('.item-form [aria-invalid="true"]')?.focus()
    return
  }
  const { id, hour: to } = form
  const values = { kind: form.kind, title: form.title.trim(), artist: form.kind === 'song' ? form.artist.trim() : '', secs }
  dialog.value.controller.close()
  opener?.focus()
  let gone = false
  await deskEdit(id ? `changed “${values.title}”` : `added “${values.title}”`, (d) => {
    if (!id) return d[to].push({ id: newId('i'), ...values })
    const from = HOURS.find((h) => d[h.key].some((x) => x.id === id))?.key
    if (!from) return (gone = true)
    const at = d[from].findIndex((x) => x.id === id)
    const next = { ...d[from][at], ...values }
    if (from === to) d[from][at] = next
    else {
      d[from].splice(at, 1)
      d[to].push(next)
    }
  })
  say(gone ? 'The other desk removed that item while you were editing it' : id ? 'Changes saved' : `Added to ${label(to)}`)
}

// Request pile
const waiting = computed(() => pile.view.value.requests.filter((r) => requestState(r).key === 'waiting'))
const declined = computed(() => pile.view.value.requests.filter((r) => requestState(r).key === 'declined'))
const fits = (r) => r.hour === 'any' || r.hour === hour.value.key
const sorted = computed(() => [...waiting.value].sort((a, b) => fits(b) - fits(a)))
async function accept(r) {
  const known = trackByName(r.song, r.artist) || trackByName(r.song)
  const to = hour.value.key
  await deskEdit(`added “${r.song}” for ${r.name}`, (d) => d[to].push({ id: newId('i'), kind: 'song', title: r.song, artist: r.artist || known?.artist || 'Artist to check', secs: known?.secs || 210, requestId: r.id }))
  document.querySelector('#pile-title')?.focus()
  say(`“${r.song}” added to ${label(to)}`)
}
async function decline(r) {
  await pile.edit((d) => { if (!d.declined.includes(r.id)) d.declined.push(r.id) })
  document.querySelector('#pile-title')?.focus()
  say(`“${r.song}” marked not tonight`, { action: { label: 'Undo', run: () => putBack(r) } })
}
const putBack = (r) => pile.edit((d) => { d.declined = d.declined.filter((x) => x !== r.id) })

// Notes, holding and sharing
const noteDraft = ref(desk.view.value.note)
const noteTouched = ref(false)
watch(() => desk.view.value.note, (v) => { if (!noteTouched.value) noteDraft.value = v })
const noteStale = computed(() => noteTouched.value && noteBase.value !== desk.view.value.note)
const noteBase = ref(desk.view.value.note)
function typeNote() {
  if (!noteTouched.value) noteBase.value = desk.view.value.note
  noteTouched.value = true
}
async function saveNote() {
  noteTouched.value = false
  await deskEdit('updated the desk note', (d) => { d.note = noteDraft.value.trim() })
}
function dropNote() {
  noteTouched.value = false
  noteDraft.value = desk.view.value.note
}
async function share() {
  const ok = await desk.share()
  say(ok ? 'Shared with the other desk' : 'Some changes need a decision first')
}
watch(() => seat.hold, (hold) => { if (!hold && desk.dirty.value) share() })
const tidy = (field) => (d) => {
  if (!HOURS.some((h) => h.key === field)) return
  const ids = new Set(d[field].map((x) => x.id))
  for (const h of HOURS) if (h.key !== field) d[h.key] = d[h.key].filter((x) => !ids.has(x.id))
}
async function decide(field, choice) {
  const ok = await desk.resolve(field, choice, tidy(field))
  if (ok) say('Settled. Both desks now match.')
  await nextTick()
  document.querySelector('.clash h2, main h1')?.focus()
}
const only = (item, others) => !others.some((x) => x.id === item.id)
async function fresh() {
  const ok = (await desk.reset())
  freshDialog.value.controller.close()
  say(ok ? 'A fresh evening is ready' : 'The other desk has just changed something. Load it, then try again.')
}

let timer
const splitOptions = {
  start: me.view.value.pane, min: 45, max: 75,
  change(value) {
    clearTimeout(timer)
    timer = setTimeout(() => { if (me.view.value.pane !== value) me.edit((d) => { d.pane = value }) }, 400)
  },
}
onBeforeUnmount(() => clearTimeout(timer))
const minutes = (h) => Math.round(h.secs / 60)
</script>

<template>
  <section class="page desk">
    <div class="desk-head">
      <div>
        <h1 class="pr-heading" tabindex="-1">Running order</h1>
        <p>Open this page in a second tab and sit at the other desk. Both of you can edit the same evening. <a href="#/desk" target="_blank" rel="opener">Open a second desk</a></p>
      </div>
      <div class="seat"><span id="seat-label">You are the</span>
        <pr-picker class="pr-cluster" role="group" aria-labelledby="seat-label" :active="seats.indexOf(seat.role)" :options="seatOptions">
          <button v-for="s in seats" :key="s" type="button" class="pr-button" data-tone="paper">{{ s }}</button>
        </pr-picker>
      </div>
    </div>

    <div class="pr-console transport">
      <p class="pr-readout"><span class="pr-led" :class="{ live: current }">{{ current ? 'ON AIR' : 'OFF AIR' }}</span></p>
      <p class="transport-now" aria-live="polite"><strong>{{ current ? current.title : desk.view.value.live ? 'Nothing left to play' : 'Microphone closed' }}</strong><span v-if="upNext">Next: {{ upNext.title }}</span></p>
      <div class="pr-cluster">
        <button type="button" class="pr-button" :data-tone="desk.view.value.live ? 'danger' : undefined" :disabled="seat.hold || cleared" @click="mic">{{ desk.view.value.live ? 'Close microphone' : 'Open microphone' }}</button>
        <button type="button" class="pr-button" :disabled="!current || seat.hold || cleared" @click="played">Mark played</button>
        <button type="button" class="pr-button" data-tone="paper" :disabled="!canStepBack || seat.hold || cleared" @click="stepBack">Step back</button>
      </div>
    </div>

    <div class="sharing" :class="{ holding: seat.hold }">
      <label class="pr-choice"><input v-model="seat.hold" type="checkbox"> Hold my changes</label>
      <p role="status">
        <template v-if="seat.hold">{{ desk.dirty.value }} {{ desk.dirty.value === 1 ? 'change' : 'changes' }} held here. The other desk cannot see {{ desk.dirty.value === 1 ? 'it' : 'them' }} yet.<template v-if="desk.behind.value"> The other desk has made changes too.</template></template>
        <template v-else-if="desk.status.value === 'memory'">Changes are not being saved. Keep this tab open.</template>
        <template v-else-if="desk.view.value.last">{{ desk.view.value.last.who }} {{ desk.view.value.last.what }}.</template>
        <template v-else>Changes are shared as you make them.</template>
      </p>
      <button v-if="desk.dirty.value && !conflictFields.length && !cleared" type="button" class="pr-button" @click="share">Share {{ desk.dirty.value === 1 ? 'change' : 'changes' }}</button>
    </div>

    <div v-if="cleared" class="pr-notice clash" data-tone="danger" role="alert">
      <h2 tabindex="-1">The other desk started a fresh evening</h2>
      <p>Your unshared changes belong to the old one and cannot be added. Load the fresh evening to carry on.</p>
      <button type="button" class="pr-button" @click="desk.discard()">Load the fresh evening</button>
    </div>
    <div v-for="field in conflictFields" :key="field" class="pr-notice clash" data-tone="danger" role="alert">
      <h2 tabindex="-1">{{ field === 'note' ? 'Both desks rewrote the note' : `Both desks changed the ${label(field)} hour` }}</h2>
      <p>Nothing has been lost. Choose which version to keep.<template v-if="field !== 'note'"> Marked items are in one version only, and the order may differ too.</template></p>
      <div class="versions">
        <section v-for="[who, mineSide] in [['Yours', true], ['The other desk’s', false]]" :key="who">
          <h3>{{ who }}<template v-if="field !== 'note'">, {{ clock(total(mineSide ? desk.view.value[field] : desk.conflicts.value[field])) }}</template></h3>
          <p v-if="field === 'note'">{{ (mineSide ? desk.view.value.note : desk.conflicts.value.note) || 'Empty note' }}</p>
          <ol v-else><li v-for="x in mineSide ? desk.view.value[field] : desk.conflicts.value[field]" :key="x.id"><mark v-if="only(x, mineSide ? desk.conflicts.value[field] : desk.view.value[field])">{{ x.title }}</mark><template v-else>{{ x.title }}</template></li></ol>
          <button type="button" class="pr-button" :data-tone="mineSide ? undefined : 'paper'" @click="decide(field, mineSide ? 'mine' : 'theirs')">{{ mineSide ? 'Keep mine' : 'Use theirs' }}</button>
        </section>
      </div>
    </div>

    <pr-split class="pr-split" :options="splitOptions">
      <div class="order">
        <pr-tabs class="pr-tabs" role="tablist" aria-label="Hour" :active="active" :options="tabOptions">
          <button v-for="h in HOURS" :id="'tab-' + h.key" :key="h.key" type="button" role="tab" :aria-controls="'panel-' + h.key">{{ h.label }}</button>
        </pr-tabs>
        <div v-for="h in evening" :id="'panel-' + h.key" :key="h.key" role="tabpanel" :aria-labelledby="'tab-' + h.key" class="hour">
          <div class="row-head"><h2 class="pr-heading sub">{{ h.showInfo.name }}</h2><button v-if="h.key === hour.key" id="add-item" type="button" class="pr-button" :disabled="cleared" @click="openForm($event)">Add an item</button></div>
          <label class="fill" :class="{ over: h.secs > 3600 }"><span>{{ minutes(h) }} of 60 minutes filled<template v-if="h.secs > 3600">. Lose {{ clock(h.secs - 3600) }} before the hour ends.</template></span><progress class="pr-progress" max="3600" :value="Math.min(3600, h.secs)"></progress></label>
          <TransitionGroup tag="ol" name="row" class="items">
            <li v-for="(x, i) in h.items" :id="'row-' + x.id" :key="x.id" :class="[x.kind, { done: x.played, now: current?.id === x.id }]">
              <span class="time">{{ x.at }}</span>
              <div class="what"><strong>{{ x.title }}</strong><span>{{ x.artist || KINDS[x.kind] }}, {{ clock(x.secs) }}</span></div>
              <span v-if="current?.id === x.id" class="pr-chip" data-tone="danger">On air</span>
              <span v-else-if="x.played" class="pr-chip" data-tone="success">Played</span>
              <span v-else-if="x.requestId" class="pr-chip" data-tone="sky">Request</span>
              <div v-if="!x.played && current?.id !== x.id" class="tools">
                <button type="button" class="tool" data-up :disabled="i === 0 || h.items[i - 1].played || h.items[i - 1].id === current?.id || cleared" :aria-label="'Move ' + x.title + ' earlier'" @click="move(x, -1)">▲</button>
                <button type="button" class="tool" data-down :disabled="i === h.items.length - 1 || cleared" :aria-label="'Move ' + x.title + ' later'" @click="move(x, 1)">▼</button>
                <button type="button" class="tool word" :disabled="cleared" :aria-label="'Edit ' + x.title" @click="openForm($event, x)">Edit</button>
                <button type="button" class="tool word" :disabled="cleared" :aria-label="'Remove ' + x.title" @click="remove(x)">Remove</button>
              </div>
            </li>
          </TransitionGroup>
          <p v-if="!h.items.length" class="pr-notice" data-tone="hint">This hour is empty. Add an item, or bring in a request from the pile.</p>
        </div>
      </div>
      <div role="separator" tabindex="0" aria-label="Resize the running order"></div>
      <aside class="side">
        <section class="pile" aria-labelledby="pile-title">
          <h2 id="pile-title" class="pr-heading sub" tabindex="-1">Request pile <span class="number">{{ waiting.length }}</span></h2>
          <p v-if="!waiting.length">The pile is clear. New slips from the <a href="#/request">request page</a> land here.</p>
          <ul>
            <li v-for="r in sorted" :key="r.id">
              <strong>{{ r.song }}</strong><span v-if="r.artist">{{ r.artist }}</span>
              <p v-if="r.message">“{{ r.message }}”</p>
              <p class="who">{{ r.name }}, {{ r.hour === 'any' ? 'any hour' : 'hoping for ' + label(r.hour) }}</p>
              <p class="pr-cluster"><button type="button" class="pr-button" data-tone="paper" :disabled="cleared" :aria-label="`Add ${r.song} to ${hour.label}`" @click="accept(r)">Add to {{ hour.label }}</button><button type="button" class="link" :aria-label="'Not tonight: ' + r.song" @click="decline(r)">Not tonight</button></p>
            </li>
          </ul>
          <details v-if="declined.length"><summary>Not tonight ({{ declined.length }})</summary>
            <ul><li v-for="r in declined" :key="r.id"><strong>{{ r.song }}</strong><button type="button" class="link" :aria-label="'Put back ' + r.song" @click="putBack(r)">Put back in the pile</button></li></ul>
          </details>
        </section>
        <section class="note">
          <label class="pr-field">Desk note<textarea v-model="noteDraft" class="pr-input" rows="3" maxlength="300" @input="typeNote"></textarea></label>
          <p v-if="noteStale" class="pr-error">The other desk changed this note while you were typing. Theirs says: “{{ desk.view.value.note || 'nothing' }}”</p>
          <p v-if="noteTouched" class="pr-cluster"><button type="button" class="pr-button" :disabled="cleared" @click="saveNote">{{ noteStale ? 'Replace with mine' : 'Save note' }}</button><button type="button" class="link" @click="dropNote">Discard</button></p>
        </section>
        <p><button type="button" class="link" @click="freshDialog.controller?.open()">Start a fresh evening</button></p>
      </aside>
    </pr-split>
    <p class="sr-only" role="status">{{ spoken }}</p>

    <pr-dialog ref="dialog"><dialog class="pr-dialog" aria-labelledby="item-title">
      <form class="item-form pr-stack" novalidate @submit.prevent="saveItem">
        <h2 id="item-title" class="pr-heading sub">{{ form.id ? 'Edit item' : 'Add an item' }}</h2>
        <fieldset class="hours"><legend>Kind</legend><label v-for="(text, k) in KINDS" :key="k" class="pr-choice"><input v-model="form.kind" type="radio" name="kind" :value="k"> {{ text }}</label></fieldset>
        <label class="pr-field">Title<input v-model="form.title" class="pr-input" name="title" :list="form.kind === 'song' ? 'tracks' : undefined" maxlength="80" autocomplete="off" autofocus :aria-invalid="errors.title ? 'true' : undefined" :aria-describedby="errors.title ? 'x-title' : undefined" @change="fill"><small v-if="errors.title" id="x-title">{{ errors.title }}</small></label>
        <datalist id="tracks"><option v-for="x in TRACKS" :key="x.id" :value="x.title">{{ x.artist }}</option></datalist>
        <label v-if="form.kind === 'song'" class="pr-field">Artist<input v-model="form.artist" class="pr-input" name="artist" maxlength="80" autocomplete="off" :aria-invalid="errors.artist ? 'true' : undefined" :aria-describedby="errors.artist ? 'x-artist' : undefined"><small v-if="errors.artist" id="x-artist">{{ errors.artist }}</small></label>
        <div class="pair">
          <label class="pr-field">Length<input v-model="form.length" class="pr-input" name="length" inputmode="text" autocomplete="off" :aria-invalid="errors.length ? 'true' : undefined" aria-describedby="x-length"><small id="x-length">{{ errors.length || 'Minutes and seconds' }}</small></label>
          <label class="pr-field">Hour<select v-model="form.hour" class="pr-input" name="hour"><option v-for="h in HOURS" :key="h.key" :value="h.key">{{ h.label }}</option></select></label>
        </div>
        <div class="pr-dialog-actions"><button type="button" class="pr-button" data-tone="paper" @click="dialog.controller.close()">Cancel</button><button class="pr-button">{{ form.id ? 'Save changes' : 'Add to the list' }}</button></div>
      </form>
    </dialog></pr-dialog>
    <pr-dialog ref="freshDialog"><dialog class="pr-dialog" aria-labelledby="fresh-title">
      <div class="pr-stack">
        <h2 id="fresh-title" class="pr-heading sub">Start a fresh evening?</h2>
        <p>The running order, the desk note and the played log go back to the original plan on both desks. Requests stay in the pile.</p>
        <div class="pr-dialog-actions"><button type="button" class="pr-button" data-tone="paper" @click="freshDialog.controller.close()">Keep this evening</button><button type="button" class="pr-button" data-tone="danger" @click="fresh">Start fresh</button></div>
      </div>
    </dialog></pr-dialog>
  </section>
</template>
