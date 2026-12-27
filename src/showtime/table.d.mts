/** Enhance flat column headers marked with data-sort or containing a native button.
 * Use data-sort="number" for decimals and data-sort-value on cells for raw sort keys.
 * Empty and invalid numeric keys always come last. Each tbody sorts independently.
 */
export function sortable(
  table: HTMLTableElement,
  options?: {
    /** Text ordering defaults to the table's inherited language. */
    locale?: string | string[]
    /** Use natural number order within text labels. Defaults to true. */
    numeric?: boolean
  }
): {
  /** A zero-based column index. Omit direction to toggle. */
  sort(index: number, direction?: 'ascending' | 'descending'): boolean
  /** Remove behavior and generated buttons, preserving the current row order. */
  destroy(): void
}
