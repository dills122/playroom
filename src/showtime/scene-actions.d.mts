import type { ConnectedProject, Layer, Variant } from './connected.mjs'
import type { World } from './worlds.mjs'
import type { Discoveries, DiscoveryOptions } from './discoveries.mjs'
export interface SceneAction {
  key: string
  label: string
  destination: string | null
  discovery: string | null
}
export interface SceneActions {
  wide: SceneAction[]
  tall: SceneAction[]
  keys: string[]
}
export interface InteractionOptions {
  root?: Document | ShadowRoot | Element
  world?: Pick<World, 'go'> & Partial<Pick<World, 'home' | 'visited' | 'discovered'>>
  onDiscover?: DiscoveryOptions['onChange']
  onError?: (message: string) => void
  onSelect?: (action: SceneAction) => void
  signal?: AbortSignal
}
export interface SceneInteractions {
  activate(layer: Layer, opener?: HTMLElement | null): boolean
  readonly discoveries: Discoveries
  destroy(): void
}
export function sceneAction(project: ConnectedProject, variant: Variant, key: string, home?: string): SceneAction | null
export function sceneActions(project: ConnectedProject, home?: string): SceneActions
export function sceneInteractions(project: ConnectedProject, options?: InteractionOptions): SceneInteractions
