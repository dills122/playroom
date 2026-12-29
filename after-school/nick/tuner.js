// Only the show and episode links tune the TV. Other destinations stay instant.
(() => {
  const dial = document.createElement('div')
  dial.className = 'dial'
  dial.setAttribute('aria-hidden', 'true')
  const tune = () => dial.getAnimations?.()[0]?.finished
  window.Playroom?.travel?.(document, {
    selector: 'main a[href^="show-"], main a[href^="episode-"]',
    key: 'nick.tune', label: 'Tuning in…', cover: dial,
    leave: tune, arrive: tune
  })
})()
