import { bindScene } from 'playroom-theme/scene-links'
import { discoveries } from 'playroom-theme/discoveries'
import { worlds } from 'playroom-theme/worlds'
import type { ConnectedProject } from 'playroom-theme/connected'
import 'playroom-theme/scene-links.js'
import 'playroom-theme/discoveries.js'

declare const project: ConnectedProject
const tour = worlds(document.body)
const scene = bindScene(document.createElement('pr-connected'), {
  project, world: tour, breakpoint: 410, root: document.body,
  onDiscover(key, seen) { if (key) seen.has(key) },
  change({ value }) { value.toFixed() },
})
const score: number = scene.discoveries.count
const controller = discoveries(['a', 'b'], { initial: ['b'], root: document })
const updated: boolean = controller.mark('a')
const bind: typeof bindScene = Playroom.bindScene
const track: typeof discoveries = Playroom.discoveries
scene.destroy()
controller.destroy()
