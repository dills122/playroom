import type {} from 'playroom-theme/elements/react'
import { StrictMode, useCallback, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { defineCatalog, defineCommand, defineData, defineDialog, defineFavorite, defineNav, definePath, definePicker, defineTabs, defineToast, type PlayroomTags } from 'playroom-theme/elements'
import type { ToastOptions } from 'playroom-theme/studio'
import './app.css'
import { GLAZES } from './data'
import { actions, ready, useStore } from './store'
import { go, useRoute } from './router'
import { Cones } from './art'
import { Toast } from './ui'
import { GlazePage, GlazeWall } from './glazes'
import { PotPage, PotsPage } from './pots'
import { FiringPage, KilnPage } from './kiln'
import { Home, NotFound, TabPage, TicketPage } from './pages'

for (const define of [defineCatalog, defineCommand, defineData, defineDialog, defineFavorite, defineNav, definePath, definePicker, defineTabs, defineToast]) define()

const LINKS = [['', 'Studio'], ['glazes', 'Glazes'], ['pots', 'My pots'], ['kiln', 'Kiln'], ['tab', 'My tab']] as const
const find = { run: (id: string) => go(id) }

function App() {
  const route = useRoute()
  const data = useStore()
  const toasts = useRef<PlayroomTags['pr-toast']>(null)
  const finder = useRef<PlayroomTags['pr-command']>(null)
  const main = useRef<HTMLElement>(null)
  const push = useCallback((text: string, options?: ToastOptions) => {
    // One notice at a time. A new action replaces the last one.
    toasts.current?.controller?.dismiss()
    toasts.current?.controller?.push(text, { duration: options?.action ? 9000 : 3500, ...options })
  }, [])

  // A new page starts at the top with its heading focused, except on first load.
  useEffect(() => {
    if (!route.n) return
    scrollTo(0, 0)
    main.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
  }, [route])
  useEffect(() => {
    const open = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
        e.preventDefault()
        finder.current?.controller?.open()
      }
    }
    addEventListener('keydown', open)
    return () => removeEventListener('keydown', open)
  }, [])

  const { page, id } = route
  const view =
    page === '' ? <Home /> :
    page === 'glazes' ? (id ? <GlazePage id={id} /> : <GlazeWall key={route.n} route={route} />) :
    page === 'pots' ? (id ? <PotPage id={id} /> : <PotsPage />) :
    page === 'kiln' ? (id ? <FiringPage id={id} /> : <KilnPage key={route.n} route={route} />) :
    page === 'tab' ? <TabPage /> :
    page === 'ticket' ? <TicketPage id={id} /> :
    <NotFound what="page" back={['#/', 'Back to the studio']} />
  const section = page === 'ticket' ? 'tab' : page

  return (
    <Toast value={push}>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus() }}>Skip to content</a>
      <header className="masthead">
        <a className="mark" href="#/"><Cones /><span>Cone Six Club</span></a>
        <pr-nav>
          <nav className="pr-nav" data-layout="scroll" aria-label="Main">
            {LINKS.map(([key, label]) => (
              <a key={key} href={'#/' + key} aria-current={section === key ? 'page' : undefined}>{label}{key === '' && ready(data).length > 0 && <span className="dot"><span className="sr-only"> (pots to collect)</span></span>}</a>
            ))}
          </nav>
        </pr-nav>
        <button type="button" className="find" onClick={() => finder.current?.controller?.open()}>Find</button>
      </header>
      {data.status === 'partial' || data.status === 'conflict' ? (
        <div className="pr-notice save" data-tone="warning" role="alert"><p className="grow">You changed the same thing in another tab. Which version should we keep?</p>
          <button type="button" className="pr-button" onClick={actions.keepMine}>Keep this one</button>
          <button type="button" className="pr-button" data-tone="paper" onClick={actions.takeTheirs}>Use the other tab</button></div>
      ) : data.status === 'memory' ? (
        <p className="pr-notice save" data-tone="warning" role="alert">This browser is not saving. Keep the tab open to keep your changes.</p>
      ) : data.status === 'invalid' ? (
        <p className="pr-notice save" data-tone="warning" role="alert">Your saved pots could not be read, so these are the samples. Your next change will replace the old save.</p>
      ) : null}
      <main id="main" ref={main} tabIndex={-1}>{view}</main>
      <footer className="foot"><p>Cone Six Club is an invented studio, built to try out Playroom. Bookings stay on this device.</p></footer>
      <pr-command ref={finder} options={find}>
        <dialog className="pr-command" aria-label="Find a glaze, pot or page">
          <input type="search" className="pr-input w-full" aria-label="Find a glaze, pot or page" placeholder="Glaze, pot or page" />
          {LINKS.map(([key, label]) => <button key={key} type="button" data-command={key}>{label}</button>)}
          {data.pots.map((p) => <button key={p.id} type="button" data-command={'pots/' + p.id}>{p.name} <small>my pot</small></button>)}
          {GLAZES.map((g) => <button key={g.id} type="button" data-command={'glazes/' + g.id}>{g.name} <small>{g.family.toLowerCase()} glaze</small></button>)}
          <p role="status" />
          <form method="dialog"><button className="pr-button" data-tone="paper">Close</button></form>
        </dialog>
      </pr-command>
      <pr-toast ref={toasts} className="pr-toast" role="status" />
    </Toast>
  )
}

createRoot(document.getElementById('app')!).render(<StrictMode><App /></StrictMode>)
