export type ThemeAxes = {
  density: 'comfortable' | 'compact' | 'spacious'
  shape: 'pill' | 'square' | 'soft' | 'rounded'
  depth: 'raised' | 'flat' | 'chunky'
  surface: 'plastic' | 'paper' | 'glossy' | 'beveled' | 'metallic'
  typography: 'playful' | 'classic-web' | 'pixel'
}
export const axes: { readonly [K in keyof ThemeAxes]: ReadonlyArray<ThemeAxes[K]> }
export const presets: readonly ['shelf', 'arcade', 'garden', 'bubblegum', 'electric', 'cosmic', 'midnight']
export type Palette = (typeof presets)[number]
export const colors: readonly [
  'navy',
  'blue',
  'gold',
  'brown',
  'cream',
  'canvas',
  'paper',
  'ink',
  'muted',
  'edge',
  'mint',
  'rose',
  'sky',
  'focus',
]
export const roles: readonly [
  'primary',
  'on-primary',
  'secondary',
  'on-secondary',
  'accent',
  'surface',
  'surface-raised',
  'surface-inset',
  'border',
  'text',
  'text-muted',
  'success',
  'warning',
  'danger',
  'on-bright',
  'counter-ink',
  'focus-gap',
  'shade-color',
  'on-danger',
  'link-ink',
]
export const dimensions: readonly ['radius', 'depth', 'stroke', 'button-radius']
export type Token = (typeof colors)[number] | (typeof roles)[number] | (typeof dimensions)[number]
export function apply<T extends HTMLElement>(
  root: T,
  preset: string,
  overrides?: Partial<Record<Token, string>>
): T
export function configure<T extends HTMLElement>(root: T, axes: Partial<ThemeAxes>): T
export function attributes(root: HTMLElement): string
export function read(root: HTMLElement): Record<Token, string>
export function css(root: HTMLElement, name?: string): string
