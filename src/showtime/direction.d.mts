import type {
  Conflict,
  Artwork,
  Crop,
  Panel,
  Coordinate,
  Diagnostic,
  PathOptions,
  Placement,
  Point,
  Size,
  Zone,
} from './geometry.mjs'
export type {
  Artwork,
  Crop,
  Panel,
  Coordinate,
  Diagnostic,
  PathOptions,
  Placement,
  Point,
  Relative,
  Shape,
  Size,
  Zone,
} from './geometry.mjs'

export type Position = Placement | Coordinate | readonly [x: number, y: number, tilt: number]
export interface Layout extends PathOptions {
  /** Width divided by height, times 100. */
  ratio?: number
  /** Center and width of the artwork, in percent. */
  ax?: number
  ay?: number
  artSize?: number
  panels?: readonly Panel[]
  crop?: Crop
  protect?: number
  boundary?: 'box' | 'oval'
  wrapEarly?: boolean
  dock?: boolean
  partial?: boolean
  links?: readonly Position[] | Readonly<Record<string, Position>>
  groups?: readonly PathOptions[]
  zones?: readonly Zone[]
}
export interface Variant {
  name?: string
  minWidth?: number
  maxWidth?: number
  minHeight?: number
  maxHeight?: number
  inherit?: 'phone' | 'wide'
  layout: Layout
}
export type FallbackReason =
  | ''
  | 'empty'
  | 'duplicate'
  | 'group'
  | 'panel'
  | 'path'
  | 'width'
  | 'image'
  | 'relative'
  | 'zone'
  | 'overlap'
  | 'edge'
export interface DirectionReport {
  reason: FallbackReason
  compact: boolean
  closed: boolean
  variant: string
  /** Blend fraction, or null outside the fluid mode. */
  fluid: number | null
  keys: string[]
  art: Artwork | null
  conflicts: Conflict[]
  moves: number[]
  locations: (Point & { key: string })[]
  docked: string[]
  diagnostics: Diagnostic[]
}
/** One unresolved issue, measured in the composition's unscaled CSS pixels. */
export interface DirectionDiagnostic {
  code: Exclude<FallbackReason, '' | 'width'> | 'unknown-key' | 'missing-target'
  key?: string
  keys: string[]
  to?: string
  width: number
  variant: string
  edge?: 'left' | 'right' | 'top' | 'bottom'
  /** Distance to move inward, including the requested gap. */
  inset?: number
}
export interface ScreenState {
  scale: number
  fits: boolean
  enabled: boolean
  strategy?: 'reshape' | 'reflow' | 'scale' | 'flow'
  width?: number
  trials?: number
  minTarget?: number | null
  reason?: 'overflow' | 'scale' | 'target' | null
}
export interface FitScreenOptions {
  canvas?: HTMLElement
  toggle?: HTMLElement | null
  mode?: 'natural' | 'contain' | 'adaptive' | 'cover' | 'pixel' | 'kiosk'
  smart?: boolean
  flexible?: boolean
  minTarget?: number
  focus?: string
  minScale?: number
  maxScale?: number
  enabled?: boolean
  change?: (state: ScreenState) => void
}
export interface ScreenController {
  /** No measurement is available until the canvas has a size. */
  readonly state: ScreenState | undefined
  set(enabled: boolean, force?: boolean): void
  /** Smart fit reacts to connected targets automatically. Refresh after resizing custom content inside a fixed canvas. */
  refresh(): void
  destroy(): void
}
export interface DirectionOptions {
  /** Warn once per active issue, or handle the message and measurements yourself. */
  debug?: boolean | ((message: string, detail: DirectionDiagnostic) => void)
  wide?: Layout
  phone?: Layout | null
  threshold?: number
  gap?: number
  budget?: number
  partial?: boolean
  viewport?: Partial<Size>
  variants?: readonly Variant[]
  /** true blends across composition widths from 360 to 840 pixels. */
  fluid?: boolean | { from: number; to: number }
  /** true runs the smart adaptive fitter on document.body. */
  fit?: boolean | (FitScreenOptions & { host?: HTMLElement })
  change?: (report: DirectionReport) => void
}
export interface DirectionController {
  readonly screen: ScreenController | null
  readonly report: DirectionReport
  /** Returns undefined after destruction. */
  refresh(): DirectionReport | undefined
  destroy(): void
}

export function direction(root: HTMLElement, options?: DirectionOptions): DirectionController
/** Initial CSS aspect ratio before measurement. Undefined for a list layout. */
export function directionRatio(
  options: DirectionOptions,
  width: number,
  viewport?: Partial<Size>
): number | undefined
export function fitScreen(host: HTMLElement, options?: FitScreenOptions): ScreenController
export function drawer(
  dialog: HTMLDialogElement
): (heading: string, ...nodes: (Node | string)[]) => void
export function movable(
  panel: HTMLElement,
  handle?: HTMLElement
): {
  place(x: number, y: number): void
  reset(): void
  destroy(): void
}
