export type CompositionReason = '' | 'empty' | 'width' | 'image' | 'edge' | 'overlap'
export function composition(
  root: HTMLElement,
  options?: {
    minWidth?: number
    gap?: number
    change?: (reason: CompositionReason) => void
  },
): { refresh(): CompositionReason | undefined; destroy(): void }
