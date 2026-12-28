import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { CLAYS, clayById, FAMILIES, glazeById, GLAZES, type ClayId, type Glaze } from './data'
import { actions, bookingFor, inShelf, useStore } from './store'
import { go, setQuery, type Route } from './router'
import { GlazeTile, PotPicture } from './art'
import { Crumbs, Empty, StageChip, useTitle, useToast } from './ui'
import { NotFound } from './pages'

const RUNS = ['', 'Stays put', 'Softens', 'Runs']

function useKeep() {
  const toast = useToast()
  return (g: Glaze, on: boolean) => {
    actions.toggleShelf(g.id, on)
    toast(on ? `${g.name} is on your shelf` : `${g.name} taken off your shelf`)
  }
}

function Heart({ glaze, on, moves }: { glaze: Glaze; on: boolean; moves?: boolean }) {
  const keep = useKeep()
  // The element puts back its first aria-pressed whenever it is moved, and the catalog moves
  // its cards. There React owns the state and the button keeps only the Playroom class.
  if (moves) return (
    <button type="button" className="pr-favorite" data-action="keep" aria-pressed={on} aria-label={`Keep ${glaze.name} on my shelf`} onClick={() => keep(glaze, !on)}>
      <span aria-hidden="true">★</span>
    </button>
  )
  return (
    <pr-favorite options={{ change: (pressed) => keep(glaze, pressed) }}>
      <button type="button" className="pr-favorite" data-action="keep" aria-pressed={on} aria-label={`Keep ${glaze.name} on my shelf`}>
        <span aria-hidden="true">★</span>
      </button>
    </pr-favorite>
  )
}

export function GlazeWall({ route }: { route: Route }) {
  useTitle('Glaze wall')
  const { shelf } = useStore()
  const [params] = useState(() => new URLSearchParams(route.query))
  const [shelfOnly, setShelfOnly] = useState(params.has('shelf'))
  const [found, setFound] = useState(GLAZES.length)
  const [form, setForm] = useState<HTMLFormElement | null>(null)
  // One stable host per glaze. The catalog arranges the hosts, React fills them.
  const [hosts] = useState(() => new Map(GLAZES.map((g) => {
    const el = document.createElement('article')
    el.className = 'glaze pr-tile'
    return [g.id, el] as const
  })))
  const fixed = useMemo(() => {
    if (!form) return
    const control = (name: string) => form.elements.namedItem(name) as HTMLInputElement
    return {
      items: GLAZES, params, saved: inShelf, rankBy: 'name', plurals: true,
      search: control('search'), sort: control('order'),
      filters: { family: control('family'), surface: control('surface'), cone: control('cone'), food: control('food') },
      predicates: { food: (g: Glaze) => g.food },
    }
  }, [form, params])

  function remember(only: boolean) {
    if (only) params.set('shelf', '1')
    else params.delete('shelf')
    setQuery('glazes', params)
  }

  return (
    <div className="pr-stack page">
      <header className="page-head">
        <h1 className="pr-heading" tabIndex={-1}>The glaze wall</h1>
        <p>Twenty-four buckets, mixed in the back room. Star the ones you like and they will be on hand when a pot is ready.</p>
      </header>
      <form ref={setForm} className="pr-filter-bar filters" role="search" aria-label="Glazes" onSubmit={(e) => e.preventDefault()}
        onReset={() => { setShelfOnly(false); params.delete('shelf') }}>
        <label className="grow-2">Search<input name="search" type="search" className="pr-input" placeholder="Try speckled, liner or teapot" /></label>
        <label>Colour<select name="family" className="pr-input"><option value="">Any colour</option>{FAMILIES.map((f) => <option key={f}>{f}</option>)}</select></label>
        <label>Surface<select name="surface" className="pr-input"><option value="">Any surface</option><option>Gloss</option><option>Satin</option><option>Matte</option></select></label>
        <label>Firing<select name="cone" className="pr-input"><option value="">Any cone</option><option value="6">Cone 6</option><option value="10">Cone 10</option></select></label>
        <label>Sort<select name="order" className="pr-input"><option value="">Best match</option><option value="name">Name, A to Z</option><option value="movement">Steadiest first</option><option value="-movement">Runniest first</option></select></label>
        <label className="pr-choice"><input name="food" type="checkbox" value="yes" />Food safe</label>
        <label className="pr-choice"><input type="checkbox" checked={shelfOnly} onChange={(e) => { setShelfOnly(e.target.checked); remember(e.target.checked) }} />My shelf ({shelf.length})</label>
        <button type="reset" className="pr-button" data-tone="paper">Clear</button>
      </form>
      <p role="status" className="font-bold">{found === GLAZES.length ? `All ${found} glazes` : `${found} of ${GLAZES.length} glazes`}</p>
      {fixed && (
        <pr-catalog
          className="wall"
          options={{
            ...fixed,
            only: () => shelfOnly,
            render: (g: Glaze) => hosts.get(g.id)!,
            change: (list: Glaze[]) => { setFound(list.length); setQuery('glazes', params) },
          }}
        />
      )}
      {GLAZES.map((g) => createPortal(<GlazeCard glaze={g} on={shelf.includes(g.id)} />, hosts.get(g.id)!, g.id))}
      {!found && (
        <Empty title={shelfOnly && !shelf.length ? 'Your shelf is empty' : 'No glaze matches all of that'}>
          <p>{shelfOnly && !shelf.length ? 'Star a glaze on the wall and it will be kept here.' : 'Loosen one of the filters, or clear them all.'}</p>
        </Empty>
      )}
    </div>
  )
}

