import { createContext, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react'
import type { PlayroomTags } from 'playroom-theme/elements'
import type { ToastOptions } from 'playroom-theme/studio'
import { CLAYS, FORMS, GLAZES, plural, spaces, STAGES, today, type ClayId, type Form, type Glaze, type Pot } from './data'
import { actions } from './store'
import { GlazeTile, PotPicture } from './art'

export type DialogElement = PlayroomTags['pr-dialog']
export const Toast = createContext<(text: string, options?: ToastOptions) => void>(() => {})
export const useToast = () => useContext(Toast)

export function Crumbs({ trail, here }: { trail: [string, string][]; here: string }) {
  return (
    <nav className="pr-crumbs" aria-label="Breadcrumb">
      {trail.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
      <span aria-current="page">{here}</span>
    </nav>
  )
}

export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="empty pr-stack">
      <svg viewBox="0 0 160 60" aria-hidden="true"><path d="M4 50H156M22 50V58M138 50V58" stroke="currentColor" strokeWidth="4" /><path d="M58 50Q50 34 60 20H100Q110 34 102 50" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="5 5" /></svg>
      <h2 className="pr-heading text-xl">{title}</h2>
      {children}
    </div>
  )
}

export const StageChip = ({ stage }: { stage: number }) => (
  <span className="pr-chip stage" data-stage={stage}>{STAGES[stage]?.name}</span>
)

type Draft = { name: string; form: Form; clay: ClayId; width: string; height: string; made: string; note: string }
type Errors = Partial<Record<keyof Draft, string>>
const blank = (): Draft => ({ name: '', form: 'Mug', clay: 'white', width: '', height: '', made: today(), note: '' })

function check(d: Draft): Errors {
  const e: Errors = {}
  if (!d.name.trim()) e.name = 'Give the pot a name you will recognise on the shelf.'
  const size = (v: string, max: number, what: string) => {
    const n = Number(v)
    if (!v.trim() || !Number.isFinite(n)) return `Measure the ${what} in centimetres.`
    if (n < 2 || n > max) return `The ${what} must be between 2 and ${max} cm to fit our kiln.`
  }
  const width = size(d.width, 38, 'width'), height = size(d.height, 34, 'height')
  if (width) e.width = width
  if (height) e.height = height
  if (!d.made) e.made = 'Choose the day you made it.'
  else if (d.made > today()) e.made = 'That day has not happened yet.'
  return e
}

/** Add or edit a pot. `pot` undefined means a new one. */
export function PotDialog({ dialog, pot, onSaved }: { dialog: RefObject<DialogElement | null>; pot?: Pot; onSaved?: (id: string) => void }) {
  const [round, setRound] = useState(0)
  return (
    <pr-dialog ref={dialog}>
      <dialog className="pr-dialog" aria-labelledby="pot-title" onClose={() => setRound((n) => n + 1)}>
        <PotForm key={round} pot={pot} close={() => dialog.current?.controller?.close()} onSaved={onSaved} />
      </dialog>
    </pr-dialog>
  )
}

