type DestinationBase = { id: string; title: string }
export type Destination = DestinationBase &
  (
    | { kind: 'room'; text?: string; next?: string }
    | { kind: 'dialog'; text?: string }
    | { kind: 'link'; href: string }
    | { kind: 'activity' }
  )
export interface WorldOptions {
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
  go(id: string): boolean
  open(id: string): boolean
  back(): void
  destroy(): void
}
export function validateDestinations(entries: unknown, existing?: Iterable<string>): Destination[]
export function worlds(root: HTMLElement, options?: WorldOptions): World
