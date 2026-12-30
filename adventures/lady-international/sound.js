// Bundle short cues with the app, so the first click also works offline.
import safe from './sound/office/safe.mp3'
import phone from './sound/office/phone.mp3'
import chart from './sound/office/chart.mp3'
import folder from './sound/office/folder.mp3'
import cat from './sound/office/cat.mp3'
import button from './sound/office/button.mp3'
import twinkle from './sound/office/twinkle.mp3'
import warsaw from './sound/films/warsaw.vtt'
import budapest from './sound/films/budapest.vtt'
import prague from './sound/films/prague.vtt'

const captionText = {warsaw, budapest, prague}
export const effects = {safe, phone, chart, folder, cat, button, twinkle}

let lastFilm, captionsUrl
export function setCaptions(track, id) {
  if (id === lastFilm) return
  const selected = track.track.mode
  if (captionsUrl) URL.revokeObjectURL(captionsUrl)
  captionsUrl = URL.createObjectURL(new Blob([captionText[id]], {type:'text/vtt'}))
  track.src = captionsUrl
  track.track.mode = selected
  lastFilm = id
}
