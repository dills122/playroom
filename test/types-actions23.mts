import { sceneAction, sceneActions, sceneInteractions, type SceneAction } from 'playroom-theme/scene-actions'
import 'playroom-theme/scene-actions.js'
import { worlds, type Activation } from 'playroom-theme/worlds'
import { bindDialogs } from 'playroom-theme/dialogs'
import { bindScene } from 'playroom-theme/scene-links'
import type { ConnectedProject } from 'playroom-theme/connected'

declare const project: ConnectedProject
const root = document.body
function onActivate({ key, id, opener, discovery }: Activation) {
  opener?.focus()
  return [key, id, discovery].join('/')
}
const world = worlds(root, { onActivate })
const plan = sceneActions(project, world.home)
const result: SceneAction | null = sceneAction(project, 'wide', plan.wide[0].key)
world.go('reader', { key: 'art', discovery: 'post', opener: root })
world.discovered.map(item => item.toUpperCase())
bindDialogs(root, { onActivate })
const options = { project, root, world }
const actions = sceneInteractions(project, options)
actions.activate(project.wide.layers[0], root)
actions.destroy()
bindScene(document.createElement('pr-connected'), {
  ...options,
  onSelect(action) { action.destination?.toUpperCase() },
  change(report) { if (report.variant === 'tall') report.value.toFixed() },
})
const single: typeof sceneAction = Playroom.sceneAction
const both: typeof sceneActions = Playroom.sceneActions
const create: typeof sceneInteractions = Playroom.sceneInteractions
