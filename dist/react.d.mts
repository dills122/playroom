import type * as React from 'react'
import type { PlayroomTags, Tone, PlayroomStyle } from './elements.mjs'
type Intrinsic = {
  [K in keyof PlayroomTags]: React.DetailedHTMLProps<React.HTMLAttributes<PlayroomTags[K]>, PlayroomTags[K]> & {
    options?: PlayroomTags[K]['options']
    tone?: Tone
    variant?: string
    manual?: boolean
    disabled?: boolean
    debug?: boolean
    active?: number
    columns?: number
    'skip-unavailable'?: boolean
    preview?: string
    duration?: number
    'onpr-ready'?: (event: CustomEvent<{ control: HTMLElement; controller: PlayroomTags[K]['controller'] }>) => void
    'onpr-change'?: (event: CustomEvent<{ value: unknown; args: unknown[] }>) => void
    'onpr-update'?: (event: CustomEvent<{ value: unknown; args: unknown[] }>) => void
    'onpr-error'?: (event: CustomEvent<{ error: unknown }>) => void
    'onpr-image'?: (event: CustomEvent<{state: 'ready' | 'error'; src: string}>) => void
    'onpr-redraw'?: (event: HTMLElementEventMap['pr-redraw']) => void
    'onpr-activate'?: (event: HTMLElementEventMap['pr-activate']) => void
    'onpr-link-change'?: (event: HTMLElementEventMap['pr-link-change']) => void
    'onpr-link-error'?: (event: HTMLElementEventMap['pr-link-error']) => void
  }
}
declare module 'react' {
  interface CSSProperties extends PlayroomStyle {}
  namespace JSX { interface IntrinsicElements extends Intrinsic {} }
}
