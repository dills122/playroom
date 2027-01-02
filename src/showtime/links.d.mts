import type { PlayroomTags } from '../../dist/elements.mjs'

/** A known selectable control, or an untyped host that will be checked at runtime. */
export type SelectionControl = HTMLSelectElement
  | PlayroomTags['pr-picker' | 'pr-select' | 'pr-connected' | 'pr-sequence' | 'pr-tabs']
  | (HTMLElement & { readonly control?: never; readonly controller?: never })

/** Each property names one choice. Linked views use the same set of string keys. */
export type ControlGroups = Record<string, SelectionControl | readonly SelectionControl[]>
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
    /** With hash, called only when the browser delays or refuses a write.
     * A pending write follows the latest choice. Ready ends the wait, including
     * cancellation by a restore or navigation. Failed ends bounded retries. */
    onAddress?: (status: 'pending' | 'ready' | 'failed') => void
    signal?: AbortSignal
  }
): LinkedControls<G>
