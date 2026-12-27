export interface ConnectionOptions {
  items?: Iterable<HTMLElement> | ArrayLike<HTMLElement>
  /** Ordered data-key values or zero-based indices. Repeat a key to revisit a stop. */
  points?: readonly (string | number)[]
  closed?: boolean | 'layout'
  material?: 'dots' | 'railroad' | 'beads' | 'wire' | (string & {})
  path?: 'straight' | 'smooth'
  progress?: number
  marker?: HTMLElement | null
  branches?: readonly (readonly (string | number)[])[]
  /** Stacking level of the connection SVG inside the board. */
  layer?: number
  /** Report missing controls, unknown keys or an unarranged board. */
  debug?: boolean | ((message: string) => void)
}
export interface Connection {
  refresh(): void
  progress(count: number): void
  destroy(): void
}
export function connect(board: HTMLElement, options?: ConnectionOptions): Connection

/** Write to an existing status node, optionally clearing it after ms. */
export function announce(node: Node, text: string, ms?: number): void

export interface HistoryStack<T> {
  /** Returns a fresh structured clone. */
  readonly value: T
  push(next: T): void
  undo(): void
  redo(): void
  reset(): void
}
export function history<T>(
  initial: T,
  options?: {
    limit?: number
    change?: (value: T, canUndo: boolean, canRedo: boolean) => void
  }
): HistoryStack<T>

export interface Timeline<T> {
  play(list: readonly T[]): void
  stop(): void
  destroy(): void
}
export function timeline<T = unknown>(options?: {
  delay?: number
  frame?: (item: T, index: number) => void
  finish?: () => void
}): Timeline<T>

export interface Round {
  reset(): void
  destroy(): void
}
export type Controls<T extends HTMLElement> = ArrayLike<T> | Iterable<T>
export function route<T extends HTMLElement = HTMLButtonElement>(
  root: HTMLElement,
  options?: {
    items?: Controls<T>
    reset?: HTMLElement | null
    change?: (count: number, next: T | undefined, wrong: boolean) => void
    disable?: boolean
    connection?: Pick<Connection, 'progress'> | null
  }
): Round

export function match<T extends HTMLButtonElement = HTMLButtonElement>(
  root: HTMLElement,
  options: {
    items?: Controls<T>
    reset?: HTMLElement | null
    test: (first: T, second: T) => boolean
    select?: (first: T) => void
    change?: (first: T, second: T, success: boolean, count: number) => void
  }
): Round

export function pattern(
  root: HTMLElement,
  options: {
    items?: Controls<HTMLElement>
    start: HTMLButtonElement
    screen: HTMLElement
    message: HTMLElement
    delay?: number
    gap?: number
    messages?: {
      watch?: string
      turn?: string
      go?: string
      miss?: (expected: number) => string
      win?: (score: number) => string
      continue?: (position: number) => string
      points?: (score: number) => string
    }
    /** Called once at the end of each round. The expected pad is one-based. */
    round?: (result: { success: boolean; score: number; expected: number }) => void
  }
): { play(): void; destroy(): void }

export interface Decal {
  i: number
  x: number
  y: number
}
export function place<T extends HTMLElement>(
  surface: HTMLElement,
  options: {
    items: Controls<T>
    undo?: HTMLButtonElement | null
    redo?: HTMLButtonElement | null
    max?: number
    change?: (selected: T | undefined, count: number) => void
  }
): {
  stack: HistoryStack<Decal[]>
  move(x: number, y: number): void
  destroy(): void
}

export type PictureFrame = readonly [src: string, alt: string, caption?: string]
export function storyboard(
  root: HTMLElement,
  options: {
    image: HTMLImageElement
    caption: HTMLElement
    frames: readonly PictureFrame[]
    play: HTMLElement
    reset: HTMLElement
    strip: HTMLElement
    limit?: number
    delay?: number
    message: HTMLElement
  }
): { clear(): void; play(): void; destroy(): void }

export function motion(
  root: HTMLElement,
  button?: HTMLElement | null
): { toggle(): void; destroy(): void }
export interface Action {
  action: 'toggle' | 'motion' | 'count' | 'message' | 'event' | 'dialog'
  text?: string
}
export function actions(
  root: HTMLElement,
  commands?: Readonly<Record<string, Action>>,
  options?: {
    status?: HTMLElement | null
    dialog?: HTMLDialogElement | null
  }
): { destroy(): void }

/** Link an empty, named directory and a text-only toggle to a scene's keyed controls. */
export function directory(
  root: HTMLElement,
  list: HTMLElement,
  toggle: HTMLButtonElement
): {
  show(textOnly: boolean): void
  select(key: string | null): void
  refresh(): void
  destroy(): void
}
