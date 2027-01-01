import type { Activation, ActivationOptions } from './activation.mjs'
export type { Activation, ActivationOptions } from './activation.mjs'
type DestinationBase = { id: string; title: string }
export type Destination = DestinationBase &
  (
    | { kind: 'room'; text?: string; next?: string }
    | { kind: 'dialog'; text?: string }
    | { kind: 'link'; href: string }
    | { kind: 'activity'; text?: string }
  )
export interface WorldOptions {
  /** Abort to destroy the world and release its history claim. */
  signal?: AbortSignal
  /** Accepted activations only. Initial display and history restoration are silent. */
  onActivate?: (event: Activation) => void
  /** Name a site to persist its visits on this device. */
  id?: string
  /** Set false for an embedded experience without URL changes. */
  history?: boolean
  /** Fallback when a dialog closes and its original opener can no longer receive focus. */
  returnTarget?: (id: string) => HTMLElement | null | undefined
  destinations?: Destination[]
  activities?: Record<string, (world: World) => void>
}
export interface World {
  readonly current: string
  readonly home: string
  readonly visited: string[]
  readonly discovered: string[]
  go(id: string, options?: ActivationOptions): boolean
  open(id: string, options?: ActivationOptions): boolean
  back(): void
  destroy(): void
}
export function validateDestinations(entries: unknown, existing?: Iterable<string>): Destination[]
export function worlds(root: HTMLElement, options?: WorldOptions): World
