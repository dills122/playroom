export type PlacementOption = { name: string } & (
  | { x: number; y: number; offsetX?: never; offsetY?: never }
  | { offsetX?: number; offsetY?: number; x?: never; y?: never }
)
export interface PlacementAttempt {
  name: string
  /** Center and measured bounds in local CSS pixels. */
  x: number
  y: number
  width: number
  height: number
  reason: 'clear' | 'outside' | 'center' | 'target' | 'obstacle' | 'overlap'
  blocker?: string
}
export interface PlacementResult {
  name: string
  key?: string
  attempts: PlacementAttempt[]
}
export interface PlacementOptions {
  /** Fixed x/y use board fractions. Offsets use fractions of the target's bounds. */
  alternatives?: PlacementOption[]
  /** Clearance in CSS pixels. Defaults to 4. */
  gap?: number
  /** Focus destination if the link has to be hidden. Defaults to the paired directory item. */
  fallback?: HTMLElement
  onChange?: (result: PlacementResult) => void
}
declare const policy: unique symbol
export type PlacementPolicy = { readonly [policy]: true }
export function safePlacement(options?: PlacementOptions): PlacementPolicy
