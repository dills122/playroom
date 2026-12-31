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
  follow?: string
  action?: string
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
  interactive?: boolean
  obstacle?: boolean
  allowOverlap?: string[]
  badge?: string
  destination?: string
  /** Stable progress key for controls that share a destination. */
  discovery?: string
  description?: string
  image?: string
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
  destinations?: import('./worlds.mjs').Destination[]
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
  box: { left: number; top: number; right: number; bottom: number }
  bounds: DOMPoint[]
  outline: string
}
export interface ConnectedReport {
  /** Present on a mounted drawing. */
  variant?: Variant
  width: number
  height: number
  value: number
  selected?: string
  layers: ResolvedLayer[]
  controls: ResolvedControl[]
  obstacles: ResolvedControl[]
  issues: {
    code:
      | 'overlap'
      | 'obstructed'
      | 'outside'
      | 'under-44px'
      | 'missing-endpoint'
      | 'connector-outside'
      | 'zero-length'
    keys: string[]
  }[]
}
export type Obstacle = Omit<Layer, 'type' | 'interactive' | 'obstacle' | 'label'> & {
  label?: string
}
export type Obstacles = Obstacle[] | ((frame: Frame, value: number) => Obstacle[])
export type Variant = 'wide' | 'tall'
export interface Attachment {
  element: HTMLElement
  key?: string
  offsetX?: number
  offsetY?: number
  /** Optional safePlacement policy from playroom-theme/placement. */
  placement?: import('./placement.mjs').PlacementPolicy
}
export interface ActivationContext {
  opener: HTMLButtonElement
  source: 'drawing' | 'directory'
  /** Best effort. Older browsers may report touch or pen clicks as mouse. */
  method: 'mouse' | 'touch' | 'pen' | 'keyboard' | 'programmatic'
  variant: Variant
}
export interface ConnectedDiagnostic {
  code: ConnectedReport['issues'][number]['code']
  key: string
  keys: string[]
  width: number
  variant: Variant
}
export interface ConnectedOptions {
  /** Report new layout issues once per variant until repaired. Silent by default. */
  debug?: boolean | ((message: string, detail: ConnectedDiagnostic) => void)
  /** Pair buttons by data-key. Commands mode mirrors native links and delegates button activation. */
  directory?: { root: HTMLElement; mode?: 'select' | 'commands' }
  /** An external overlay for generated labels. */
  hints?: HTMLElement
  /** Offsets are fractions of the resolved target box. Omit key to follow selection. */
  attachments?: Attachment[]
  variant?: Variant
  /** Use a CSS media query instead of the width breakpoint. Explicit variant wins. */
  tallWhen?: string
  mode?: 'interactive' | 'presentation'
  breakpoint?: number
  change?: (
    report: ConnectedReport & { fallback: boolean; fallbackReasons: ConnectedReport['issues'] }
  ) => void
  obstacles?: Obstacles
  activate?: (key: string, layer: ResolvedControl, context: ActivationContext) => void
  decorate?: (button: HTMLButtonElement, layer: ResolvedControl) => void
}
export function validateConnected(project: unknown): ConnectedProject
export function resolveConnected(
  frame: Frame,
  value: number,
  selected?: string | null,
  scale?: number,
  obstacles?: Obstacles
): ConnectedReport
export function compareFrames(project: ConnectedProject): {
  wideOnly: string[]
  tallOnly: string[]
  shared: string[]
}
export function screenToScene(
  root: Element,
  frame: Frame,
  clientX: number,
  clientY: number
): DOMPoint
export function moveLayer(layer: Layer, resolved: ResolvedLayer, dx: number, dy: number): Layer
export function inspectRange(
  frame: Frame,
  options?: { step?: number; selected?: string | null; scale?: number; obstacles?: Obstacles }
): {
  samples: ConnectedReport[]
  issues: (ConnectedReport['issues'][number] & { values: number[] })[]
}
export function findFreeSpace(
  report: ConnectedReport | ConnectedReport[],
  key: string,
  options?: { step?: number; rings?: number }
): { dx: number; dy: number } | null
export function connected(
  root: HTMLElement,
  project: ConnectedProject,
  options?: ConnectedOptions
): {
  readonly report: ConnectedReport & {
    fallback: boolean
    fallbackReasons: ConnectedReport['issues']
  }
  set(value: number): void
  select(key?: string | null): void
  refresh(): void
  update(next: ConnectedProject, variant?: Variant): void
  destroy(): void
}

export type SharedField =
  | 'label'
  | 'action'
  | 'destination'
  | 'discovery'
  | 'description'
  | 'badge'
  | 'caption'
  | 'follow'
  | 'track'
  | 'parent'
export function auditFrames(
  project: ConnectedProject,
  options?: { destinations?: Iterable<string> }
): ReturnType<typeof compareFrames> & {
  changes: { key: string; fields: ('label' | 'action' | 'destination' | 'discovery')[] }[]
  missing: { variant: Variant; key: string; destination: string }[]
  order: Record<Variant, string[]>
  orderChanged: boolean
}
export function copyLayerFields(
  project: ConnectedProject,
  from: Variant,
  key: string,
  fields: SharedField[]
): ConnectedProject
