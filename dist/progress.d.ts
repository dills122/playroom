declare namespace Progress {
  type SaveStatus = 'empty' | 'saved' | 'memory' | 'invalid' | 'conflict' | 'partial'
  interface Slot<T extends object> {
    /** The same object is updated in place when the slot is reset. */
    readonly data: T
    readonly restored: boolean
    readonly status: SaveStatus
    readonly conflicts: Readonly<Partial<T>>
    /** Use this tab's value on the next save, unless another change intervenes. */
    keep(field: keyof T): void
    /** False on partial writes too. Inspect status and conflicts. */
    save(): boolean
    /** Serialize writes from cooperating tabs with Web Locks where available. */
    saveAsync(): Promise<boolean>
    reset(): boolean
    resetAsync(): Promise<boolean>
    /** Replace unsaved edits with the latest stored record, preserving array identity. */
    refresh(): boolean
  }
  function saveSlot<T extends object>(
    key: string,
    initial: T,
    options?: {
      storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null
      /** Transform a parsed stored record before validation, including refresh and
       * concurrent writes. Synchronous and read-only. Throw on unfamiliar data
       * to preserve it until a valid refresh or an explicit reset. */
      migrate?: (stored: unknown) => T
      validate?: (value: T) => boolean
      notice?: HTMLElement | null
      /** These unordered arrays contain unique string or safe integer IDs. */
      sets?: readonly { [K in keyof T]-?: T[K] extends readonly (string | number)[] ? K : never }[keyof T][]
      /** Allow the last writer to win for independent preferences. */
      latest?: readonly (keyof T)[]
      /** Called on initialization and whenever the save status changes. */
      onStatus?: (status: SaveStatus) => void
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
