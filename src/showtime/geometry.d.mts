export type Point = { x: number; y: number }
export type Size = { width: number; height: number }
/** Position as a percentage of the composition. */
export type Coordinate = readonly [x: number, y: number]
export type Identifier = string | number
export type Conflict = [Identifier, Identifier]
export interface Box extends Point {
  id: Identifier
  /** Half of the axis-aligned bounding width and height in design pixels. */
  w: number
  h: number
  locked: boolean
  zone?: boolean
  oval?: boolean
  points?: Point[]
  invalid?: boolean
}
export type Zone = (Point & Size & { oval?: boolean }) | { points: readonly Coordinate[] }
export type Shape =
  | 'orbit'
  | 'arc'
  | 'wings'
  | 'trail'
  | 'free'
  | 'drawn'
  | 'spiral'
  | 'fan'
  | 'constellation'
  | 'scatter'
  | 'contour'
  | 'clusters'
  | 'perspective'
  | 'ribbon'
export interface Relative {
  /** data-key or zero-based index in the visible anchors. */
  to: Identifier
  side: 'above' | 'below' | 'left' | 'right'
  gap?: number
}
export interface Placement {
  free?: Coordinate
  pin?: Coordinate | null
  relative?: Relative | null
  group?: number
  priority?: number
  dock?: boolean
  dx?: number
  dy?: number
  tilt?: number
}
export interface PathOptions {
  kind?: Shape
  cx?: number
  cy?: number
  rx?: number
  ry?: number
  start?: number
  span?: number
  turn?: number
  bend?: number
  curve?: readonly [Coordinate, Coordinate, Coordinate, Coordinate]
  nodes?: readonly Coordinate[]
  closed?: boolean
  pen?: boolean
  reverse?: boolean
  offset?: number
  tangent?: boolean
  uniform?: boolean
  spacing?: 'labels'
}
export interface PlotOptions extends PathOptions {
  links: readonly Placement[]
  groups?: readonly PathOptions[]
}
export interface Diagnostic {
  code:
    | 'cycle'
    | 'missing-target'
    | 'invalid-relative'
    | 'invalid-polygon'
    | 'missing-phone'
    | 'invalid-range'
    | 'edge'
    | 'overlap'
    | 'moved'
    | 'docked'
  key?: string
  to?: string
}
export interface Attachments {
  attached: Set<number>
  diagnostics: Diagnostic[]
}
export interface Plot extends Attachments {
  points: Point[]
  positions: Point[]
  angles: number[]
  handles: Point[]
}
export interface Settlement {
  boxes: Box[]
  moves: number[]
  conflicts: Conflict[]
}
export function clamp(value: number, min: number, max: number): number
export function box(
  id: Identifier,
  x: number,
  y: number,
  width: number,
  height: number,
  angle?: number,
  locked?: boolean
): Box
export function fitMode(width: number, threshold: number, wasSmall: boolean): boolean
export function inspect(
  boxes: readonly Box[],
  width: number,
  height: number,
  gap?: number
): Conflict[]
export function settle(
  boxes: readonly Box[],
  width: number,
  height: number,
  gap?: number,
  budget?: number
): Settlement
export function obstacles(zones: readonly Zone[] | undefined, width: number, height: number): Box[]
/** Resolves measured relations in the supplied positions array. */
export function attach(
  positions: Point[],
  links: readonly Placement[],
  sizes: readonly Size[],
  gap?: number,
  keys?: readonly string[]
): Attachments
/** Low-level API. Supply the shape parameters and a disposable SVG path for measurement. */
export function plot(
  layout: PlotOptions,
  width: number,
  height: number,
  path: SVGPathElement,
  sizes?: readonly Size[],
  gap?: number,
  keys?: readonly string[]
): Plot
