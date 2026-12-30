import type { ConnectedOptions, ConnectedProject } from './connected.mjs'
import type { InteractionOptions } from './scene-actions.mjs'
import type { Discoveries } from './discoveries.mjs'
export interface SceneLinkOptions extends ConnectedOptions, InteractionOptions {
  project: ConnectedProject
}
export interface SceneBinding {
  readonly discoveries: Discoveries
  refresh(): void
  destroy(): void
}
export function bindScene(map: HTMLElement, options: SceneLinkOptions): SceneBinding
