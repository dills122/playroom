// Each host owns the source. Keep controls outside the text that it reads or replaces.
;(() => {
  function manualCopy(text) {
    const dialog = document.createElement('dialog')
    dialog.className = 'docs-manual'
    dialog.setAttribute('aria-label', 'Copy code manually')
    dialog.innerHTML = '<label>Use your device’s Copy command<textarea readonly rows="8"></textarea></label><button type="button">Close</button>'
    const field = dialog.querySelector('textarea')
    field.value = text
    dialog.querySelector('button').onclick = () => dialog.close()
    dialog.onclose = () => dialog.remove()
    document.body.append(dialog)
    dialog.showModal()
    field.focus()
    field.select()
  }

  // Exporters retain their original value for downloads and form APIs.
  for (const field of document.querySelectorAll('textarea[data-snippet]')) {
    const pre = document.createElement('pre')
    pre.dataset.copyButton = field.dataset.copyButton
    pre.className = 'docs-export'
    field.after(pre)
    field.hidden = true
    function sync() {
      pre.dataset.snippet = field.dataset.snippet
      pre.textContent = field.value
    }
    field.addEventListener('input', sync)
    sync()
  }

  for (const pre of document.querySelectorAll('pre[data-snippet]')) {
    const source = pre.querySelector('code') || pre
    const panel = document.createElement('div')
    panel.className = 'docs-code'
    panel.innerHTML = '<div class="docs-bar"><strong></strong><span role="status"></span></div>'
    const bar = panel.firstElementChild
    const label = bar.firstElementChild
    const status = bar.lastElementChild
    const button = document.getElementById(pre.dataset.copyButton) || document.createElement('button')
    button.type = 'button'
    button.className = 'docs-copy'
    const wrap = document.createElement('button')
    wrap.type = 'button'
    wrap.className = 'docs-wrap'
    wrap.textContent = 'Wrap'
    wrap.setAttribute('aria-label', 'Wrap lines')
    wrap.setAttribute('aria-pressed', 'true')
    wrap.onclick = () => {
      const nowrap = pre.classList.toggle('docs-nowrap')
      wrap.setAttribute('aria-pressed', String(!nowrap))
      pre.scrollLeft = 0
    }
    bar.append(wrap, button)
    pre.before(panel)
    panel.append(pre)
    pre.tabIndex = 0

    let timer, revision = 0
    function reset() {
      clearTimeout(timer)
      status.textContent = ''
      button.removeAttribute('data-copied')
    }
    button.onclick = async () => {
      const request = ++revision
      const text = source.textContent
      reset()
      try {
        await navigator.clipboard.writeText(text)
        if (revision !== request) return
        button.dataset.copied = ''
        status.textContent = 'Copied!'
        timer = setTimeout(reset, 2000)
      } catch {
        if (revision === request) manualCopy(text)
      }
    }

    const observer = new MutationObserver(render)
    function render() {
      observer.disconnect()
      ++revision
      reset()
      const lang = pre.dataset.snippet
      label.textContent = pre.dataset.snippetLabel || ({ bash: 'Shell', javascript: 'JS' })[lang] || lang.toUpperCase()
      if (!pre.dataset.copyButton) button.textContent = 'Copy ' + (lang === 'bash' ? 'command' : label.textContent)
      if (!pre.hasAttribute('aria-label')) pre.setAttribute('aria-label', 'Example source')
      panel.hidden = pre.hidden
      const text = source.textContent
      const grammar = window.Prism?.languages[lang]
      // Offline scenes may contain megabytes of embedded assets.
      if (text && grammar && text.length < 100000) {
        source.innerHTML = Prism.highlight(text, grammar, lang)
        // Prism normalizes nonbreaking spaces. Never alter the host's copyable text.
        if (source.textContent !== text) source.textContent = text
      }
      if (source !== pre) observer.observe(source, { childList: true })
      observer.observe(pre, {
        childList: source === pre, attributes: true, attributeFilter: ['hidden', 'data-snippet']
      })
    }
    render()
  }
})()
