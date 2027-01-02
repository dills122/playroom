export type AutoLinkRoot = Document | Element | ShadowRoot

interface AutoLinkIdentity {
  readonly name: string
  /** Nearest data-pr-scope element, or the owner passed to autoLinks. */
  readonly scope: AutoLinkRoot
  readonly controls: readonly HTMLElement[]
}

export interface ReadyLinkGroup extends AutoLinkIdentity {
  readonly status: 'ready'
  readonly value: string
  readonly message: undefined
}
export type AutoLinkGroup = ReadyLinkGroup | (AutoLinkIdentity & {
  readonly status: 'waiting' | 'error'
  readonly value: undefined
  readonly message: string
})

export interface AutoLinkRender {
  readonly name: string
  readonly scope: AutoLinkRoot
  readonly value: string
  /** Null on initial paint, recovery or silent restoration. */
  readonly source: HTMLElement | null
}

export interface AutoLinkChange extends AutoLinkRender {
  readonly previous: string
  readonly source: HTMLElement
  /** Kept across partner replacement while the same choice and a partner survive. Aborted on superseding input, restore, loss of the group or teardown. */
  readonly signal: AbortSignal
}

export interface AutoLinks {
  /** A new snapshot on each read. */
  readonly groups: readonly AutoLinkGroup[]
  /**
   * Silently repaint a ready group. Without a scope, this and the methods below
   * use the root's group, or else the only group with that name. A name in
   * several scopes needs one.
   */
  restore(name: string, value: string, scope?: AutoLinkRoot): boolean
  /** Run once when a group is usable, including after late registration. Returns a cancellation function. */
  whenReady(name: string, callback: (group: ReadyLinkGroup) => void, scope?: AutoLinkRoot): () => void
  /** Reconcile one group after committing DOM changes. Check status before reading value. */
  refresh(name: string, scope?: AutoLinkRoot): AutoLinkGroup
  refresh(): void
  destroy(): void
}

/** Link controls marked data-pr-link within the supplied boundary. */
export function autoLinks(root?: AutoLinkRoot, options?: {
  signal?: AbortSignal
  render?: (detail: AutoLinkRender) => void
  onChange?: (detail: AutoLinkChange) => void
  onError?: (group: AutoLinkGroup) => void
}): AutoLinks
