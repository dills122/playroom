export interface SequenceOptions<T> {
  items: ArrayLike<T> | (() => ArrayLike<T>)
  previous?: HTMLButtonElement | null
  next?: HTMLButtonElement | null
  position?: HTMLElement | null
  caption?: HTMLElement | null
  change?: (item: T, index: number) => void
  end?: 'wrap' | 'replay' | (() => void)
  initial?: number | false
  last?: string
  format?: (position: number, total: number) => string
}
export interface SequenceController {
  readonly index: number
  select(index?: number, options?: { silent?: boolean }): void
  reset(): void
  previous(): void
  next(): void
  destroy(): void
}
export function sequence<T>(options: SequenceOptions<T>): SequenceController
