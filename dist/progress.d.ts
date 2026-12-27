declare namespace Progress {
  type SaveStatus = 'empty' | 'saved' | 'memory' | 'invalid'
  interface Slot<T extends object> {
    /** The same object is updated in place when the slot is reset. */
    readonly data: T
    readonly restored: boolean
    readonly status: SaveStatus
    save(): boolean
    reset(): boolean
  }
  function saveSlot<T extends object>(
    key: string,
    initial: T,
    options?: {
      storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null
      validate?: (value: T) => boolean
      notice?: HTMLElement | null
    },
  ): Slot<T>
  function indices(list: unknown, size: number): list is number[]
  interface Path {
    select(index: number): boolean
    done: number[]
    readonly current: number
    /** Returns -1 when no open, incomplete stop remains. */
    readonly next: number
    complete(index?: number): boolean
    reset(): void
    destroy(): void
  }
  function path(
    root: HTMLElement,
    options?: {
      labels?: readonly string[]
      done?: number[]
      ordered?: boolean
      total?: HTMLElement | null
      unit?: string
      progress?: HTMLProgressElement | null
      onSelect?: (index: number) => void
    },
  ): Path
  function pages(
    container: HTMLElement,
    options?: {
      resolve?: (hash: string) => string
      change?: (name: string, hash: string, panel: HTMLElement) => void
    },
  ): () => void
}
export = Progress
