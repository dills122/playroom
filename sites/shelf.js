// The six projects stay independent. Keep an exit visible even several screens
// into a site, while retaining plain links for opening the files directly.
;(() => {
  const $ = id => document.getElementById(id)
  const params = new URLSearchParams(location.search)
  const demos = params.get('filters')
  if (demos) $('demos').hash = '?' + demos
  for (const card of document.querySelectorAll('#sites li')) {
    const link = card.querySelector('a')
    const target = new URL(link.href)
    const name = card.querySelector('h2').textContent
    card.querySelector('.under').setAttribute('aria-label', 'View source for ' + name)
    const route = new URL(location.href)
    route.searchParams.set('site', card.id)
    route.hash = ''
    link.href = route.href
    if (params.get('site') !== card.id) continue
    const frame = $('visit').querySelector('iframe')
    document.title = name + ' · Playroom examples'
    $('where').textContent = name + ' · Demo'
    $('launch').href = target
    route.searchParams.delete('site')
    route.hash = card.id
    $('return').href = route.href
    document.body.classList.add('visiting')
    $('visit').hidden = false
    frame.title = name
    frame.src = target
  }
})()
