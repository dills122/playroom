import type { AutoLinks } from './auto-links.mjs'
export type InspectorTab = 'Components' | 'Connections' | 'Layout' | 'Motion' | 'Imports' | 'Theme'
export interface InspectorRow {
  title: string
  detail: string
  element?: Element
  warning: boolean
}
export interface Inspector {
  snapshot(): Record<InspectorTab, InspectorRow[]>
  refresh(): void
  show(tab?: InspectorTab): void
  hide(): void
  trace(title: string, detail: string): void
  destroy(): void
}
export function inspect(root?: Document | Element | ShadowRoot, options?: {
  links?: AutoLinks
  mount?: HTMLElement
  open?: boolean
  tab?: InspectorTab
  signal?: AbortSignal
}): Inspector
