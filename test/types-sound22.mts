import { sound, type SoundController, type MediaResult } from 'playroom-theme/sound'
import 'playroom-theme/sound.js'

const audio: SoundController = sound(document.body, {
  preference: 'test',
  media: document.createElement('video'),
  effects: { button: 'button.mp3' },
  onChange(enabled) { document.body.toggleAttribute('data-muted', !enabled) },
  onMotionChange(reduced) { document.body.toggleAttribute('data-stills', reduced) },
  signal: new AbortController().signal
})
const result: MediaResult = await audio.playMedia({ force: true })
const ok: boolean = await audio.cue('button')
audio.setEnabled(ok && result === 'playing')
audio.pause()
audio.stop()
audio.destroy()
Playroom.sound(document.body).destroy()

// @ts-expect-error Pass the media element itself, not an ID.
sound(document.body, { media: 'film' })
// @ts-expect-error Keys refer to URLs.
sound(document.body, { effects: { button: false } })
