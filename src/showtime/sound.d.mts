export type MediaResult = 'playing' | 'blocked' | 'stills' | 'unavailable' | 'cancelled'
export interface SoundOptions {
  /** Maps short cue names to URLs supplied by the site. */
  effects?: Readonly<Record<string, string>>
  /** Native player to synchronize within this root. */
  media?: HTMLMediaElement
  /** Optional localStorage key for the on/off preference. */
  preference?: string
  /** Defaults to the player's current sound state or true. Saved preferences take precedence. */
  enabled?: boolean
  /** Called on mount and when audible state changes. */
  onChange?: (enabled: boolean) => void
  /** Called when reduced motion changes. A playing video pauses first on reduction. */
  onMotionChange?: (reduced: boolean) => void
  signal?: AbortSignal
}
export interface SoundController {
  readonly enabled: boolean
  readonly reducedMotion: boolean
  /** Interrupt the previous effect. Returns false if playback did not start. */
  cue(key: string): Promise<boolean>
  /** Stop only the current effect. */
  stop(): void
  /** Pause the player and stop any effect. */
  pause(): void
  /** Request playback. Use force only for an explicit request to watch despite reduced motion. */
  playMedia(options?: { force?: boolean }): Promise<MediaResult>
  setEnabled(on: boolean): void
  destroy(): void
}
export function sound(root: HTMLElement | ShadowRoot, options?: SoundOptions): SoundController
