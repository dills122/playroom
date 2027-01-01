// Never reference DOM constructors until registration. SSR can import the same entry.
const observed = [
  'tone',
  'variant',
  'disabled',
  'active',
  'columns',
  'duration',
  'preview',
  'debug',
  'manual',
]

const changedKeys = (a, b) =>
  Object.keys({ ...a, ...b }).filter(
    (key) => key !== 'change' && !Object.is(a[key], b[key])
  )
const sameList = (a, b) => a?.length === b?.length && a?.every((item, i) => item === b[i])
// Functions that can be replaced in place, besides change.
const swappable = {
  'pr-catalog': ['render', 'only', 'focusOnRemove'],
  'pr-path': ['onSelect'],
  'pr-command': ['run'],
}

const mark = (host, node) => (host.dataset.prHost = node === host ? 'block' : 'wrap')
// Removed elements that are not released yet. A newcomer may draw where one of them drew.
const leaving = new Set()
// Helpers call options[PICK](kind, ...args) after change() when the call was a selection:
// 'new' or 'again' for the visitor, 'code' for a method the page called.
const PICK = Symbol.for('playroom.pick')

function dispose(controller) {
  if (controller?.destroy) controller.destroy()
  else if (typeof controller === 'function') controller()
}

// extra is a tag's own setup hint, or the function that keeps its current page in view.
export function register(tag, classNames = tag, native = '', mount, extra) {
  const styles = classNames.split(' ').filter(Boolean)
  const style = styles.at(-1)
  const registry = globalThis.customElements
  if (!registry) return
  if (registry.get(tag)) return registry.get(tag)
  const isCatalog = tag === 'pr-catalog'
  const swaps = swappable[tag] || []
  const reveal = typeof extra === 'function' && extra

  class Component extends HTMLElement {
    static observedAttributes = observed
    #options
    #controller
    #target
    #binding
    #queued = false
    // The controller the page holds, while a redraw binds its successor. False after
    // anything but a redraw: the next mount starts over from the options.
    #old
    #observer
    #added = []
    #attrs = new Map()
    #ready
    #page
    #redrawing
    #visible
    #reported
    // Scripts further down the page may still set the options. Report a real mistake after load.
    #late = () => this.#options || this.#schedule()
    constructor() {
      super()
      // Properties assigned before customElements.define shadow prototype accessors.
      for (const key of ['options', 'disabled'])
        if (Object.hasOwn(this, key)) {
          const value = this[key]
          delete this[key]
          this[key] = value
        }
    }
    get options() {
      return this.#options
    }
    set options(value) {
      const old = this.#options
      this.#options = value
      // Frameworks pass new callbacks on every render. Swap them without binding again.
      if (this.#target && old && value) {
        const keys = changedKeys(old, value)
        if (!keys.length) return
        if (
          this.#controller &&
          keys.every((k) => swaps.includes(k) && old[k]?.call && value[k]?.call)
        )
          return isCatalog ? this.#redraw() : undefined
      }
      this.#schedule()
    }
    // Draw with the new functions. Report the results only if they differ, or a callback
    // that sets state would never settle.
    #redraw() {
      if (this.#redrawing) return
      const controller = (this.#redrawing = this.#controller)
      queueMicrotask(() => {
        this.#redrawing = undefined
        if (this.#controller !== controller) return
        this.#visible = controller.visible
        try {
          controller.replace()
        } catch {
          // Setting up again reports the mistake and drops the controller.
          this.#schedule()
        }
        this.#visible = undefined
      })
    }
    get disabled() {
      return this.hasAttribute('disabled')
    }
    set disabled(on) {
      this.toggleAttribute('disabled', !!on)
    }
    // Off the page, an element has nothing to control, even before it is released.
    get controller() {
      if (this.isConnected) return this.#controller
    }
    get control() {
      if (this.isConnected) return this.#target
    }
    connectedCallback() {
      this.#observer ||= new MutationObserver((changes) => {
        if (reveal && this.#target) this.#page = reveal(this.#target, this.#page)
        if (
          !this.#target ||
          !this.contains(this.#target) ||
          // The binding knows which nodes it holds.
          this.#controller?.stale?.() ||
          changes.some((c) =>
            c.target === this &&
            [...c.addedNodes, ...c.removedNodes].some(
              (n) =>
                n.nodeType === 1 &&
                !n.hasAttribute('data-pr-drawn') &&
                (n.matches('[data-pr-root]') ||
                  (native && n.matches(native)) ||
                  (style && n.classList.contains(style)) ||
                  (tag === 'pr-picture' && n.matches('img:not([data-preview]),picture')) ||
                  (tag === 'pr-tabs' && n.matches('[role="tab"]')))
            )
          )
        )
          this.#schedule(true)
      })
      this.#observer.observe(
        this,
        reveal
          ? { childList: true, subtree: true, attributeFilter: ['aria-current', 'data-layout'] }
          : { childList: true, subtree: tag === 'pr-tabs' || tag === 'pr-grid' }
      )
      // A moved element keeps its controller. Anything else starts, or starts again.
      if (!this.#controller || this.#old === false) return this.#schedule(true)
      mark(this, this.#target)
    }
    disconnectedCallback() {
      this.ownerDocument.removeEventListener('DOMContentLoaded', this.#ready)
      this.#ready = undefined
      removeEventListener('load', this.#late)
      this.#page = undefined
      delete this.dataset.prHost
      // A dialog cannot stay modal off the page. A manual one belongs to the page.
      if (this.#controller) this.#target.close?.()
      // A move reconnects in the same task. Release only what stayed off the page.
      const leave = () => {
        leaving.delete(leave)
        if (this.isConnected) return
        this.#observer.disconnect()
        this.#release()
      }
      leaving.add(leave)
      queueMicrotask(leave)
    }
    adoptedCallback() {
      // Listeners and observers belong to the previous document.
      this.#schedule()
    }
    attributeChangedCallback(name) {
      if (this.#target && ['tone', 'variant', 'disabled'].includes(name)) this.#sync()
      else this.#schedule()
    }
    #schedule(redraw) {
      if (!redraw) this.#old = false
      if (!this.isConnected || this.#queued || this.#ready) return
      // Pre-upgrade options, attributes and parsed children must share one initial mount.
      if (this.ownerDocument.readyState === 'loading') {
        this.#ready = () => {
          this.#ready = undefined
          this.#schedule(true)
        }
        this.ownerDocument.addEventListener('DOMContentLoaded', this.#ready, { once: true })
        return
      }
      this.#queued = true
      queueMicrotask(() => {
        this.#queued = false
        for (const leave of leaving) leave()
        if (this.isConnected) this.#mount()
      })
    }
    #release() {
      const controller = this.#controller
      this.#controller = undefined
      this.#binding = undefined
      dispose(controller)
      if (!this.#target) return
      if (this.#added.length) this.#target.classList.remove(...this.#added)
      this.#added = []
      for (const [name, value] of this.#attrs) {
        if (value === null) this.#target.removeAttribute(name)
        else this.#target.setAttribute(name, value)
      }
      this.#attrs.clear()
      this.#target = undefined
    }
    #sync() {
      for (const name of ['tone', 'variant', 'disabled']) {
        if (name === 'disabled' && this.#target === this) continue
        const attr = name === 'disabled' ? name : 'data-' + name
        if (this.hasAttribute(name)) {
          if (!this.#attrs.has(attr)) this.#attrs.set(attr, this.#target.getAttribute(attr))
          this.#target.setAttribute(attr, this.getAttribute(name))
        } else if (this.#attrs.has(attr)) {
          const old = this.#attrs.get(attr)
          if (old === null) this.#target.removeAttribute(attr)
          else this.#target.setAttribute(attr, old)
          this.#attrs.delete(attr)
        }
      }
    }
    refresh() {
      this.#old = false
      this.#mount()
    }
    #mount() {
      if (!this.isConnected) return
      // Kept until a binding succeeds, so a loading state in between loses nothing.
      const old = (this.#old = this.#old === false ? undefined : this.#old || this.#controller)
      this.#release()
      // A helper's own drawing is never the author's content.
      const children = [...this.children].filter((n) => !n.hasAttribute('data-pr-drawn'))
      const node =
        children.find((n) => n.hasAttribute('data-pr-root')) ||
        (native && children.find((n) => n.matches(native))) ||
        (style && children.find((n) => n.classList.contains(style))) ||
        this
      this.#target = node
      mark(this, node)
      this.#added = styles.filter((name) => !node.classList.contains(name))
      if (this.#added.length) node.classList.add(...this.#added)
      this.#sync()
      const emit = (name, detail) =>
        this.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, detail }))
      try {
        if (native && !node.matches(native)) {
          if (tag === 'pr-tabs' && node.querySelector(':scope > [role="tab"]')) {
            this.#attrs.set('role', node.getAttribute('role'))
            node.setAttribute('role', 'tablist')
          } else throw new TypeError('Expected a native child matching ' + native)
        }
        if (reveal) this.#page = reveal(node, this.#page)
        if (mount && !this.hasAttribute('manual')) {
          if ((isCatalog || extra) && !this.#options && this.ownerDocument.readyState !== 'complete')
            return addEventListener('load', this.#late, { once: true })
          const options = { ...this.#options }
          for (const key of ['active', 'columns', 'duration'])
            if (this.hasAttribute(key)) options[key] = Number(this.getAttribute(key))
          if (this.hasAttribute('debug')) options.debug = true
          // A removed element reports nothing, even while its teardown is still to come.
          // An old controller may refer to this same DOM node after refresh().
          this.#binding = options
          const live = () => this.isConnected && this.#binding === options
          for (const key of swaps) {
            const first = options[key]
            if (first?.call) options[key] = (...args) => (this.#options?.[key] ?? first)(...args)
          }
          options.change = (...args) => {
            if (!live()) return
            if (this.#visible && sameList(this.#visible, args[0])) return
            // Setting up again can find the same results. Pass the same array, so that
            // state setters see no change.
            if (isCatalog) {
              if (!this.#controller && sameList(this.#reported, args[0])) args[0] = this.#reported
              this.#reported = args[0]
            }
            this.#options?.change?.(...args)
            if (live()) emit('pr-update', { value: args[0], args })
          }
          options[PICK] = (kind, ...args) => {
            if (!live()) return
            const detail = { value: args[0], args }
            // Links follow every selection. Only a new choice by the visitor is a change.
            this.dispatchEvent(new CustomEvent('pr-pick', {
              // change says that pr-change follows.
              detail: { ...detail, visitor: kind !== 'code', change: kind === 'new' },
            }))
            if (kind === 'new' && live()) emit('pr-change', detail)
          }
          // Map change reports include layout and resize. Only an activation is a choice.
          if (tag === 'pr-connected') options.activate = (key, layer, context) => {
            if (!live()) return
            this.#options?.activate?.(key, layer, context)
            if (live()) emit('pr-activate', { key, layer, context })
          }
          const controller = mount(node, options, this, emit, old)
          // Initial callbacks may remove or move their own element synchronously.
          if (!live()) return dispose(controller)
          // The page keeps the object it holds, now driving the new binding.
          this.#controller =
            old && controller?.destroy
              ? Object.defineProperties(old, Object.getOwnPropertyDescriptors(controller))
              : controller
          // Options set while mounting still start over on the next mount.
          if (this.#old) this.#old = undefined
        }
        emit('pr-ready', { control: node, controller: this.#controller })
      } catch (error) {
        const message = /undefined|null is not|not a function|not iterable|Cannot read/i.test(
          error.message
        )
          ? extra || 'Check the required children and options in the element directory.'
          : error.message
        const problem = new TypeError(tag + ' ' + message, { cause: error })
        console.warn(problem.message, error)
        emit('pr-error', { error: problem })
      }
    }
  }
  registry.define(tag, Component)
  return Component
}
