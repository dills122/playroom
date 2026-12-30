export interface ActivationOptions {
  key?: string
  discovery?: string
  opener?: HTMLElement | null
}
export interface Activation {
  /** Accepted destination ID. */
  id: string
  /** The actual control, falling back to the destination. */
  key: string
  /** An authored item key, falling back to the destination. */
  discovery: string
  opener: HTMLElement | null
}
export function activation(id: string, options?: ActivationOptions): Activation