function PotForm({ pot, close, onSaved }: { pot?: Pot; close: () => void; onSaved?: (id: string) => void }) {
  const [draft, setDraft] = useState<Draft>(() => pot ? { ...pot, width: String(pot.width), height: String(pot.height) } : blank())
  const [tried, setTried] = useState(false)
  const toast = useToast()
  const form = useRef<HTMLFormElement>(null)
  const errors = tried ? check(draft) : {}
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }))
  const wide = Number(draft.width)

  function submit(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    const found = check(draft)
    const first = Object.keys(found)[0]
    if (first) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }
    const value = { ...draft, name: draft.name.trim(), note: draft.note.trim(), width: Number(draft.width), height: Number(draft.height) }
    const id = pot?.id ?? actions.addPot(value)
    if (pot) actions.editPot(pot.id, value)
    close()
    toast(pot ? `${value.name} updated` : `${value.name} is on your bench`)
    onSaved?.(id)
  }
  const field = (key: 'name' | 'width' | 'height' | 'made') => ({
    name: key,
    className: 'pr-input',
    value: draft[key],
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': errors[key] ? key + '-error' : undefined,
    onChange: (e: { target: HTMLInputElement }) => set(key, e.target.value),
  })
  const problem = (key: keyof Draft) => errors[key] && <span className="pr-error text-sm" id={key + '-error'}>{errors[key]}</span>

  return (
    <form ref={form} onSubmit={submit} noValidate className="pr-stack">
      <div className="pr-dialog-header">
        <h2 className="pr-heading text-2xl" id="pot-title">{pot ? 'Edit ' + pot.name : 'Add a pot'}</h2>
        <PotPicture pot={{ form: draft.form, clay: draft.clay, stage: pot?.stage ?? 0, glaze: pot?.glaze ?? null }} className="h-14 w-14" />
      </div>
      <label className="pr-field">Name<input {...field('name')} maxLength={40} autoComplete="off" placeholder="Blue soup bowl" />{problem('name')}</label>
      <div className="grid grid-cols-2 gap-4">
        <label className="pr-field">Shape
          <select className="pr-input" name="form" value={draft.form} onChange={(e) => set('form', e.target.value as Form)}>
            {FORMS.map((f) => <option key={f}>{f}</option>)}
          </select>
        </label>
        <label className="pr-field">Made on<input {...field('made')} type="date" max={today()} />{problem('made')}</label>
        <label className="pr-field">Widest point, cm<input {...field('width')} inputMode="decimal" autoComplete="off" />{problem('width')}</label>
        <label className="pr-field">Height, cm<input {...field('height')} inputMode="decimal" autoComplete="off" />{problem('height')}</label>
      </div>
      <p className="text-sm text-pr-muted" aria-live="polite">{wide >= 2 && wide <= 38 ? `Takes ${plural(spaces(wide), 'shelf space')} in the kiln.` : 'Width sets how many kiln shelf spaces it takes.'}</p>
      <fieldset className="pr-stack gap-2">
        <legend className="mb-2 font-bold">Clay</legend>
        <div className="pr-cluster">
          {CLAYS.map((c) => (
            <label key={c.id} className="pr-choice">
              <input type="radio" name="clay" value={c.id} checked={draft.clay === c.id} onChange={() => set('clay', c.id)} />
              <span className="clay-dot" style={{ background: c.fired }} />{c.name}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="pr-field">Notes<textarea className="pr-input" name="note" rows={3} maxLength={280} value={draft.note} onChange={(e) => set('note', e.target.value)} /></label>
      <div className="pr-dialog-actions">
        <button type="button" className="pr-button" data-tone="paper" onClick={close}>Cancel</button>
        <button type="submit" className="pr-button">{pot ? 'Save changes' : 'Add pot'}</button>
      </div>
    </form>
  )
}

/** The catalog draws plain buttons here. `render` is inline, so it always sees the current choice. */
export function GlazePicker({ dialog, pot, only }: { dialog: RefObject<DialogElement | null>; pot: Pot; only: (id: string) => boolean }) {
  const [choice, setChoice] = useState(pot.glaze)
  const [mineOnly, setMineOnly] = useState(false)
  const [count, setCount] = useState(GLAZES.length)
  const [search, setSearch] = useState<HTMLInputElement | null>(null)
  const saved = useMemo(() => ({ has: (id: string | number) => only(String(id)) }), [only])
  const toast = useToast()
  const picked = GLAZES.find((g) => g.id === choice)
  const close = () => dialog.current?.controller?.close()
  return (
    <pr-dialog ref={dialog}>
      <dialog className="pr-dialog picker" aria-labelledby="picker-title" onClose={() => setChoice(pot.glaze)}>
        <div className="pr-stack">
          <h2 className="pr-heading text-2xl" id="picker-title">Glaze {pot.name}</h2>
          <div className="pr-filter-bar">
            <label>Search the wall<input ref={setSearch} type="search" className="pr-input" placeholder="blue, matte, runs" /></label>
            <label className="pr-choice"><input type="checkbox" checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} />My shelf only</label>
          </div>
          <div className="picker-list">
            {search && (
              <pr-catalog
                role="group"
                aria-label="Glazes"
                options={{
                  items: GLAZES,
                  search,
                  saved,
                  rankBy: 'name',
                  plurals: true,
                  only: () => mineOnly,
                  render: (g: Glaze) => {
                    const b = document.createElement('button')
                    b.type = 'button'
                    b.className = 'pick'
                    b.dataset.action = 'pick'
                    b.setAttribute('aria-pressed', String(g.id === choice))
                    b.style.setProperty('--thin', g.colours[0])
                    b.style.setProperty('--main', g.colours[1])
                    b.style.setProperty('--pool', g.colours[2])
                    const name = document.createElement('strong'), info = document.createElement('small')
                    name.textContent = g.name
                    info.textContent = `Cone ${g.cone}, ${g.surface.toLowerCase()}`
                    b.append(document.createElement('i'), name, info)
                    b.onclick = () => setChoice(g.id === choice ? null : g.id)
                    return b
                  },
                  change: (list: Glaze[]) => setCount(list.length),
                }}
              />
            )}
            {!count && <p className="pr-notice" data-tone="hint">{mineOnly ? 'Nothing on your shelf matches. Save glazes from the glaze wall, or untick the box.' : 'No glaze matches. Try a colour or a surface.'}</p>}
          </div>
          <p role="status" className="font-bold">{picked ? `${picked.name}. Goes in a cone ${picked.cone} firing.` : 'Nothing chosen yet.'}</p>
          <div className="pr-dialog-actions">
            <button type="button" className="pr-button" data-tone="paper" onClick={close}>Cancel</button>
            <button type="button" className="pr-button" disabled={!picked} onClick={() => {
              if (!picked) return
              actions.editPot(pot.id, { glaze: picked.id, stage: 3 })
              close()
              toast(`${pot.name} is glazed in ${picked.name}`)
            }}>Glaze it</button>
          </div>
        </div>
      </dialog>
    </pr-dialog>
  )
}

export function useTitle(title: string) {
  useEffect(() => { document.title = `${title} | Cone Six Club` }, [title])
}
export { GlazeTile }
