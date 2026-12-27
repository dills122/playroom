/** Install once per heading and dispose before replacing that heading's content. */
export interface ArtHandle {
  destroy(): void
}

export interface ArchOptions {
  /** Height of the arch in a 680 × 136 drawing area. Defaults to 42. */
  rise?: number
  /** Maximum font size in the drawing area. Defaults to 64. */
  size?: number
  /** An SVG path data string. Overrides rise. */
  path?: string
}

export interface SelectionHandle extends ArtHandle {
  readonly index: number
  /** False if unavailable, out of range or destroyed. */
  select(index: number): boolean
}

export interface DialOptions {
  /** Ordered station buttons. Defaults to [data-station] inside the root. */
  items?: Iterable<HTMLButtonElement>
  index?: number
  /** Angle at station zero in degrees. */
  start?: number
  /** Degrees between endpoints. A full 360° sweep excludes the duplicate endpoint. */
  sweep?: number
  change?(index: number, station: HTMLButtonElement): void
}

export interface PageOptions {
  index?: number
  loop?: boolean
  change?(index: number, panel: HTMLElement): void
}

export interface ThreadOptions {
  /** A subset of the board's direct pr-anchor children in drawing order. */
  items?: Iterable<HTMLElement>
  /** Vertical drop in design pixels. Negative values arch up. */
  sag?: number
  material?: 'rope' | 'wire' | 'vine'
}

export interface ThreadHandle extends ArtHandle {
  refresh(): void
}

export function archedTitle(root: HTMLElement, options?: ArchOptions): ArtHandle
export function sceneDial(root: HTMLElement, options?: DialOptions): SelectionHandle
export function turnPage(root: HTMLElement, options?: PageOptions): SelectionHandle
export function thread(root: HTMLElement, options?: ThreadOptions): ThreadHandle
