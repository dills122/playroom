declare namespace Playroom {
  type Select = (index: number, button: HTMLButtonElement) => void
  type PickerChange = (index: number, button: HTMLButtonElement, event: MouseEvent) => void
  function scene(container: HTMLElement): () => void
  function react(node: HTMLElement, name: string, options?: { contain?: boolean | 'auto' }): void
  function on(
    root: HTMLElement,
    key: string,
    activate: (value: string, target: HTMLElement) => void,
  ): () => void
  function picker(root: HTMLElement, initial: number, change: PickerChange): {
    (index: number): void
    readonly index: number
    select(index: number): void
    selectKey(key: string): boolean
    destroy(): void
  }
  function buttons(
    root: HTMLElement,
    labels:
      ArrayLike<string | number | null | undefined> | Iterable<string | number | null | undefined>,
    activate?: Select | null,
    classes?: string,
  ): HTMLButtonElement[]
  /** One Tab stop among available buttons. Arrow keys stay in their row or column. */
  function grid(root: HTMLElement, columns: number, options?: { skipUnavailable?: boolean }): {
    refresh(): void
    destroy(): void
  }
  function stamps(root: HTMLElement, labels: readonly string[], earned: readonly number[]): void
}
export = Playroom
