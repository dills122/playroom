;(() => {
  const entries = workshopRecipes
  const picker = $('componentVariant')
  const preview = $('componentPreview')
  let mounted
  function choose(key, variant, publish = false) {
    const entry = entries[key]
    for (const b of $('componentMenu').children)
      b.setAttribute('aria-pressed', String(b.dataset.component === key))
    $('componentName').textContent = entry.title
    $('demoLink').href = document.querySelector('.gallery-link').href + '#?component=' + key
    $('componentTip').textContent = entry.tip
    $('moduleName').textContent = 'playroom-theme/' + (entry.module || key) + '.css'
    $('variantField').hidden = !entry.variants
    picker.replaceChildren()
    for (const value of entry.variants || []) picker.add(new Option(label(value), value))
    if (entry.variants?.includes(variant)) picker.value = variant
    function paint(publish) {
      const html = entry.render(picker.value)
      mounted?.destroy?.()
      preview.innerHTML = html
      mounted = entry.bind?.()
      $('componentCode').textContent = recipeCode(entry, picker.value)
      $('files').textContent = recipeFiles(key, entry)
        .map((f) => 'dist/' + f)
        .join(' · ')
      const style = picker.value ? '?style=' + encodeURIComponent(picker.value) : ''
      const recipe = $('openRecipe')
      recipe.hash = key + style + (style ? '&' : '?') + 'palette=' + document.body.dataset.playroom
      if (publish)
        history.pushState(null, '', '#components?demo=' + key + (style ? '&' + style.slice(1) : ''))
    }
    picker.onchange = () => paint(true)
    paint(publish)
  }
  for (const [key, entry] of Object.entries(entries)) {
    const button = document.createElement('button')
    button.className = 'sample-link'
    button.type = 'button'
    button.textContent = entry.title
    button.dataset.component = key
    button.onclick = () => {
      choose(key, null, true)
      if (matchMedia('(max-width: 48rem)').matches) {
        $('componentName').focus({ preventScroll: true })
        $('componentName').scrollIntoView({ block: 'start' })
      }
    }
    $('componentMenu').append(button)
  }
  $('copyComponent').onclick = () => copy($('componentCode').textContent)
  function restore() {
    const query = new URLSearchParams(location.hash.split('?')[1])
    const key = query.get('demo')
    choose(Object.hasOwn(entries, key) ? key : 'scene', query.get('style'))
  }
  new MutationObserver(() => {
    const a = $('openRecipe')
    a.hash = a.hash.replace(/palette=[a-z]+/, 'palette=' + document.body.dataset.playroom)
  }).observe(document.body, { attributes: true, attributeFilter: ['data-playroom'] })
  restore()
  addEventListener('hashchange', restore)
  if (location.hash.startsWith('#components?')) $('componentName').scrollIntoView()
})()
