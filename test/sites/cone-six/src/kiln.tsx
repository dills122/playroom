import { useMemo, useRef, useState, type FormEvent } from 'react'
import { firing, glazeById, KINDS, longDate, money, plural, shortDate, spaces, today, unloaded, upcoming, type Firing, type Pot } from './data'
import { actions, bookingFor, mine, plan, useStore, type Data } from './store'
import { go, setQuery, type Route } from './router'
import { KilnArt, PotPicture } from './art'
import { Crumbs, Empty, useTitle, useToast, type DialogElement } from './ui'
import { NotFound } from './pages'

/** Which pots could go in, and if not, why. */
function suits(data: Data, f: Firing, pot: Pot): true | string {
  const booking = bookingFor(data, pot.id)
  if (booking) return unloaded(firing(booking.firing)!) ? '' : 'Already booked'
  if (pot.stage !== KINDS[f.kind].needs) return ''
  if (f.kind === 'bisque') return true
  const g = glazeById(pot.glaze)
  return g && 'cone' + g.cone === f.kind ? true : `${g?.name} needs cone ${g?.cone}`
}

export function KilnPage({ route }: { route: Route }) {
  useTitle('Kiln firings')
  const data = useStore()
  const [kind, setKind] = useState(route.query.get('for') ?? '')
  const [room, setRoom] = useState(false)
  const list = upcoming().filter((f) => !kind || f.kind === kind).map((f) => ({ f, ...plan(data, f) })).filter((x) => !room || x.free > 0)
  return (
    <div className="pr-stack page">
      <header className="page-head">
        <h1 className="pr-heading" tabIndex={-1}>Kiln firings</h1>
        <p>Three shelves, eight spaces each. Pick a day with room and book your pots in. The kiln cools overnight, so collect them the next morning.</p>
      </header>
      <form className="pr-filter-bar filters kiln-filters" role="search" aria-label="Firings" onSubmit={(e) => e.preventDefault()}>
        <label>Kind of firing
          <select className="pr-input" value={kind} onChange={(e) => { setKind(e.target.value); setQuery('kiln', new URLSearchParams(e.target.value ? { for: e.target.value } : {})) }}>
            <option value="">Every firing</option>
            {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}
          </select>
        </label>
        <label className="pr-choice"><input type="checkbox" checked={room} onChange={(e) => setRoom(e.target.checked)} />Only with room</label>
      </form>
      <p role="status" className="font-bold">{plural(list.length, 'firing')} in the next four weeks</p>
      <ol className="firings">
        {list.map(({ f, free }) => {
          const own = mine(data, f)
          return (
            <li key={f.id}>
              <a href={'#/kiln/' + f.id} data-kind={f.kind} className="pr-tile" data-layout="horizontal">
                <span className="when"><b>{f.date.slice(8).replace(/^0/, '')}</b>{shortDate(f.date).replace(/\d+/, '').replace(',', '')}</span>
                <span className="what">
                  <strong>{KINDS[f.kind].name}</strong>
                  <small>{KINDS[f.kind].temp}, {money(KINDS[f.kind].rate)} a space</small>
                  <progress className="pr-progress" max={24} value={24 - free} aria-label="Shelf space taken" />
                  <small>{free ? plural(free, 'space') + ' left' : 'Full'}</small>
                  {own.length > 0 && <span className="pr-chip" data-tone="sky">{plural(own.length, 'pot')} of yours</span>}
                </span>
              </a>
            </li>
          )
        })}
      </ol>
      {!list.length && <Empty title="No firing fits"><p>Untick the box or choose another kind of firing.</p></Empty>}
    </div>
  )
}

export function FiringPage({ id }: { id: string }) {
  const f = firing(id)
  const soon = f && (upcoming().some((x) => x.id === id) || f.date <= today())
  return f && soon ? <FiringDetail key={id} f={f} /> : <NotFound what="firing" back={['#/kiln', 'See the firing calendar']} />
}

