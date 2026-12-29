/** Each property names one choice. Linked views use the same set of string keys. */
export type ControlGroups = Record<string, HTMLElement | readonly HTMLElement[]>
export type Selection<G extends ControlGroups> = Readonly<{ [K in keyof G]: string }>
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
    /** Optional address prefix. Group order is the order of keys in the address. */
    hash?: string
    signal?: AbortSignal
  }
): LinkedControls<G>
