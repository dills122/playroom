declare namespace Playroom {
  type Select = (index: number, button: HTMLButtonElement) => void
  function scene(container: HTMLElement): () => void
  function react(node: HTMLElement, name: string): void
  function on(
    root: HTMLElement,
    key: string,
    activate: (value: string, target: HTMLElement) => void,
  ): () => void
  function picker(root: HTMLElement, initial: number, change: Select): {
    (index: number): void
    destroy(): void
  }
  function buttons(
    root: HTMLElement,
    labels:
      ArrayLike<string | number | null | undefined> | Iterable<string | number | null | undefined>,
    activate?: Select | null,
    classes?: string,
  ): HTMLButtonElement[]
  function grid(root: HTMLElement, columns: number): { destroy(): void }
  function stamps(root: HTMLElement, labels: readonly string[], earned: readonly number[]): void
}
export = Playroom
