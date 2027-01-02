import { always, eventually } from '@antithesishq/bombadil'
import {
  actions,
  extract,
  getFingerprint,
  type ActionTemplate,
} from '@antithesishq/bombadil/browser'
export * from '@antithesishq/bombadil/browser/defaults/properties'

// Exercise the unchanged example pages. No test-only application hooks.
// Keep the generator away from links, printing and other external actions.
const page = extract(({ document, window, lastAction }) => {
  if (document.readyState !== 'complete') return null
  const field = (id: string) => document.querySelector<HTMLInputElement>('#' + id)!
  const text = (id: string) => field(id).textContent!.trim().replace(/\s+/g, ' ')
  const url = window.location
  const last =
    lastAction && typeof lastAction === 'object' && 'Click' in lastAction
      ? lastAction.Click.fingerprint
      : null
  const errors: string[] = []
  const assert = (value: unknown, label: string) => {
    if (!value) errors.push(label)
  }
  let selector = ''
  let pending = false
  let updatingAddress = false
  const active = document.activeElement?.id || ''
  const modal = document.querySelector('dialog[open]')
  if (url.pathname.endsWith('/library/')) {
    selector = modal ? 'dialog[open] button' : '#search, #find button, #shelf button'
    // Each query matches a word in the story itself. Results must actually change.
    const titles: Record<string, string> = {
      breakfast: 'One Last Toot',
      telescope: 'Moon for Two',
      shadow: 'A Red Dot',
      bakery: 'A Letter for Pip',
    }
    const query = field('search').value
    const books = Array.from(document.querySelectorAll('#shelf article'))
    const names = books.map((book) => book.querySelector('h2')!.textContent!)
    const expected = !query ? Object.values(titles) : titles[query] ? [titles[query]] : []
    pending =
      names.join('|') !== expected.join('|') ||
      text('count') !== expected.length + ' of 4' ||
      field('empty').hidden !== !!expected.length
    if (modal) {
      const book = books[names.indexOf(text('book'))]
      const pages = book?.querySelector('template')?.content.children
      const index = Number(text('number').split(' / ')[0]) - 1
      const story = pages?.[index]?.textContent?.trim().replace(/\s+/g, ' ')
      assert(modal.contains(document.activeElement), 'reading focus')
      assert(
        book &&
          book.querySelector('img')!.src ===
            document.querySelector<HTMLImageElement>('#scene')!.src,
        'book artwork'
      )
      assert(
        pages && story === text('story') && text('number') === index + 1 + ' / ' + pages.length,
        'story and counter'
      )
      assert(field('back').disabled === (index === 0), 'first page')
      assert(text('turn') === (index + 1 === pages?.length ? 'Finish' : 'Next'), 'last page')
      if (last?.textContent === 'Read') assert(index === 0, 'start at first page')
    }
    if (last?.textContent === 'Read') assert(modal, 'reader opened')
    if (last?.textContent === 'Finish') assert(!modal, 'reader closed')
  } else if (url.pathname.endsWith('/post/')) {
    selector = '#scenes button, #prev, #next, #message, #from, #to'
    const pictures = Array.from(document.querySelectorAll<HTMLElement>('#scenes button'))
    const picked = pictures.filter((button) => button.ariaPressed === 'true')
    const key = picked[0]?.dataset.key
    const image = picked[0]?.querySelector('img')
    const front = document.querySelector<HTMLImageElement>('#front')!
    assert(pictures.length === 4 && picked.length === 1, 'one thumbnail')
    assert(image?.src === front.src && image.alt === front.alt, 'postcard image and alt')
    assert(text('position') === pictures.indexOf(picked[0]) + 1 + ' / 4', 'picture counter')
    const matches = url.hash === '#picture/' + key || (!url.hash && key === 'harbor')
    // A refused write alone can defer the address. Keep generating actions
    // during recovery. A stale URL with no hint or a failed retry must fail.
    const status = field('address')
    updatingAddress = status.dataset.state === 'pending'
    assert(status.dataset.state !== 'failed', 'address retries exhausted')
    assert(updatingAddress ? !!status.textContent && !matches : matches, 'only the picture belongs in the address')
    for (const [id, copy] of [
      ['to', 'friend'],
      ['message', 'copy'],
      ['from', 'signature'],
    ]) {
      const input = field(id)
      assert(field(copy).textContent === (input.value.trim() || input.placeholder), id + ' preview')
    }
  } else if (url.pathname.endsWith('/weather/')) {
    selector = '#chart button, #temp, form button, #clear'
    const days = Array.from(document.querySelectorAll<HTMLElement>('#chart button'))
    const selected = days.filter((day) => day.ariaPressed === 'true')
    const day = field('day').value
    assert(
      days.length === 7 && selected.length === 1 && selected[0].dataset.key === day,
      'day picker and menu'
    )
    const readings: number[] = []
    for (const button of days) {
      const label = button.firstChild!.textContent!
      const sky = button.querySelector('small')!.textContent
      const bar = button.querySelector('i')!
      const empty = label === '—'
      assert(button.dataset.key === button.querySelector('strong')!.textContent, 'day name')
      assert(
        bar.dataset.sky === sky && (bar.style.visibility === 'hidden') === empty,
        'bar and sky'
      )
      if (!empty) readings.push(Number(label.slice(0, -1)))
      if (last?.textContent === 'Log day' && button.dataset.key === day)
        assert(
          label === Number(field('temp').value) + '°' && sky === field('sky').value,
          'saved reading'
        )
    }
    assert(
      text('summary') ===
        (readings.length
          ? readings.length +
            ' of 7 days · High ' +
            Math.max(...readings) +
            '°C · Low ' +
            Math.min(...readings) +
            '°C'
          : 'No readings yet. Choose a day below.'),
      'summary for displayed readings'
    )
    if (!field('temp').validity.valid) selector = '#chart button, #temp, #clear'
  } else errors.push('left the example')
  const clicks = Array.from(document.querySelectorAll(selector || ':not(*)')).flatMap((button) => {
    if (button.matches(':disabled')) return []
    const r = button.getBoundingClientRect()
    const x = Math.round(r.left + r.width / 2)
    const y = Math.round(r.top + r.height / 2)
    return button.contains(document.elementFromPoint(x, y))
      ? [{ fingerprint: getFingerprint(button), point: { x, y } }]
      : []
  })
  return {
    errors,
    pending,
    updatingAddress,
    clicks,
    active,
    modal: !!modal,
    value: active ? field(active)?.value ?? '' : '',
  }
})

