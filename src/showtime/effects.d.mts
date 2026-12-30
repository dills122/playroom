export type EffectResult = 'finished' | 'skipped' | 'cancelled'
export interface EffectControls {
  /** Jump to the end of a running effect. Keep the end pose in place. */
  finish(): void
  /** Release the effect's own animation and restore the resting CSS. */
  reset(): void
}
export interface EffectTiming {
  /** Milliseconds. Defaults to --pr-duration-scene or 430. */
  duration?: number
  delay?: number
  easing?: string
}
export interface CoverOptions extends EffectTiming {
  /** CSS observes the cover's finite CSS animations. Other choices use Web Animations. */
  effect?: 'css' | 'fade' | 'wipe' | 'split' | 'curtain'
  /** Decorative text for an automatically created, single-piece cover. */
  text?: string
  /** Override the default reduced motion preference check. */
  enabled?: () => boolean
}
export interface CoverEffect extends EffectControls {
  readonly cover: HTMLElement
  leave(options?: EffectTiming & { signal?: AbortSignal }): Promise<EffectResult>
  arrive(options?: EffectTiming & { signal?: AbortSignal }): Promise<EffectResult>
}
/** Provide your own element or a class name for a new decorative div. */
export function coverEffect(cover: HTMLElement | string, options?: CoverOptions): CoverEffect

export interface ZoomOptions {
  /** Center in the given viewport instead of the browser window. */
  viewport?: Element
  /** Upper limit for the scale. Defaults to 4.5. */
  maxScale?: number
  /** Available fraction of the viewport height. Defaults to 0.82. */
  heightRatio?: number
  /** Milliseconds. Defaults to 750. */
  duration?: number
  /** Capture the current CSS animation styles before suspending them in your own stylesheet. */
  holdDrawing?: boolean
  enabled?: () => boolean
  signal?: AbortSignal
}
export interface ZoomEffect extends EffectControls {
  readonly finished: Promise<EffectResult>
}
/** Move an untransformed camera layer toward one of its own targets. */
export function zoomTo(camera: HTMLElement, target: Element, options?: ZoomOptions): ZoomEffect
