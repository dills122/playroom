export interface Discoveries {
  readonly count: number
  readonly total: number
  /** A copy, in discovery order. */
  readonly keys: string[]
  has(key: string): boolean
  /** True only for the first visit to a known key. */
  mark(key: string): boolean
  reset(): void
  refresh(): void
  destroy(): void
}
export interface DiscoveryOptions {
  root?: Element | Document | ShadowRoot
  initial?: Iterable<string>
  onChange?: (key: string | null, state: Discoveries) => void
  signal?: AbortSignal
}
export function discoveries(keys: Iterable<string>, options?: DiscoveryOptions): Discoveries
