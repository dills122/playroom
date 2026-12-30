import type {} from 'playroom-theme/elements/react'
import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { definePlayroom } from 'playroom-theme/elements'
import { linkControls } from 'playroom-theme/links'
import { saveSlot } from 'playroom-theme/progress'

definePlayroom('pr-tabs', 'pr-dialog', 'pr-toast', 'pr-button')
const slot = saveSlot('field-book', { stars: 0 })
export function Notebook() {
  const root = useRef<HTMLElement>(null)
  const [switches, setSwitches] = useState(0)
  useEffect(() => {
    const tabs = root.current!.querySelector('pr-tabs')!
    const menu = root.current!.querySelector('select')!
    const views = linkControls({ page: [tabs, menu] }, {
      onChange() { setSwitches(n => n + 1) },
    })
    return () => views.destroy()
  }, [])
  const dialog = useRef<HTMLElementTagNameMap['pr-dialog']>(null)
  const messages = useRef<HTMLElementTagNameMap['pr-toast']>(null)
  const [stars, setStars] = useState(slot.data.stars)
  function change(n: number) {
    slot.data.stars = n
    setStars(n)
    if (!slot.save()) messages.current?.controller?.push('Changes kept in memory')
  }
  return (
    <section ref={root} data-playroom="midnight" style={{ '--pr-radius': '16px' }}>
      <select aria-label="View">
        <option value="stats">Scores</option>
        <option value="log">Log</option>
      </select>
      <span data-switches="">{switches}</span>
      <pr-tabs role="tablist" aria-label="Notebook">
        <button role="tab" data-key="log" id="first" aria-controls="log">
          Log
        </button>
        <button role="tab" data-key="stats" id="second" aria-controls="stats">
          Scores
        </button>
      </pr-tabs>
      <p id="log" role="tabpanel" aria-labelledby="first">
        Night walk
      </p>
      <div id="stats" role="tabpanel" aria-labelledby="second">
        <output>{stars}</output>
        <pr-button tone="blue">
          <button onClick={() => dialog.current?.controller?.open()}>Add star</button>
        </pr-button>
      </div>
      <pr-dialog ref={dialog}>
        <dialog aria-label="Confirm star">
          <button
            onClick={() => {
              change(stars + 1)
              dialog.current?.controller?.close()
              messages.current?.controller?.push('Star added', {
                action: { label: 'Undo', run: () => change(stars) },
              })
            }}
          >
            Confirm
          </button>
        </dialog>
      </pr-dialog>
      <pr-toast ref={messages} />
    </section>
  )
}
createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <Notebook />
  </StrictMode>
)
