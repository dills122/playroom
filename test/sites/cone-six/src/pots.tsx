import { useMemo, useRef, useState } from 'react'
import { clayById, firing, glazeById, longDate, plural, shortDate, spaces, STAGES, unloaded, type Pot } from './data'
import { actions, bookingFor, inShelf, useStore } from './store'
import { go } from './router'
import { PotPicture } from './art'
import { Crumbs, Empty, GlazePicker, PotDialog, StageChip, useTitle, useToast, type DialogElement } from './ui'
import { NotFound } from './pages'

type Row = Pot & { glazeName: string; clayName: string; stageName: string }

export function PotsPage() {
  useTitle('My pots')
  const data = useStore()
  const { pots } = data
  const [form, setForm] = useState<HTMLFormElement | null>(null)
  const [found, setFound] = useState<Row[]>([])
  const [view] = useState(data.view)
  const dialog = useRef<DialogElement>(null)
  const rows = useMemo<Row[]>(() => pots.map((p) => ({ ...p, glazeName: glazeById(p.glaze)?.name ?? '', clayName: clayById(p.clay).name, stageName: STAGES[p.stage]?.name ?? '' })), [pots])
  const fixed = useMemo(() => form && {
    search: form.elements.namedItem('search') as HTMLInputElement,
    sort: form.elements.namedItem('order') as HTMLSelectElement,
    filters: { stage: form.elements.namedItem('stage') as HTMLSelectElement },
  }, [form])
  // `found` can be one update behind the store, so look each pot up again.
  const shown = found.flatMap((r) => rows.find((x) => x.id === r.id) ?? [])
  const tabs = useMemo(() => ({ active: view, change: actions.setView }), [view])

  return (
    <div className="pr-stack page">
      <header className="page-head with-action">
        <div>
          <h1 className="pr-heading" tabIndex={-1}>My pots</h1>
          <p>{pots.length ? `${plural(pots.filter((p) => p.stage < 4).length, 'pot')} on the go, ${pots.filter((p) => p.stage === 4).length} finished.` : 'Your bench is clear.'}</p>
        </div>
        <button type="button" className="pr-button" onClick={() => dialog.current?.controller?.open()}>Add a pot</button>
      </header>
      <PotDialog dialog={dialog} />
      <form ref={setForm} className="pr-filter-bar filters" role="search" aria-label="My pots" hidden={!pots.length} onSubmit={(e) => e.preventDefault()}>
        <label className="grow-2">Search<input name="search" type="search" className="pr-input" placeholder="Name, clay, glaze or note" /></label>
        <label>Stage<select name="stage" className="pr-input"><option value="">Every stage</option>{STAGES.map((s, i) => <option key={s.name} value={i}>{s.name}</option>)}</select></label>
        <label>Sort<select name="order" className="pr-input"><option value="featured">Newest first</option><option value="name">Name, A to Z</option><option value="stage">Earliest stage</option><option value="-stage">Nearly done</option></select></label>
        <button type="reset" className="pr-button" data-tone="paper">Clear</button>
      </form>
      {!pots.length && <Empty title="Nothing on your bench"><p>Add the pot you made today and follow it through the kiln.</p></Empty>}
      <div hidden={!pots.length} className="pr-stack">
        <pr-tabs className="pr-tabs" role="tablist" aria-label="Show pots as" options={tabs}>
          <button type="button" role="tab" id="tab-shelf" aria-controls="panel-shelf">Shelf</button>
          <button type="button" role="tab" id="tab-table" aria-controls="panel-table">Table</button>
        </pr-tabs>
        <p role="status" className="font-bold">{shown.length === pots.length ? `All ${plural(pots.length, 'pot')}` : `${shown.length} of ${plural(pots.length, 'pot')}`}</p>
        {!shown.length && pots.length > 0 && <Empty title="No pot matches"><p>Try another word or a different stage.</p></Empty>}
        <div role="tabpanel" id="panel-shelf" aria-labelledby="tab-shelf">
          {fixed && (
            <pr-catalog className="ware" options={{ ...fixed, items: rows, change: setFound }}>
              {shown.map((p) => {
                const b = bookingFor(data, p.id)
                return (
                  <a key={p.id} className="ware-pot" href={'#/pots/' + p.id}>
                    <PotPicture pot={p} />
                    <span className="board" />
                    <strong>{p.name}</strong>
                    <StageChip stage={p.stage} />
                    <small>{b && unloaded(firing(b.firing)!) ? 'Ready to collect' : b ? `In the kiln ${shortDate(firing(b.firing)!.date)}` : p.glazeName || p.clayName}</small>
                  </a>
                )
              })}
            </pr-catalog>
          )}
        </div>
        <div role="tabpanel" id="panel-table" aria-labelledby="tab-table">
          <div className="pr-data-scroll" tabIndex={0} role="region" aria-label="Pots table">
            <pr-data>
              <table className="pr-data">
                <thead><tr><th data-sort>Pot</th><th data-sort="number">Stage</th><th data-sort>Glaze</th><th data-sort="number">Width</th><th data-sort>Made</th><th>Remove</th></tr></thead>
                <tbody>
                  {shown.map((p) => (
                    <tr key={p.id}>
                      <td><a className="link" href={'#/pots/' + p.id}>{p.name}</a></td>
                      <td data-sort-value={p.stage}><StageChip stage={p.stage} /></td>
                      <td>{p.glazeName}</td>
                      <td data-sort-value={p.width}>{p.width} cm</td>
                      <td data-sort-value={p.made}>{shortDate(p.made)}</td>
                      <td><RemovePot pot={p} small /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </pr-data>
          </div>
        </div>
      </div>
    </div>
  )
}

function RemovePot({ pot, small, done }: { pot: Pot; small?: boolean; done?: () => void }) {
  const toast = useToast()
  return (
    <button type="button" className={small ? 'link' : 'pr-button'} data-tone={small ? undefined : 'paper'} aria-label={small ? `Remove ${pot.name}` : undefined} onClick={() => {
      const undo = actions.removePot(pot.id)
      done?.()
      toast(`${pot.name} removed`, { action: { label: 'Undo', run: undo } })
    }}>{small ? 'Remove' : 'Remove pot'}</button>
  )
}

export function PotPage({ id }: { id: string }) {
  const { pots } = useStore()
  const pot = pots.find((p) => p.id === id)
  return pot ? <PotDetail key={id} pot={pot} /> : <NotFound what="pot" back={['#/pots', 'Back to my pots']} />
}

function PotDetail({ pot }: { pot: Pot }) {
  useTitle(pot.name)
  const data = useStore()
  const toast = useToast()
  const edit = useRef<DialogElement>(null)
  const picker = useRef<DialogElement>(null)
  const [viewing, setViewing] = useState<number>()
  const glaze = glazeById(pot.glaze)
  const booking = bookingFor(data, pot.id)
  const f = booking && firing(booking.firing)
  const look = viewing ?? pot.stage
  const past = data.bookings.filter((b) => b.collected && b.pots.includes(pot.id))
  const path = useMemo(() => ({ done: Array.from({ length: pot.stage }, (_, i) => i), onSelect: setViewing }), [pot.stage])
  const need = pot.stage === 1 ? 'bisque' : 'cone' + glaze?.cone

  return (
    <div className="pr-stack page">
      <Crumbs trail={[['My pots', '#/pots']]} here={pot.name} />
      <div className="detail">
        <figure className="plinth"><PotPicture pot={pot} /><figcaption>{pot.width} cm wide, {pot.height} cm tall</figcaption></figure>
        <div className="pr-stack">
          <div><StageChip stage={pot.stage} /><h1 className="pr-heading mt-2" tabIndex={-1}>{pot.name}</h1></div>
          {pot.note && <p className="text-lg">{pot.note}</p>}
          <dl className="facts">
            <div><dt>Clay</dt><dd>{clayById(pot.clay).name}</dd></div>
            <div><dt>Glaze</dt><dd>{glaze ? <a className="link" href={'#/glazes/' + glaze.id}>{glaze.name}</a> : 'Not yet'}</dd></div>
            <div><dt>Made</dt><dd>{shortDate(pot.made)}</dd></div>
            <div><dt>Kiln space</dt><dd>{plural(spaces(pot.width), 'space')}</dd></div>
          </dl>
          <section className="pr-panel pr-stack">
            <h2 className="pr-heading text-xl">What to do next</h2>
            {booking && f ? (
              unloaded(f) ? <>
                <p>The kiln has cooled. {pot.name} was in the firing on {longDate(f.date)}.</p>
                <button type="button" className="pr-button self-start" onClick={() => { setViewing(undefined); actions.collect(booking.id); toast('Collected. Have a good look at it in daylight.') }}>Collect from the kiln</button>
              </> : <>
                <p>Booked into the kiln on <strong>{longDate(f.date)}</strong>. You can collect it the morning after.</p>
                <a className="pr-button self-start" data-tone="paper" href={'#/ticket/' + booking.id}>See kiln ticket</a>
              </>
            ) : <>
              <p>{STAGES[pot.stage]?.guide}</p>
              <div className="pr-cluster">
                {pot.stage === 0 && <button type="button" className="pr-button" onClick={() => { setViewing(undefined); actions.editPot(pot.id, { stage: 1 }); toast(`${pot.name} is bone dry`, { action: { label: 'Undo', run: () => actions.editPot(pot.id, { stage: 0 }) } }) }}>It is bone dry</button>}
                {(pot.stage === 1 || pot.stage === 3) && <a className="pr-button" href={`#/kiln?for=${need}`}>Find a {pot.stage === 1 ? 'bisque' : `cone ${glaze?.cone}`} firing</a>}
                {(pot.stage === 2 || pot.stage === 3) && <button type="button" className="pr-button" data-tone={pot.stage === 3 ? 'paper' : undefined} onClick={() => picker.current?.controller?.open()}>{pot.stage === 3 ? 'Change glaze' : 'Choose a glaze'}</button>}
              </div>
            </>}
          </section>
        </div>
      </div>
      <section className="pr-stack">
        <h2 className="pr-heading text-2xl">From clay to shelf</h2>
        <pr-path className="pr-path" role="group" aria-label="Stages" options={path}>
          {STAGES.map((s) => <button key={s.name} type="button">{s.name}</button>)}
        </pr-path>
        <div role="status" className="pr-notice" data-tone={look < pot.stage ? 'success' : 'hint'}>
          <strong>{STAGES[look]?.short}.</strong> {look < pot.stage ? 'Done. ' : look > pot.stage ? 'Still to come. ' : ''}{STAGES[look]?.guide}
        </div>
        {past.length > 0 && <p className="text-sm text-pr-muted">Fired so far: {past.map((b) => shortDate(firing(b.firing)!.date)).join(', ')}.</p>}
      </section>
      <div className="pr-cluster">
        <button type="button" className="pr-button" data-tone="paper" disabled={!!booking} onClick={() => edit.current?.controller?.open()}>Edit details</button>
        <RemovePot pot={pot} done={() => go('pots')} />
        {booking && <p className="text-sm text-pr-muted">Details are locked while it has a place in the kiln.</p>}
      </div>
      <PotDialog dialog={edit} pot={pot} />
      <GlazePicker dialog={picker} pot={pot} only={inShelf.has} />
    </div>
  )
}
