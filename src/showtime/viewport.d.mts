export interface Viewport {
  fit(width?: number, height?: number): void
  open(src: string, title: string): void
  clear(): void
  destroy(): void
}
export function viewport(frame: HTMLIFrameElement, options?: { width?: number }): Viewport
