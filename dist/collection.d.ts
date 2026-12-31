declare namespace Collection {
  type Id = string | number
  interface Shelf<K extends Id> {
    has(id: K): boolean
    mark(button: HTMLElement, id: K): void
    refresh(): void
    add(id: K): boolean
    remove(id: K): boolean
    toggle(id: K): boolean
    /** With a key, coordinate across tabs using Web Locks where available. */
    addAsync(id: K): Promise<boolean>
    removeAsync(id: K): Promise<boolean>
    toggleAsync(id: K): Promise<boolean>
    readonly size: number
    readonly items: K[]
    readonly missing: K[]
  }
  function collection<K extends Id>(
    ids: readonly K[],
    options?: {
      owned?: K[]
      /** Drop unknown and duplicate IDs in the caller's array in place, or opt into strict validation. */
      stale?: 'drop' | 'strict'
      initial?: readonly Id[]
      key?: string
      notice?: HTMLElement | null
      change?: (id: K, owned: boolean) => void
      total?: HTMLElement | null
      unit?: string
      rewards?: HTMLElement | null
    },
  ): Shelf<K>
  type Field = HTMLSelectElement | HTMLInputElement
  type Facet<T> = T extends readonly (infer Value)[] ? Value : T
  interface CatalogQuery<T> {
    query?: string
    where?: { [K in keyof T]?: Facet<T[K]> | '' | null }
    order?: string
    onlySaved?: boolean
  }
  type CatalogOptions<T extends object> = {
    search?: HTMLInputElement | null
    /** Match these top-level fields only. Omit to search all enumerable values. */
    searchFields?: readonly (keyof T & string)[]
    /** Reconcile changed controls one task after pageshow, preserving explicit query options. */
    restoreOnShow?: boolean
    filters?: Partial<Record<keyof T, Field>>
    /** Each active filter tests a row and either a string from a control or a typed where value. */
    predicates?: { [K in keyof T]?: (item: T, value: string | NonNullable<Facet<T[K]>>) => boolean }
    /** Prefer exact and partial matches of this field unless a sort is selected. */
    rankBy?: keyof T & string
    /** Opt into simple English plural matching. */
    plurals?: boolean
    sort?: Field | null
    saved?: { has(id: T extends { id: infer K } ? K : Id): boolean }
    list?: HTMLElement | null
    /** Only used when the focused result disappears. Return a target or decline. */
    focusOnRemove?: HTMLElement | ((context: {
      key: unknown
      index: number
      control: HTMLElement
      action: string | null
      next: HTMLElement | null
      previous: HTMLElement | null
    }) => HTMLElement | null | undefined)
    empty?: HTMLElement | null
    total?: HTMLElement | null
    change?: (visible: T[]) => void
    params?: URLSearchParams
    only?: () => boolean
  }
  interface Catalog<T extends object> {
    update(query?: CatalogQuery<T>): T[]
    replace(items: readonly T[], query?: CatalogQuery<T>): T[]
    reset(): T[]
    destroy(): void
    readonly visible: T[]
  }
  function catalog<T extends object>(
    items: readonly T[],
    options?: CatalogOptions<T> & { template?: null; render?: (item: T) => Node | string },
  ): Catalog<T>
  function catalog<T extends object>(
    items: readonly T[],
    options: CatalogOptions<T> & {
      template: HTMLTemplateElement
      render?: (item: T, entry: HTMLElement) => void
    },
  ): Catalog<T>
  function inspector<T extends HTMLElement>(
    source: T,
    options?: {
      initial?: number
      previous?: HTMLButtonElement | null
      next?: HTMLButtonElement | null
      wrap?: boolean
      title?: HTMLElement | null
      position?: HTMLElement | null
      preview?: HTMLElement | null
      details?: Record<string, HTMLElement>
      listen?: boolean
      change?: (
        index: number,
        item: T extends HTMLSelectElement ? HTMLOptionElement : HTMLButtonElement,
      ) => void
    },
  ): {
    select(index: number): boolean
    readonly current: number
    destroy(): void
  }
}
export = Collection
