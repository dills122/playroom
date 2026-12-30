import { sceneActions } from 'playroom-theme/scene-actions'
import { project } from './map.js'

// Reef and Cave share a window. Cave still earns its own stamp.
export const chart = structuredClone(project)
for (const frame of [chart.wide, chart.tall]) {
  const cave = frame.layers.find(layer => layer.key === 'Cave')
  cave.destination = 'Reef'
  cave.discovery = 'anglerfish'
}

// Both layouts have the same four signs. Use their links for the stamp book too.
export const notes = sceneActions(chart).wide.map(sign => ({
  ...project.destinations.find(note => note.id === sign.key),
  ...sign
}))
export const windows = [...new Set(notes.map(note => note.destination))]
chart.destinations = chart.destinations.filter(note => windows.includes(note.id))