function FiringDetail({ f }: { f: Firing }) {
  const kind = KINDS[f.kind]
  useTitle(`${kind.name}, ${shortDate(f.date)}`)
  const data = useStore()
  const toast = useToast()
  const [ids, setIds] = useState<string[]>([])
  const [name, setName] = useState(data.member)
  const [ready, setReady] = useState(false)
  const [tried, setTried] = useState(false)
  const dialog = useRef<DialogElement>(null)
  const open = f.date > today()
  const chosen = useMemo(() => data.pots.filter((p) => ids.includes(p.id) && !bookingFor(data, p.id)), [data, ids])
  const now = plan(data, f, chosen)
  const candidates = data.pots.map((pot) => ({ pot, fit: suits(data, f, pot) })).filter((x) => x.fit)
  const units = chosen.reduce((n, p) => n + spaces(p.width), 0)
  const booked = mine(data, f)

  function confirm(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    if (!name.trim() || !ready) {
      const form = event.currentTarget as HTMLFormElement
      form.querySelector<HTMLElement>(name.trim() ? '[name=ready]' : '[name=member]')?.focus()
      return
    }
    const booking = actions.book(f, chosen.map((p) => p.id), name.trim())
    dialog.current?.controller?.close()
    if (!booking) return toast('That space has just gone. Check the shelf and try again.')
    toast('Booked. Your ticket is ready.')
    go('ticket/' + booking.id)
  }

  return (
    <div className="pr-stack page">
      <Crumbs trail={[['Kiln firings', '#/kiln']]} here={shortDate(f.date)} />
      <div className="detail kiln-detail">
        <KilnArt firing={f} others={now.others} own={now.own} chosen={ids} />
        <div className="pr-stack">
          <h1 className="pr-heading" tabIndex={-1}>{kind.name}, {longDate(f.date)}</h1>
          <p className="text-lg">{kind.about}</p>
          <div className="pr-stat"><span>Room left</span><span role="status">{plural(now.free, 'space')}</span></div>
          <div className="pr-stat"><span>Each space</span><span>{money(kind.rate)}</span></div>
          {booked.length > 0 && <p className="pr-notice" data-tone="info">You have {booked.map((p) => p.name).join(' and ')} in this one.</p>}
          {!open ? <p className="pr-notice" data-tone="warning">{unloaded(f) ? 'This firing is finished.' : 'The kiln is firing today, so its shelves are closed.'}</p> : (
            <form className="pr-panel pr-stack" onSubmit={(e) => { e.preventDefault(); setTried(false); setReady(false); dialog.current?.controller?.open() }}>
              <fieldset className="pr-stack gap-2">
                <legend className="pr-heading mb-3 text-xl">Put your pots in</legend>
                {candidates.map(({ pot, fit }) => (
                  <label key={pot.id} className="pr-choice pot-choice">
                    <input type="checkbox" disabled={fit !== true} checked={chosen.includes(pot)} onChange={(e) => setIds((old) => e.target.checked ? [...old, pot.id] : old.filter((x) => x !== pot.id))} />
                    <PotPicture pot={pot} className="h-9 w-9" />
                    <span className="grow">{pot.name}<small>{fit === true ? plural(spaces(pot.width), 'space') : fit}</small></span>
                  </label>
                ))}
                {!candidates.length && <p>None of your pots are ready for this. {f.kind === 'bisque' ? 'It takes bone dry pots.' : `It takes glazed pots that need cone ${f.kind.slice(4)}.`} <a className="link" href="#/pots">Check your pots</a></p>}
              </fieldset>
              {now.left.length > 0 && <p className="pr-notice" data-tone="danger" role="alert">{now.left.map((p) => p.name).join(' and ')} will not fit on any shelf. Leave something out or pick another day.</p>}
              <div className="pr-stat text-xl"><span>{units ? plural(units, 'space') : 'Nothing chosen'}</span><output>{money(units * kind.rate)}</output></div>
              <button className="pr-button" disabled={!chosen.length || now.left.length > 0}>Book shelf space</button>
            </form>
          )}
        </div>
      </div>
      <pr-dialog ref={dialog}>
        <dialog className="pr-dialog" aria-labelledby="book-title">
          <form className="pr-stack" noValidate onSubmit={confirm}>
            <h2 className="pr-heading text-2xl" id="book-title">Book {plural(chosen.length, 'pot')} for {shortDate(f.date)}</h2>
            <ul>{chosen.map((p) => <li key={p.id} className="pr-list-item"><PotPicture pot={p} className="h-9 w-9" /><span className="grow">{p.name}</span><span>{money(spaces(p.width) * kind.rate)}</span></li>)}</ul>
            <div className="pr-stat text-xl"><span>To pay at the studio</span><span>{money(units * kind.rate)}</span></div>
            <label className="pr-field">Name for the ticket
              <input className="pr-input" name="member" value={name} maxLength={40} autoComplete="off" aria-invalid={tried && !name.trim() ? true : undefined} aria-describedby="member-help" onChange={(e) => setName(e.target.value)} />
              <span id="member-help" className={tried && !name.trim() ? 'pr-error text-sm' : 'text-sm font-normal'}>{tried && !name.trim() ? 'Add a name so the kiln team know whose pots they are.' : 'A first name or nickname is fine. It stays on this device.'}</span>
            </label>
            <label className="pr-choice"><input type="checkbox" name="ready" checked={ready} aria-invalid={tried && !ready ? true : undefined} aria-describedby={tried && !ready ? 'ready-error' : undefined} onChange={(e) => setReady(e.target.checked)} />{f.kind === 'bisque' ? 'They are completely dry' : 'Every foot is wiped clean'}</label>
            {tried && !ready && <p className="pr-error text-sm" id="ready-error">{f.kind === 'bisque' ? 'Damp clay can burst and damage other pots. Check them first.' : 'Glaze on the foot sticks to the shelf. Check them first.'}</p>}
            <div className="pr-dialog-actions">
              <button type="button" className="pr-button" data-tone="paper" onClick={() => dialog.current?.controller?.close()}>Go back</button>
              <button className="pr-button">Confirm booking</button>
            </div>
          </form>
        </dialog>
      </pr-dialog>
    </div>
  )
}
