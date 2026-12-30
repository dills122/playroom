export type AutoLinkRoot = Document | Element | ShadowRoot

export interface AutoLinkGroup {
  readonly name: string
  /** Nearest data-pr-scope element, or the owner passed to autoLinks. */
  readonly scope: AutoLinkRoot
  readonly controls: readonly HTMLElement[]
  readonly status: 'ready' | 'waiting' | 'error'
  readonly value: string | undefined
  readonly message: string | undefined
}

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
  /** Aborted on another change to the group, rebinding or teardown. */
  readonly signal: AbortSignal
}

export interface AutoLinks {
  /** A new snapshot on each read. */
  readonly groups: readonly AutoLinkGroup[]
  /** Silently repaint a ready group. Scope defaults to the mounted root. */
  restore(name: string, value: string, scope?: AutoLinkRoot): boolean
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
