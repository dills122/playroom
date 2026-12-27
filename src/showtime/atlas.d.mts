export interface AtlasController {
  pins: HTMLElement[]
  labels: string[]
  refresh(): void
  mark(
    ids: readonly number[],
    options?: {
      marks?: ArrayLike<HTMLElement>
      symbols?: ArrayLike<string>
      suffix?: string
    },
  ): void
  destroy(): void
}
export function atlas(
  root: HTMLElement,
  key: string,
  visit: (number: number, pin: HTMLElement) => void,
): AtlasController
