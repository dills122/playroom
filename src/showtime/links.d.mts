/** Each property names one choice. Linked views use the same set of string keys. */
export type ControlGroups = Record<string, HTMLElement | readonly HTMLElement[]>
export type Selection<G extends ControlGroups> = Readonly<{ [K in keyof G]: string }>
export interface SelectionChange<G extends ControlGroups> {
  readonly previous: Selection<G>
  /** Names of changed groups in declaration order. */
  readonly changed: readonly (keyof G & string)[]
  readonly source: HTMLElement
  /** Aborted on the next change, restoration or teardown. */
  readonly signal: AbortSignal
}
export interface LinkedControls<G extends ControlGroups> {
  /** Undefined until the participating components are ready. */
  readonly value: Selection<G> | undefined
  /** Update one or more choices together without writing browser history. */
  restore(next: Partial<Selection<G>>): boolean
  destroy(): void
}
export function linkControls<G extends ControlGroups>(
  groups: G,
  options?: {
    initial?: Partial<Selection<G>>
    /** The source is null for initialization, restoration and browser navigation. */
    render?: (value: Selection<G>, source: HTMLElement | null) => void
    /** Runs once after render for input that changed a selection. */
    onChange?: (value: Selection<G>, change: SelectionChange<G>) => void
    /** Optional address prefix. Group order is the order of keys in the address. */
    hash?: string
    signal?: AbortSignal
  }
): LinkedControls<G>
