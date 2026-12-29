/** Optional controls for a Playroom editor, application or inspector. */
export interface Binding {
  destroy(): void
}
export function commands(
  root: HTMLDialogElement,
  options?: {
    run?: (action: string, button: HTMLButtonElement) => void
  }
): Binding & { open(): void; refresh(): void }
export function tabs(
  root: HTMLElement,
  options?: {
    active?: number
    change?: (index: number, panel: HTMLElement) => void
  }
): Binding & { select(index: number, options?: { silent?: boolean }): boolean }
export function splitPane(
  root: HTMLElement,
  options?: {
    min?: number
    max?: number
    start?: number
    change?: (value: number) => void
  }
): Binding & { set(value: number): void }
export interface ToastOptions {
  /** Actions wait for a click by default. A positive duration sets a timeout in ms. */
  action?: { label: string; run(): void }
  dismiss?: boolean
  duration?: number
}
export function toastQueue(
  root: HTMLElement,
  options?: { duration?: number; dismissLabel?: string }
): Binding & { push(message: string, options?: ToastOptions): void; dismiss(): void }
