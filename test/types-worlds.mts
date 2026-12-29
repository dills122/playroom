import { worlds, validateDestinations, type Destination } from 'playroom-theme/worlds'
import { auditFrames, copyLayerFields, type ConnectedProject } from 'playroom-theme/connected'
declare const project: ConnectedProject
const routes: Destination[] = validateDestinations([{ id: 'lab', kind: 'room', title: 'The lab' }])
const view = worlds(document.body, {
  destinations: routes,
  activities: { lab: (api) => api.go('home') },
})
const result = auditFrames(project, { destinations: routes.map((r) => r.id) })
for (const change of result.changes) copyLayerFields(project, 'wide', change.key, change.fields)
view.go('lab')
view.open('about')
view.destroy()
// @ts-expect-error An external link requires an address.
const broken: Destination = { id: 'web', kind: 'link', title: 'Web' }