export const mounted = eventually(() => !!page.current).within(5, 'seconds')
export const connectedViews = always(() => !page.current?.errors.length)
export const addressRecovers = always(() =>
  eventually(() => !page.current?.updatingAddress).within(13, 'seconds')
)
export const searchResults = always(() =>
  eventually(() => !page.current?.pending).within(2, 'seconds')
)
export const usePage = actions(() => {
  const state = page.current
  if (!state || state.pending) return ['Wait']
  const choices: ActionTemplate[] = state.clicks.map((Click) => ({ Click }))
  if (state.modal) choices.push({ PressKey: { code: 27 } })
  if (state.active === 'search' && !state.value)
    return [{ TypeText: { text: { Regexp: '(breakfast|telescope|shadow|bakery|zzzz)' } } }]
  if (state.active === 'temp') {
    const save = state.clicks.find((click) => click.fingerprint.textContent === 'Log day')
    if (save) choices.push({ Click: save }, { Click: save })
    choices.push({ PressKey: { code: 38 } }, { PressKey: { code: 40 } }, { PressKey: { code: 38 } })
  }
  if (['from', 'message', 'to'].includes(state.active))
    choices.push({ PressKey: { code: 8 } }, { TypeText: { text: { Regexp: '(Hi|Wave|99|Park)' } } })
  return choices.length ? choices : ['Wait']
})
