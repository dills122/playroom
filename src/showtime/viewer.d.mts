import type { SequenceOptions, SequenceController } from './sequence.mjs'
import type { Viewport } from './viewport.mjs'
export interface ViewerItem {
  name: string
  features?: string
}
export function viewer<T extends ViewerItem>(
  dialog: HTMLDialogElement,
  options: {
    items: SequenceOptions<T>['items']
    url: (item: T) => string
    /** Called with null when the dialog closes. */
    change?: (item: T | null) => void
  },
): Pick<SequenceController, 'select' | 'destroy'> & Pick<Viewport, 'fit'>

export interface CardItem extends ViewerItem {
  id: string
  collection?: string
}
export function previewCard<T extends CardItem>(options: {
  image: (item: T) => string
  url: (item: T) => string
  starred?: {
    mark(star: HTMLButtonElement, id: string): void
    toggle(id: string): void
  }
  show: (item: T) => void
  change?: (item: T, star: HTMLButtonElement) => void
  saveLabel?: string
  openLabel?: string
  previewLabel?: string
}): (item: T, node: HTMLElement) => void
