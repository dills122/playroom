import { useSyncExternalStore } from 'react'

export interface Route { page: string; id: string; query: URLSearchParams; n: number }
function read(n: number): Route {
  const [path = '', query = ''] = location.hash.replace(/^#\/?/, '').split('?')
  const [page = '', id = ''] = path.split('/')
  let name = id
  try { name = decodeURIComponent(id) } catch { /* Keep the raw text. It will not match anything. */ }
  return { page, id: name, query: new URLSearchParams(query), n }
}
let route = read(0)
const listeners = new Set<() => void>()
addEventListener('hashchange', () => {
  route = read(route.n + 1)
  for (const fn of listeners) fn()
})
export const useRoute = () => useSyncExternalStore((fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}, () => route)
export const go = (path: string) => { location.hash = '#/' + path }
/** Remember filters in the address without adding a history entry or a new view. */
export function setQuery(page: string, params: URLSearchParams) {
  const text = params.toString()
  history.replaceState(history.state, '', `#/${page}${text ? '?' + text : ''}`)
}
