<script setup>
import { computed, nextTick, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { HOURS, TRACKS, showById } from '../data.js'
import { me, newId, pile, requestState, say } from '../store.js'

const q = useRoute().query
const text = (v) => (typeof v === 'string' ? v.slice(0, 80) : '')
const blank = () => ({ song: '', artist: '', hour: 'any', name: me.view.value.name, message: '' })
const form = reactive({ ...blank(), song: text(q.song), artist: text(q.artist), hour: HOURS.some((h) => h.key === q.hour) ? q.hour : 'any' })
const errors = reactive({})
const editing = ref(null)
const sent = ref(null)
const busy = ref(false)
const failed = ref(false)
const summary = ref(null)
const formEl = ref(null)
const receipt = ref(null)

const mine = computed(() => pile.view.value.requests.filter((r) => me.view.value.mine.includes(r.id)).reverse())
const waiting = computed(() => mine.value.filter((r) => requestState(r).key === 'waiting'))

function check() {
  for (const k of Object.keys(errors)) delete errors[k]
  if (!form.song.trim()) errors.song = 'Tell us which song you want.'
  if (!form.name.trim()) errors.name = 'Give a name we can read out. A first name is plenty.'
  if (form.message.length > 140) errors.message = `Keep the message to 140 characters. It is ${form.message.length} now.`
  const same = waiting.value.find((r) => r.id !== editing.value && r.song.toLowerCase() === form.song.trim().toLowerCase())
  if (same) errors.song = `You already have “${same.song}” waiting. Change that one instead.`
  if (!editing.value && waiting.value.length >= 3) errors.limit = 'Three requests can wait at once. Withdraw one below to make room.'
  return !Object.keys(errors).length
}
async function send() {
  sent.value = null
  failed.value = false
  if (!check()) {
    await nextTick()
    summary.value?.focus()
    return
  }
  busy.value = true
  const row = { song: form.song.trim(), artist: form.artist.trim(), hour: form.hour, name: form.name.trim(), message: form.message.trim() }
  const id = editing.value || newId('r')
  const wasEditing = !!editing.value
  const ok = await pile.append('requests', (list) => {
    const at = list.findIndex((r) => r.id === id)
    if (at < 0) list.push({ id, ...row })
    else list[at] = { id, ...row }
  })
  await me.edit((d) => {
    d.name = row.name
    if (!d.mine.includes(id)) d.mine.push(id)
  })
  busy.value = false
  failed.value = !ok
  sent.value = { ...row, id, wasEditing }
  editing.value = null
  Object.assign(form, blank())
  await nextTick()
  receipt.value?.focus()
}
async function change(r) {
  editing.value = r.id
  sent.value = null
  Object.assign(form, { song: r.song, artist: r.artist, hour: r.hour, name: r.name, message: r.message })
  for (const k of Object.keys(errors)) delete errors[k]
  await nextTick()
  formEl.value.querySelector('input').focus()
}
function stop() {
  editing.value = null
  Object.assign(form, blank())
}
async function withdraw(r) {
  if (editing.value === r.id) stop()
  if (sent.value?.id === r.id) sent.value = null
  await pile.append('requests', (list) => {
    const at = list.findIndex((x) => x.id === r.id)
    if (at >= 0) list.splice(at, 1)
  })
  document.querySelector('#mine-title')?.focus()
  say(`“${r.song}” withdrawn`, { action: { label: 'Undo', run: () => pile.append('requests', (list) => { if (!list.some((x) => x.id === r.id)) list.push(r) }) } })
}
const hourName = (key) => (key === 'any' ? 'whenever it fits' : HOURS.find((h) => h.key === key).label + ', ' + showById(HOURS.find((h) => h.key === key).show).name)
function fillArtist() {
  const known = TRACKS.find((x) => x.title.toLowerCase() === form.song.trim().toLowerCase())
  if (known && !form.artist.trim()) form.artist = known.artist
}
</script>
<template>
  <section class="page">
    <div class="page-head"><h1 class="pr-heading" tabindex="-1">Ask for a song</h1><p>Requests land on the producer’s desk straight away. Nobody pays, and nobody promises.</p></div>
    <div class="pr-sidebar request-layout">
      <div class="pr-stack">
        <div v-if="sent" ref="receipt" class="pr-notice" :data-tone="failed ? 'warning' : 'success'" tabindex="-1" role="status">
          <p><strong>{{ sent.wasEditing ? 'Request changed.' : 'Your request is in.' }}</strong> “{{ sent.song }}”<template v-if="sent.artist"> by {{ sent.artist }}</template>, for {{ hourName(sent.hour) }}.</p>
          <p v-if="failed">It could not be saved to this browser, so it will disappear when you close the tab.</p>
          <p v-else>Watch its progress in your requests, or <a href="#/">see tonight’s desk</a>.</p>
        </div>
        <form ref="formEl" class="slip pr-stack" novalidate @submit.prevent="send">
          <h2 class="slip-title">{{ editing ? 'Change your request' : 'Request slip' }}</h2>
          <div v-if="Object.keys(errors).length" ref="summary" class="pr-error" role="alert" tabindex="-1">
            <p>Please check the slip:</p>
            <ul><li v-for="(e, k) in errors" :key="k">{{ e }}</li></ul>
          </div>
          <label class="pr-field">Song title
            <input v-model="form.song" class="pr-input" name="song" list="songs" maxlength="80" autocomplete="off" required :aria-invalid="errors.song ? 'true' : undefined" :aria-describedby="errors.song ? 'e-song' : undefined" @change="fillArtist">
            <small v-if="errors.song" id="e-song">{{ errors.song }}</small>
          </label>
          <datalist id="songs"><option v-for="x in TRACKS" :key="x.id" :value="x.title">{{ x.artist }}</option></datalist>
          <label class="pr-field">Artist, if you know it<input v-model="form.artist" class="pr-input" name="artist" maxlength="80" autocomplete="off"></label>
          <fieldset class="hours"><legend>When would you like it?</legend>
            <label class="pr-choice"><input v-model="form.hour" type="radio" name="hour" value="any"> Any hour</label>
            <label v-for="h in HOURS" :key="h.key" class="pr-choice"><input v-model="form.hour" type="radio" name="hour" :value="h.key"> {{ h.label }}</label>
          </fieldset>
          <label class="pr-field">Name to read out
            <input v-model="form.name" class="pr-input" name="name" maxlength="40" autocomplete="off" required :aria-invalid="errors.name ? 'true' : undefined" :aria-describedby="errors.name ? 'e-name' : undefined">
            <small v-if="errors.name" id="e-name">{{ errors.name }}</small>
          </label>
          <label class="pr-field">Message, optional
            <textarea v-model="form.message" class="pr-input" name="message" rows="3" :aria-invalid="errors.message ? 'true' : undefined" aria-describedby="e-message"></textarea>
            <small id="e-message">{{ errors.message || `${form.message.length} of 140 characters. Read on air, so no addresses or phone numbers.` }}</small>
          </label>
          <p class="pr-cluster"><button class="pr-button" :disabled="busy">{{ editing ? 'Save changes' : 'Send to the desk' }}</button><button v-if="editing" type="button" class="pr-button" data-tone="paper" @click="stop">Keep it as it was</button></p>
        </form>
      </div>
      <section class="mine" aria-labelledby="mine-title">
        <h2 id="mine-title" class="pr-heading sub" tabindex="-1">Your requests</h2>
        <p v-if="!mine.length">Nothing asked for yet. Slips you send from this browser are listed here with their progress.</p>
        <ul class="wall">
          <li v-for="r in mine" :key="r.id">
            <div><strong>{{ r.song }}</strong><span v-if="r.artist"> by {{ r.artist }}</span><p class="who">For {{ hourName(r.hour) }}</p>
              <p v-if="requestState(r).item && !requestState(r).item.played">Planned for {{ requestState(r).item.at }}.</p>
              <p v-if="requestState(r).key === 'waiting'" class="pr-cluster"><button type="button" class="link" :aria-label="'Change ' + r.song" @click="change(r)">Change</button><button type="button" class="link" :aria-label="'Withdraw ' + r.song" @click="withdraw(r)">Withdraw</button></p></div>
            <span class="pr-chip" :data-tone="requestState(r).tone">{{ requestState(r).text }}</span>
          </li>
        </ul>
      </section>
    </div>
  </section>
</template>
