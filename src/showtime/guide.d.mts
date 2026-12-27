export interface GuideOptions {
  welcome?: string
  hints?: readonly string[]
  portrait?: HTMLImageElement | null
  poses?: Readonly<Record<string, string>>
  repeat?: HTMLElement | null
  hint?: HTMLElement | null
}
export function guide(
  output: HTMLElement,
  options?: GuideOptions,
): {
  say(message: string, state?: string): void
  repeat(): void
  hint(message?: string): void
  celebrate(message: string): void
  destroy(): void
}
