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

const onlyChange = (a, b) =>
  [...new Set([...Object.keys(a), ...Object.keys(b)])].every(
    (key) => key === 'change' || Object.is(a[key], b[key])
  )

function dispose(controller) {
  if (controller?.destroy) controller.destroy()
  else if (typeof controller === 'function') controller()
}

export function register(tag, classNames, native, mount) {
  const styles = classNames.split(' ').filter(Boolean)
  const style = styles.at(-1)
  const registry = globalThis.customElements
  if (!registry) return
  if (registry.get(tag)) return registry.get(tag)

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
      // Frameworks pass a new callback on every render. Swap it without binding again.
      if (this.#target && old && value && onlyChange(old, value)) return
      this.#schedule()
    }
    get disabled() {
      return this.hasAttribute('disabled')
    }
    set disabled(on) {
      this.toggleAttribute('disabled', !!on)
    }
    get controller() {
      return this.#controller
    }
    get control() {
      return this.#target
    }
    connectedCallback() {
      this.#observer = new MutationObserver((changes) => {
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
      this.#observer.observe(this, { childList: true })
      // A parser-created element may connect before its HTML children exist.
      if (this.ownerDocument.readyState === 'loading') {
        this.#ready = () => this.#schedule()
        this.ownerDocument.addEventListener('DOMContentLoaded', this.#ready, { once: true })
      } else this.#schedule()
    }
    disconnectedCallback() {
      this.ownerDocument.removeEventListener('DOMContentLoaded', this.#ready)
      this.#observer?.disconnect()
      this.#release()
    }
    attributeChangedCallback(name) {
      if (this.#target && ['tone', 'variant', 'disabled'].includes(name)) this.#sync()
      else this.#schedule()
    }
    #schedule() {
      if (!this.isConnected || this.#queued) return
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
        if (native && !node.matches(native))
          console.warn(tag + ' expects a native child matching ' + native)
        if (mount && !this.hasAttribute('manual')) {
          const options = { ...this.#options }
          for (const key of ['active', 'columns', 'duration'])
            if (this.hasAttribute(key)) options[key] = Number(this.getAttribute(key))
          if (this.hasAttribute('debug')) options.debug = true
          options.change = (...args) => {
            this.#options?.change?.(...args)
            if (this.#target === node) emit('pr-change', { value: args[0], args })
          }
          const controller = mount(node, options, this)
          // Initial callbacks may remove or move their own element synchronously.
          if (this.#target !== node) return dispose(controller)
          this.#controller = controller
        }
        emit('pr-ready', { control: node, controller: this.#controller })
      } catch (error) {
        emit('pr-error', { error })
        if (this.hasAttribute('debug')) console.warn(tag, error)
      }
    }
  }
  registry.define(tag, Component)
  return Component
}
