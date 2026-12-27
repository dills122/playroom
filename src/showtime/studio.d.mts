/** Optional controls for a Playroom editor, application or inspector. */
export interface Binding {
  destroy(): void
}
export function commands(
  root: HTMLDialogElement,
  options?: {
    run?: (action: string, button: HTMLButtonElement) => void
  }
): Binding & { open(): void }
export function tabs(
  root: HTMLElement,
  options?: {
    change?: (index: number, panel: HTMLElement) => void
  }
): Binding & { select(index: number): boolean }
export function splitPane(
  root: HTMLElement,
  options?: {
    min?: number
    max?: number
    start?: number
    change?: (value: number) => void
  }
): Binding & { set(value: number): void }
export function toastQueue(
  root: HTMLElement,
  options?: { duration?: number }
): Binding & { push(message: string): void }
