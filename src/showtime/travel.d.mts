export type TravelState = 'idle' | 'leaving' | 'waiting' | 'arriving'
export interface TravelContext {
  /** Null on the destination of a full document navigation. */
  readonly link: HTMLAnchorElement | null
  readonly url: URL
  /** Aborted on cancel, cleanup or completion. Stop owned effects and ignore late work. */
  readonly signal: AbortSignal
}
export interface Departure extends TravelContext {
  readonly link: HTMLAnchorElement
}
export interface TravelOptions {
  /** A selector matching the anchor itself. Defaults to a[data-trip]. */
  selector?: string
  /** Shared sessionStorage key for the one-use arrival marker. Defaults to playroom.travel. */
  key?: string
  /** Maximum blocking time in milliseconds, including effects and navigation. Defaults to 15000. */
  timeout?: number
  /** Detached decorative element displayed inside the native modal. */
  cover?: HTMLElement
  label?: string
  cancelLabel?: string
  /** Should the effects run? Defaults to respecting prefers-reduced-motion. */
  enabled?: () => boolean
  /** Returning false or rejecting keeps the visitor on the current page. */
  save?: (context: Departure) => boolean | void | PromiseLike<boolean | void>
  leave?: (context: Departure) => unknown
  /** Supply for a host-managed trip. Resolving starts arrival. Defaults to location.assign. */
  navigate?: (context: Departure) => unknown
  arrive?: (context: TravelContext) => unknown
  /** Stable, non-sensitive opener ID for full-page Back. Supply both callbacks. */
  returnKey?: (link: HTMLAnchorElement) => string | null | undefined
  /** Resolve an opener on a rebuilt page. Never evaluated as a selector. */
  returnTarget?: (key: string) => HTMLElement | null | undefined
  reset?: () => void
  onError?: (error: unknown) => void
  onState?: (state: TravelState) => void
  signal?: AbortSignal
}
export interface TravelController {
  readonly state: TravelState
  cancel(): void
  destroy(): void
}
export function travel(root: Document | Element, options?: TravelOptions): TravelController
