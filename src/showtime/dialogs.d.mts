export type DialogRoot = Document | Element | ShadowRoot
export type { Activation } from './activation.mjs'

export interface DialogOptions {
  /** Fires after the native dialog actually opens, once per activation. */
  onActivate?: (event: import('./activation.mjs').Activation) => void
  /** Release listeners and close dialogs opened by this binding on abort. */
  signal?: AbortSignal
  /** Used only if native focus restoration did not find a focused element. */
  returnTarget?: (id: string, opener: HTMLElement) => HTMLElement | null | undefined
}

export interface DialogBinding {
  /** Recalculate trigger hints immediately after changing the markup. */
  refresh(): void
  /** Restore any inline content and remove this binding's listeners and hints. */
  destroy(): void
}

export function bindDialogs(root?: DialogRoot, options?: DialogOptions): DialogBinding
