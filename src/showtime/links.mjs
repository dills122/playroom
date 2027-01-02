import { claimHash } from './hash-owner.mjs'
import { bindControls } from './linked-group.mjs'

export function linkControls(groups, options = {}) {
  const { hash, onAddress } = options
  if (hash && !/^[\w-]+$/.test(hash))
    throw new TypeError('linkControls: hash must be a simple prefix without #')
  // Automatic groups don't own history and don't need to bundle this adapter.
  return bindControls(groups, options, null, {}, hash ? bindAddress : undefined)

  function bindAddress(win, signal, names, navigate) {
    claimHash(win, 'linkControls #' + hash, signal)
    const prefix = '#' + hash + '/'
    const location = win.location
    const listen = (type, fn) => win.addEventListener(type, fn, { signal })
    let last = location.href, timer, wanted, attempt, status

    function report(next) {
      if (next !== status && (status || next !== 'ready')) {
        status = next
        onAddress?.(next)
      }
    }
    function cancel() {
      win.clearTimeout(timer)
      timer = undefined
      report('ready')
    }
    function follow() {
      last = location.href
      cancel()
      if (!location.hash || location.hash.startsWith(prefix)) navigate()
    }
    // An earlier hashchange from our own write can arrive after a newer choice.
    listen('hashchange', () => { if (location.href !== last) follow() })
    listen('popstate', () => { if (timer !== undefined) follow() })
    listen('pagehide', cancel)
    signal.addEventListener('abort', () => win.clearTimeout(timer), { once: true })

    // Some browsers silently decline a rapid hash assignment. Others throw.
    // Keep one retry clock for the entire burst, writing the most recent choice.
    function write() {
      timer = undefined
      if (signal.aborted) return
      if (location.href !== last) return follow()
      try { location.hash = wanted } catch {}
      last = location.href
      if (location.hash === wanted) return report('ready')
      const delay = [250, 500, 1000, 2000, 4000, 4000][attempt++]
      if (!delay) return report('failed')
      timer = win.setTimeout(write, delay)
      report('pending')
    }
    return {
      write(value) {
        if (!value) return cancel()
        wanted = prefix + names.map(n => encodeURIComponent(value[n])).join('/')
        if (wanted === location.hash) return cancel()
        if (timer === undefined) {
          attempt = 0
          last = location.href
          write()
        }
      },
      read() {
        if (!location.hash.startsWith(prefix)) return
        const parts = location.hash.slice(prefix.length).split('/')
        if (parts.length !== names.length) return
        try {
          return Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(parts[i])]))
        } catch {}
      },
    }
  }
}
