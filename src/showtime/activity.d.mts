export type ActivityState =
  'ready' | 'instructions' | 'playing' | 'paused' | 'complete' | (string & {})
export interface ActivityOptions<T> {
  start?: HTMLElement | null
  play?: () => void
  change?: (state: ActivityState, detail?: T) => void
  focus?: HTMLElement | null | (() => HTMLElement | null | undefined)
  replay?: string
}
export interface ActivityController<T> {
  /** null after destruction. */
  readonly state: ActivityState | null
  set(state: ActivityState, detail?: T): void
  start(): void
  reset(): void
  pause(): void
  resume(): void
  finish(result?: T): void
  delay(callback: () => void, ms: number): void
  frame(callback: FrameRequestCallback): void
  destroy(): void
}
export function activity<T = unknown>(
  root: HTMLElement,
  options?: ActivityOptions<T>,
): ActivityController<T>
