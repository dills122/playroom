import type { ConnectedOptions, ConnectedProject } from './connected.mjs'
import type { World } from './worlds.mjs'
import type { Discoveries, DiscoveryOptions } from './discoveries.mjs'

export interface SceneLinkOptions extends ConnectedOptions {
  project: ConnectedProject
  root?: Document | ShadowRoot | Element
  world?: Pick<World, 'go'> & Partial<Pick<World, 'visited' | 'home'>>
  onDiscover?: DiscoveryOptions['onChange']
  onError?: (message: string) => void
  signal?: AbortSignal
}
export interface SceneBinding {
  readonly discoveries: Discoveries
  refresh(): void
  destroy(): void
}
export function bindScene(map: HTMLElement, options: SceneLinkOptions): SceneBinding
