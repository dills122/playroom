export type Pair = [number, number]
export type Property =
  | 'x'
  | 'y'
  | 'width'
  | 'height'
  | 'dx'
  | 'dy'
  | 'angle'
  | 'scaleX'
  | 'scaleY'
  | 'radius'
  | 'padding'
  | 'start'
  | 'span'
  | 'sag'
  | 'turn'
  | 'bend'
  | 'stroke'
  | 'fx'
  | 'fy'
  | 'tx'
  | 'ty'
export interface Layer extends Partial<Record<Property, number>> {
  key: string
  label: string
  type: 'art' | 'control' | 'connector' | 'track' | 'joint' | 'group'
  kind?: 'orbit' | 'arc' | 'trail' | 'straight' | 'curve' | 'elbow' | 'cable' | 'stem'
  shape?: 'box' | 'circle' | 'ellipse' | 'polygon' | 'path'
  path?: string
  points?: Pair[]
  curve?: [Pair, Pair, Pair, Pair]
  bind?: Partial<Record<Property, Pair>>
  locked?: boolean
  hidden?: boolean
  parent?: string
  track?: string
  from?: string
  to?: string
  fromPort?: Pair
  toPort?: Pair
  dash?: string
  accent?: boolean
  branch?: boolean
  decoration?: string
  upright?: boolean
  mirrorX?: boolean
  mirrorY?: boolean
  svg?: string
  bare?: boolean
  readout?: boolean
  caption?: string
  captionX?: number
  captionY?: number
  fontSize?: number
}
export interface Frame {
  width: number
  height: number
  layers: Layer[]
}
export interface ConnectedProject {
  format: 'playroom-connected'
  version: 1
  title: string
  parameter: string
  value: number
  selected?: string | null
  wide: Frame
  tall?: Frame
}
export interface ResolvedLayer extends Layer {
  x: number
  y: number
  width: number
  height: number
  space: DOMMatrix
  center?: DOMPoint
  matrix?: DOMMatrix
  ends?: [DOMPointInit, DOMPointInit]
  active: boolean
  d?: string
}
export interface ResolvedControl extends ResolvedLayer {
  center: DOMPoint
  matrix: DOMMatrix
  hit: DOMMatrix
  targetSize: number
  bounds: DOMPoint[]
  outline: string
}
export interface ConnectedReport {
  width: number
  height: number
  selected?: string
  layers: ResolvedLayer[]
  controls: ResolvedControl[]
  issues: {
    code:
      | 'overlap'
      | 'outside'
      | 'under-44px'
      | 'missing-endpoint'
      | 'connector-outside'
      | 'zero-length'
    keys: string[]
  }[]
}
export type Variant = 'wide' | 'tall'
export interface ConnectedOptions {
  variant?: Variant
  mode?: 'interactive' | 'presentation'
  breakpoint?: number
  change?: (report: ConnectedReport & { fallback: boolean }) => void
  activate?: (key: string) => void
}
export function validateConnected(project: unknown): ConnectedProject
export function resolveConnected(
  frame: Frame,
  value: number,
  selected?: string | null,
  scale?: number
): ConnectedReport
export function connected(
  root: HTMLElement,
  project: ConnectedProject,
  options?: ConnectedOptions
): {
  readonly report: ConnectedReport & { fallback: boolean }
  set(value: number): void
  select(key?: string | null): void
  refresh(): void
  update(next: ConnectedProject, variant?: Variant): void
  destroy(): void
}
