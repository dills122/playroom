// Only the show and episode links tune the TV. Other destinations stay instant.
if (window.Playroom?.coverEffect) Playroom.travel?.(document, {
  selector: 'main a[href^="show-"], main a[href^="episode-"]',
  key: 'nick.tune', label: 'Tuning in…',
  ...Playroom.coverEffect('dial')
})
