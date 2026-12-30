// Layout Lab project format. Keep scene-specific actions separate from the
// shared boxes. The exported visitor page needs only the resolved layouts.
const mapArt = { sample: lanternCove, night: lanternNight, room: lanternRoom }
const mapEffects = ['none','fade','wipe','split','curtain']
const maxScenes = 12
function singleScene(map) {
  return { start: 's1', effect: 'curtain', duration: 300,
    scenes: [{ ...map, id: 's1', layout: 's1' }] }
}
function exampleJourney(day) {
  const project = singleScene(day)
  const dusk = project.scenes[0]
  const night = { ...dusk, title: 'Moonlight Cove', art: lanternNight, id: 's3',
    regions: dusk.regions.map(r => ({ ...r })) }
  dusk.regions[0].to = 's2'
  dusk.regions[1].to = 's3'
  night.regions[0].to = 's2'
  night.regions[1].to = 's1'
  night.regions[2].note = 'The crew is asleep. Their little red sail is the last splash of color on the water.'
  project.scenes.push({
    id: 's2', title: 'The lantern room', art: lanternRoom, width: 900, height: 510, layout: 's2',
    regions: [
      { id: 'r1', kind: 'target', label: 'Porthole', x: 57, y: 6, w: 34, h: 60,
        note: 'There’s a whole cove behind that window.', to: 's3' },
      { id: 'r2', kind: 'target', label: 'Keeper’s log', x: 8, y: 52, w: 44, h: 40,
        note: 'Three quick flashes, then a pause. The boat is home. Good night, Lantern Cove!' },
      { id: 'r3', kind: 'target', label: 'Treasure map', x: 14, y: 9, w: 24, h: 35,
        note: 'Where the journey began.', to: 's1' },
      { id: 'r4', kind: 'spot', label: 'Counter', x: 73, y: 85 },
    ],
  }, night)
  return project
}

function shareBoxes(project, edited) {
  for (const scene of project.scenes) {
    if (scene === edited || scene.layout !== edited.layout) continue
    const old = new Map(scene.regions.map(r => [r.id, r]))
    scene.regions = edited.regions.map(({ note, link, to, ...box }) => {
      if (box.kind !== 'target') return box
      const action = old.get(box.id)
      return { ...box, note: action?.note ?? note, link: action?.link, to: action?.to }
    })
  }
}

// A cycle is fine. Every stop has Back, even when no target links home.
function checkJourney({ start, scenes }) {
  const missing = []
  const seen = new Set([start])
  const links = new Map()
  for (const scene of scenes) {
    links.set(scene.id, [])
    for (const r of scene.regions) {
      if (!r.to) continue
      if (scenes.some(dest => dest.id === r.to)) links.get(scene.id).push(r.to)
      else missing.push(scene.title + ' → ' + r.label + ' needs a new destination.')
    }
  }
  for (const id of seen) for (const to of links.get(id)) seen.add(to)
  const unreachable = scenes.filter(scene => !seen.has(scene.id))
    .map(s => 'No path to ' + s.title + '. Link a target to it from a reachable scene.')
  return { missing, unreachable, count: seen.size }
}

function packJourney(project, active) {
  const pictures = []
  const scenes = project.scenes.map(({ art, ...scene }) => {
    const src = Object.keys(mapArt).find(key => mapArt[key] === art) ?? art
    if (!pictures.includes(src)) pictures.push(src)
    return { ...scene, picture: pictures.indexOf(src) }
  })
  return { format: 'playroom-picture-map', version: 2, ...project, active, scenes, pictures }
}

// Validate all scenes before replacing the open project. Rebuild fields from
// scratch and only resolve built-in drawings by name or validated raster data.
async function unpackJourney(raw, { readArt, cleanText, pageLink, kinds }) {
  if (raw.format !== 'playroom-picture-map' || ![1,2].includes(raw.version)) throw Error()
  const legacy = raw.version === 1
  if (legacy) raw = packJourney(singleScene(raw), 's1')
  const { scenes, pictures, start, active = start, duration, effect } = raw
  if (!Array.isArray(scenes) || !scenes.length || scenes.length > maxScenes ||
      !Array.isArray(pictures) || !pictures.length || pictures.length > scenes.length ||
      !mapEffects.includes(effect) || !Number.isInteger(duration) || duration < 100 ||
      duration > 700 || duration % 50) throw Error()
  const valid = id => typeof id === 'string' && /^s[1-9]\d{0,6}$/.test(id)
  const ids = new Set(scenes.map(s => s.id))
  if (ids.size !== scenes.length || !ids.has(start) || !ids.has(active)) throw Error()
  const images = []
  for (const src of pictures) {
    if (typeof src !== 'string' || src.length > 5_333_400) throw Error()
    images.push(Object.hasOwn(mapArt, src) ?
      { art: mapArt[src], width: 900, height: 510 } : await readArt(src))
  }
  const layouts = new Map()
  const maps = scenes.map(({ id, layout, title, picture, regions }) => {
    if (!valid(id) || !valid(layout) || !Number.isInteger(picture) || !images[picture] ||
        !Array.isArray(regions) || regions.length > 100 || !regions.some(r => r.kind === 'target')) throw Error()
    const regionIds = new Set()
    const boxes = regions.map(({ id: key, kind, label, note, link, to, x, y, w, h }, i) => {
      if (typeof kind !== 'string' || !Object.hasOwn(kinds, kind) ||
        ![x,y].every(n => Number.isFinite(n) && n >= 0 && n <= 100)) throw Error()
      const regionId = legacy ? 'r' + (i + 1) : key
      if (typeof regionId !== 'string' || !/^r[1-9]\d{0,6}$/.test(regionId) || regionIds.has(regionId)) throw Error()
      regionIds.add(regionId)
      const item = { id: regionId, kind, label: cleanText(label, 52), x, y }
      if (kind === 'target') {
        item.note = cleanText(note, 600)
        if (link !== undefined) item.link = pageLink(link)
        if (to !== undefined) {
          if (!valid(to) || to === id) throw Error()
          item.to = to
        }
      }
      if (kind !== 'spot') {
        if (![w,h].every(n => Number.isFinite(n) && n >= 2) || x + w > 100.001 || y + h > 100.001) throw Error()
        Object.assign(item, { w, h })
      }
      return item
    })
    const signature = JSON.stringify(boxes.map(({ note, link, to, ...box }) => box))
    if (layouts.has(layout) && layouts.get(layout) !== signature) throw Error()
    layouts.set(layout, signature)
    return { id, layout, title: cleanText(title, 60), regions: boxes, ...images[picture] }
  })
  return { project: { start, effect, duration, scenes: maps }, active }
}
