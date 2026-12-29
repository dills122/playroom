export type MotionResult = 'finished' | 'skipped' | 'cancelled'
export interface MotionStop {
  group: Element
  active: boolean
}
export interface MotionSkip extends MotionStop {
  reason: 'instant' | 'reduced' | 'stationary' | 'seek'
}
export interface MotionOptions {
  /** Selector for groups under the root. Use non-overlapping groups. */
  groups: string
  /** Selector within each group. By default the group itself moves. */
  parts?: string
  /** One CSS longhand property. Defaults to transform. */
  property?: string
  /** Class that describes the active pose. Defaults to open. */
  activeClass?: string
  /** Milliseconds between groups. Defaults to zero. */
  stagger?: number
  onStop?(stop: MotionStop): void
  onSkip?(skip: MotionSkip): void
  signal?: AbortSignal
}
export interface MotionController {
  readonly duration: number
  readonly currentTime: number
  update(
    active: boolean | ((group: Element, index: number) => boolean),
    options?: { stagger?: number; instant?: boolean }
  ): Promise<MotionResult>
  pause(): void
  /** Pause and preview an offset in milliseconds within an active request. */
  seek(ms: number): void
  play(): void
  /** Apply all requested poses silently and settle as skipped. */
  finish(): void
  /** Retain requested classes and settle as cancelled without callbacks. */
  cancel(): void
  destroy(): void
}
export function coordinateMotion(root: Element, options: MotionOptions): MotionController