function GlazeCard({ glaze: g, on }: { glaze: Glaze; on: boolean }) {
  return (
    <>
      <GlazeTile glaze={g} />
      <div className="glaze-body">
        <h2><a href={'#/glazes/' + g.id}>{g.name}</a></h2>
        <Heart glaze={g} on={on} moves />
      </div>
      <p className="glaze-facts">Cone {g.cone}<span>{g.surface}</span><span>{RUNS[g.movement]}</span>{!g.food && <span className="not-food">Not for food</span>}</p>
    </>
  )
}

export function GlazePage({ id }: { id: string }) {
  const g = glazeById(id)
  return g ? <GlazeDetail key={id} glaze={g} /> : <NotFound what="glaze" back={['#/glazes', 'Back to the glaze wall']} />
}

function GlazeDetail({ glaze: g }: { glaze: Glaze }) {
  useTitle(g.name)
  const data = useStore()
  const toast = useToast()
  const [clay, setClay] = useState<ClayId>('white')
  const [target, setTarget] = useState('')
  const swatches = useMemo(() => ({ change: (i: number) => setClay(CLAYS[i]!.id) }), [])
  // Glazed pots can be washed off and redone until they have a place in the kiln.
  const waiting = data.pots.filter((p) => (p.stage === 2 || p.stage === 3) && p.glaze !== g.id && !bookingFor(data, p.id))
  const wearing = data.pots.filter((p) => p.glaze === g.id)
  const on = data.shelf.includes(g.id)
  const chosen = waiting.find((p) => p.id === target) ?? waiting[0]

  return (
    <div className="pr-stack page">
      <Crumbs trail={[['Glaze wall', '#/glazes']]} here={g.name} />
      <div className="detail">
        <div className="pr-stack">
          <GlazeTile glaze={g} clay={clay} className="big-tile" />
          <pr-picker className="pr-cluster" role="group" aria-label="Show on clay" options={swatches}>
            {CLAYS.map((c) => (
              <button key={c.id} type="button" className="pr-swatch clay" style={{ '--pr-swatch': c.fired }} aria-label={c.name} />
            ))}
          </pr-picker>
          <p className="text-sm text-pr-muted" role="status">Shown on {clayById(clay).name.toLowerCase()}</p>
        </div>
        <div className="pr-stack">
          <div className="flex items-start justify-between gap-4">
            <h1 className="pr-heading" tabIndex={-1}>{g.name}</h1>
            <Heart glaze={g} on={on} />
          </div>
          <p className="text-lg">{g.note}</p>
          <dl className="facts">
            <div><dt>Fires at</dt><dd>Cone {g.cone}</dd></div>
            <div><dt>Surface</dt><dd>{g.surface}</dd></div>
            <div><dt>Movement</dt><dd>{RUNS[g.movement]}</dd></div>
            <div><dt>Food</dt><dd>{g.food ? 'Safe' : 'Decorative only'}</dd></div>
          </dl>
          <p className="pr-notice" data-tone="hint"><strong>From the glaze book:</strong> {g.tip}</p>
          <form className="pr-panel pr-stack" onSubmit={(e) => {
            e.preventDefault()
            if (!chosen) return
            actions.editPot(chosen.id, { glaze: g.id, stage: 3 })
            toast(`${chosen.name} is glazed in ${g.name}`, { action: { label: 'Undo', run: () => actions.editPot(chosen.id, { glaze: chosen.glaze, stage: chosen.stage }) } })
          }}>
            <h2 className="pr-heading text-xl">Use it on a pot</h2>
            {chosen ? (
              <div className="pr-filter-bar">
                <label>Pots ready for glaze
                  <select className="pr-input" value={chosen.id} onChange={(e) => setTarget(e.target.value)}>
                    {waiting.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </label>
                <button className="pr-button">Glaze it</button>
              </div>
            ) : <p>None of your pots are waiting for glaze. A pot is ready once it comes out of the bisque firing.</p>}
          </form>
          {wearing.length > 0 && (
            <section>
              <h2 className="pr-heading text-xl">On your pots</h2>
              <ul>{wearing.map((p) => <li key={p.id}><a className="pr-list-item" href={'#/pots/' + p.id}><PotPicture pot={p} className="h-10 w-10" /><span>{p.name}</span><StageChip stage={p.stage} /></a></li>)}</ul>
            </section>
          )}
        </div>
      </div>
      <section className="pr-stack">
        <h2 className="pr-heading text-2xl">Good neighbours</h2>
        <div className="pr-collection neighbours">
          {g.pairs.map(glazeById).map((x) => x && <a key={x.id} className="pr-tile" href={'#/glazes/' + x.id}><GlazeTile glaze={x} /><strong>{x.name}</strong><small>{x.family}, {x.surface.toLowerCase()}, cone {x.cone}</small></a>)}
        </div>
      </section>
      <button type="button" className="pr-button self-start" data-tone="paper" onClick={() => go('glazes?family=' + g.family)}>More {g.family.toLowerCase()} glazes</button>
    </div>
  )
}
