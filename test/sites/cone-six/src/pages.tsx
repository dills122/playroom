import { useRef } from 'react'
import { firing, glazeById, KINDS, longDate, money, plural, shortDate, STAGES, unloaded, upcoming, type Booking } from './data'
import { actions, bookingFor, plan, ready, useStore } from './store'
import { KilnArt, PotPicture } from './art'
import { Crumbs, Empty, GlazeTile, StageChip, useTitle, useToast, type DialogElement } from './ui'

export function NotFound({ what, back }: { what: string; back: [string, string] }) {
  useTitle('Not found')
  return (
    <div className="page"><Empty title={`We cannot find that ${what}`}>
      <h1 className="sr-only" tabIndex={-1}>Not found</h1>
      <p>The link may be old, or it may have been saved on another device.</p>
      <a className="pr-button" href={back[0]}>{back[1]}</a>
    </Empty></div>
  )
}

export function Home() {
  useTitle('The studio today')
  const data = useStore()
  const toast = useToast()
  const firings = upcoming()
  const next = firings.find((f) => data.bookings.some((b) => b.firing === f.id)) ?? firings[0]!
  const { others, own, free } = plan(data, next)
  const waiting = ready(data)
  const active = data.pots.filter((p) => p.stage < 4 && !bookingFor(data, p.id)).sort((a, b) => b.stage - a.stage)
  const kept = data.shelf.flatMap((id) => glazeById(id) ?? []).slice(0, 4)
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-copy pr-stack">
          <h1 className="pr-heading hero-title" tabIndex={-1}>Clay in. Pots out.</h1>
          <p className="text-lg">Cone Six is a shared pottery studio. Follow each pot from the wheel to the kitchen shelf, find its glaze and book it a place in the kiln.</p>
          <div className="pr-cluster">
            <a className="pr-button" href={'#/kiln/' + next.id}>See this firing</a>
            <a className="pr-button" data-tone="paper" href="#/pots">Open my bench</a>
          </div>
          <p className="next-firing"><strong>{KINDS[next.kind].name}, {longDate(next.date)}.</strong> {own.length ? `${plural(own.length, 'pot')} of yours inside.` : 'None of yours booked yet.'} {free ? `${plural(free, 'space')} left.` : 'Full.'}</p>
        </div>
        <KilnArt firing={next} others={others} own={own} className="hero-kiln" />
      </section>
      <div className="page pr-stack">
        {waiting.map((b) => {
          const pots = data.pots.filter((p) => b.pots.includes(p.id))
          return (
            <section key={b.id} className="pr-notice collect" data-tone="success">
              <div className="flex gap-2">{pots.map((p) => <PotPicture key={p.id} pot={p} className="h-14 w-14" />)}</div>
              <div className="grow"><h2 className="pr-heading text-xl">Cool enough to collect</h2><p>{pots.map((p) => p.name).join(' and ')}, from {longDate(firing(b.firing)!.date)}.</p></div>
              <button type="button" className="pr-button" onClick={() => { actions.collect(b.id); toast('Collected and back on your bench') }}>Collect</button>
            </section>
          )
        })}
        <div className="pr-sidebar home-split">
          <section>
            <h2 className="pr-heading text-2xl">On your bench</h2>
            {active.length ? (
              <ul className="mt-3">{active.map((p) => (
                <li key={p.id}><a className="pr-list-item bench-row" href={'#/pots/' + p.id}>
                  <PotPicture pot={p} className="h-12 w-12" />
                  <span className="grow">{p.name}<small>{STAGES[p.stage]?.short}</small></span>
                  <StageChip stage={p.stage} />
                </a></li>
              ))}</ul>
            ) : <p className="mt-3">Nothing needs you right now. <a className="link" href="#/pots">Add a pot</a> after your next session.</p>}
          </section>
          <section>
            <h2 className="pr-heading text-2xl">Your glaze shelf</h2>
            {kept.length ? (
              <div className="kept mt-3">{kept.map((g) => <a key={g.id} href={'#/glazes/' + g.id} className="pr-tile"><GlazeTile glaze={g} /><strong>{g.name}</strong></a>)}</div>
            ) : <p className="mt-3">Star a few on the <a className="link" href="#/glazes">glaze wall</a> and they will wait here.</p>}
          </section>
        </div>
      </div>
    </div>
  )
}

const status = (b: Booking) => b.collected ? 'Collected' : unloaded(firing(b.firing)!) ? 'Ready to collect' : 'Booked'

