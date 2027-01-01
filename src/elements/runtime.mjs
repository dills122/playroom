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

const setupHints = {
  'pr-directory': 'Provide options.board with .pr-anchor links and options.toggle.',
  'pr-pattern': 'Provide options.items, start, screen and message.',
  'pr-place': 'Provide options.items with an image inside each stamp button.',
  'pr-sequence': 'Provide options.items as an array or a function that returns one.',
  'pr-storyboard': 'Provide options.frames, image, caption, play, reset, strip and message.',
  'pr-connected': 'Set options.project to an exported connected project.'
}

const changedKeys = (a, b) =>
  [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(
    (key) => key !== 'change' && !Object.is(a[key], b[key])
  )
const sameList = (a, b) => a?.length === b?.length && a?.every((item, i) => item === b[i])
// Functions that can be replaced in place, besides change.
const swappable = {
  'pr-catalog': ['render', 'only', 'focusOnRemove'],
  'pr-path': ['onSelect'],
  'pr-command': ['run'],
}

// Helpers call options[PICK](kind, ...args) after change() when the call was a selection:
// 'new' or 'again' for the visitor, 'code' for a method the page called.
const PICK = Symbol.for('playroom.pick')

function dispose(controller) {
  if (controller?.destroy) controller.destroy()
  else if (typeof controller === 'function') controller()
}

// Returns the page it brought into view. Other edits must leave a scrolled menu alone.
// A menu that is not on screen yet has nothing to scroll, so try again on its next edit.
function revealCurrent(nav, last) {
  const current =
    nav.clientWidth &&
    nav.dataset.layout === 'scroll' &&
    nav.querySelector(':scope > [aria-current]:not([aria-current="false"])')
  if (!current) return
  const href = current.getAttribute('href')
  const page = { nav, current, href }
  // Drawing the whole menu again replaces its links without changing the page.
  if (
    last?.nav === nav &&
    (last.current === current || (!nav.contains(last.current) && last.href === href))
  )
    return page
  const link = current.getBoundingClientRect(),
    box = nav.getBoundingClientRect()
  const start = box.left + nav.clientLeft
  nav.scrollLeft +=
    link.left < start ? link.left - start : Math.max(0, link.right - start - nav.clientWidth)
  return page
}

export function register(tag, classNames = tag, native = '', mount) {
  const styles = classNames.split(' ').filter(Boolean)
  const style = styles.at(-1)
  const registry = globalThis.customElements
  if (!registry) return
  if (registry.get(tag)) return registry.get(tag)
  const isCatalog = tag === 'pr-catalog'
  const swaps = swappable[tag] || []
  const needsOptions = isCatalog || setupHints[tag]

  class Component extends HTMLElement {
    static observedAttributes = observed
    #options
    #controller
    #target
    #queued = false
    #observer
    #added = []
    #attrs = new Map()
    #ready
    #page
    #redrawing
    #visible
    #reported
    // A bound element has a change to apply that arrived while it was out of the page.
    #stale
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
    // A removed element has neither, even while its teardown is still to come.
    get controller() {
      return this.isConnected ? this.#controller : undefined
    }
    get control() {
      return this.isConnected ? this.#target : undefined
    }
    connectedCallback() {
      // Back before its teardown ran, so this was a move. Keep the controller and what it shows.
      if (this.#observer) {
        if (tag === 'pr-nav' && this.#target) this.#page = revealCurrent(this.#target)
        // A moved modal loses its backdrop. Set an open one up again, which closes it.
        if (!this.#target || this.#stale || this.#target.matches('dialog[open]')) this.#schedule()
        return
      }
      this.#observer = new MutationObserver((changes) => {
        if (tag === 'pr-nav' && this.#target) this.#page = revealCurrent(this.#target, this.#page)
        if (
          !this.#target ||
          !this.contains(this.#target) ||
          changes.some((c) =>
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
          this.#schedule()
      })
      this.#observer.observe(
        this,
        tag === 'pr-nav'
          ? { childList: true, subtree: true, attributeFilter: ['aria-current', 'data-layout'] }
          : { childList: true }
      )
      this.#schedule()
    }
    disconnectedCallback() {
      // A move disconnects and reconnects in one task. Tear down only if it stays out.
      queueMicrotask(() => {
        if (this.isConnected || !this.#observer) return
        this.ownerDocument.removeEventListener('DOMContentLoaded', this.#ready)
        this.#ready = undefined
        removeEventListener('load', this.#late)
        this.#observer.disconnect()
        this.#observer = undefined
        this.#page = undefined
        this.#release()
      })
    }
    // Listeners and observers belong to the old document.
    adoptedCallback() {
      this.#stale = true
    }
    attributeChangedCallback(name) {
      if (this.#target && ['tone', 'variant', 'disabled'].includes(name)) this.#sync()
      else this.#schedule()
    }
    #schedule() {
      if (!this.isConnected) this.#stale = true
      if (!this.isConnected || this.#queued || this.#ready) return
      // Pre-upgrade options, attributes and parsed children must share one initial mount.
      if (this.ownerDocument.readyState === 'loading') {
        this.#ready = () => {
          this.#ready = undefined
          this.#schedule()
        }
        this.ownerDocument.addEventListener('DOMContentLoaded', this.#ready, { once: true })
        return
      }
      this.#queued = true
      queueMicrotask(() => {
        this.#queued = false
        if (this.isConnected) this.refresh()
      })
    }
    #release() {
      const controller = this.#controller
      this.#controller = undefined
      dispose(controller)
      if (!this.#target) return
      delete this.dataset.prHost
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
      if (!this.isConnected) return
      this.#stale = false
      this.#release()
      // A helper's own drawing is never the author's content.
      const children = [...this.children].filter((n) => !n.hasAttribute('data-pr-drawn'))
      const node =
        children.find((n) => n.hasAttribute('data-pr-root')) ||
        (native && children.find((n) => n.matches(native))) ||
        (style && children.find((n) => n.classList.contains(style))) ||
        this
      this.#target = node
      this.dataset.prHost = node === this ? 'block' : 'wrap'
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
        if (tag === 'pr-nav') this.#page = revealCurrent(node, this.#page)
        if (mount && !this.hasAttribute('manual')) {
          if (needsOptions && !this.#options && this.ownerDocument.readyState !== 'complete')
            return addEventListener('load', this.#late, { once: true })
          const options = { ...this.#options }
          for (const key of ['active', 'columns', 'duration'])
            if (this.hasAttribute(key)) options[key] = Number(this.getAttribute(key))
          if (this.hasAttribute('debug')) options.debug = true
          // A removed element reports nothing, even while its teardown is still to come.
          const live = () => this.isConnected && this.#target === node
          for (const key of swaps) {
            const first = options[key]
            if (first?.call) options[key] = (...args) => (this.#options?.[key] ?? first)(...args)
          }
          options.change = (...args) => {
            if (!this.isConnected || this.#visible && sameList(this.#visible, args[0])) return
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
            if (!this.isConnected) return
            this.#options?.activate?.(key, layer, context)
            if (live()) emit('pr-activate', { key, layer, context })
          }
          const controller = mount(node, options, this, emit)
          // Initial callbacks may remove or move their own element synchronously.
          if (!live()) {
            if (!this.isConnected) this.#stale = true
            return dispose(controller)
          }
          this.#controller = controller
        }
        emit('pr-ready', { control: node, controller: this.#controller })
      } catch (error) {
        const message = /undefined|null is not|not a function|not iterable|Cannot read/i.test(
          error.message
        )
          ? setupHints[tag] || 'Check the required children and options in the element directory.'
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