export function TabPage() {
  useTitle('My tab')
  const data = useStore()
  const toast = useToast()
  const dialog = useRef<DialogElement>(null)
  const total = data.bookings.reduce((n, b) => n + b.fee, 0)
  const spacesUsed = data.bookings.reduce((n, b) => n + b.units, 0)
  return (
    <div className="pr-stack page">
      <header className="page-head"><h1 className="pr-heading" tabIndex={-1}>My tab</h1><p>Everything you have booked, and what to pay at the studio desk. We never take payment here.</p></header>
      <dl className="facts totals">
        <div><dt>Kiln fees</dt><dd>{money(total)}</dd></div>
        <div><dt>Spaces booked</dt><dd>{spacesUsed}</dd></div>
        <div><dt>Pots finished</dt><dd>{data.pots.filter((p) => p.stage === 4).length}</dd></div>
      </dl>
      {data.bookings.length ? (
        <div className="pr-data-scroll" tabIndex={0} role="region" aria-label="Bookings">
          <pr-data>
            <table className="pr-data">
              <thead><tr><th data-sort>Ticket</th><th data-sort>Firing</th><th data-sort>Kind</th><th data-sort="number">Pots</th><th data-sort="number">Fee</th><th data-sort>Status</th><th>Change</th></tr></thead>
              <tbody>{data.bookings.map((b) => {
                const f = firing(b.firing)!, state = status(b)
                return (
                  <tr key={b.id}>
                    <td><a className="link" href={'#/ticket/' + b.id}>{b.id}</a></td>
                    <td data-sort-value={f.date}>{shortDate(f.date)}</td>
                    <td>{KINDS[f.kind].name}</td>
                    <td>{b.pots.length}</td>
                    <td data-sort-value={b.fee}>{money(b.fee)}</td>
                    <td>{state}</td>
                    <td>{state === 'Booked' ? <CancelBooking booking={b} /> : state === 'Ready to collect' ? <button type="button" className="link" onClick={() => { actions.collect(b.id); toast('Collected and back on your bench') }}>Collect</button> : 'None'}</td>
                  </tr>
                )
              })}</tbody>
            </table>
          </pr-data>
        </div>
      ) : <Empty title="No kiln bookings"><p>Book shelf space for a dry or glazed pot and its ticket will appear here.</p><a className="pr-button" href="#/kiln">See firings</a></Empty>}
      <section className="pr-panel pr-stack">
        <h2 className="pr-heading text-xl">Kept on this device</h2>
        <p>Your pots, shelf and bookings live in this browser. Nobody else can see them, and clearing your browser data removes them.</p>
        <div className="pr-cluster">
          <button type="button" className="pr-button" data-tone="paper" onClick={() => dialog.current?.controller?.open()}>Start with an empty bench</button>
          <button type="button" className="pr-button" data-tone="paper" onClick={() => { actions.samples(); toast('Sample pots are back') }}>Bring back the sample pots</button>
        </div>
      </section>
      <pr-dialog ref={dialog}>
        <dialog className="pr-dialog" aria-labelledby="clear-title">
          <div className="pr-stack">
            <h2 className="pr-heading text-2xl" id="clear-title">Clear everything?</h2>
            <p>This removes {plural(data.pots.length, 'pot')}, {plural(data.bookings.length, 'booking')} and your glaze shelf from this device. It cannot be undone.</p>
            <div className="pr-dialog-actions">
              <button type="button" className="pr-button" data-tone="paper" onClick={() => dialog.current?.controller?.close()}>Keep them</button>
              <button type="button" className="pr-button" data-tone="danger" onClick={() => { dialog.current?.controller?.close(); actions.empty(); toast('Your bench is clear') }}>Clear everything</button>
            </div>
          </div>
        </dialog>
      </pr-dialog>
    </div>
  )
}

function CancelBooking({ booking, button }: { booking: Booking; button?: boolean }) {
  const toast = useToast()
  return <button type="button" className={button ? 'pr-button' : 'link'} data-tone={button ? 'paper' : undefined} aria-label={button ? undefined : `Cancel booking ${booking.id}`} onClick={() => {
    const undo = actions.cancel(booking.id)
    toast(`Booking ${booking.id} cancelled`, { action: { label: 'Undo', run: undo } })
  }}>{button ? 'Cancel booking' : 'Cancel'}</button>
}

export function TicketPage({ id }: { id: string }) {
  const data = useStore()
  const b = data.bookings.find((x) => x.id === id)
  useTitle(b ? 'Ticket ' + b.id : 'Not found')
  if (!b) return <NotFound what="ticket" back={['#/tab', 'See my bookings']} />
  const f = firing(b.firing)!
  const pots = data.pots.filter((p) => b.pots.includes(p.id))
  return (
    <div className="pr-stack page">
      <Crumbs trail={[['My tab', '#/tab']]} here={'Ticket ' + b.id} />
      <article className="kiln-ticket" data-kind={f.kind}>
        <header><p>{KINDS[f.kind].name}</p><h1 className="pr-heading" tabIndex={-1}>{longDate(f.date)}</h1><p>{status(b)}. {b.collected ? '' : `Collect from ${longDate(nextDay(f.date))}.`}</p></header>
        <ul>{pots.map((p) => <li key={p.id}><a href={'#/pots/' + p.id}><PotPicture pot={p} /><span>{p.name}</span></a></li>)}</ul>
        <footer><div><small>Ticket</small><b>{b.id}</b></div><div><small>Name</small><b>{b.name}</b></div><div><small>Spaces</small><b>{b.units}</b></div><div><small>Pay at desk</small><b>{money(b.fee)}</b></div></footer>
      </article>
      <div className="pr-cluster no-print">
        <button type="button" className="pr-button" onClick={() => print()}>Print ticket</button>
        <a className="pr-button" data-tone="paper" href={'#/kiln/' + f.id}>See the shelf</a>
        {status(b) === 'Booked' && <CancelBooking booking={b} button />}
      </div>
    </div>
  )
}
function nextDay(s: string) {
  const [y = 0, m = 1, d = 1] = s.split('-').map(Number)
  const n = new Date(y, m - 1, d + 1)
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`
}
