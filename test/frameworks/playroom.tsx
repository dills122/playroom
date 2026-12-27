import 'playroom-theme/elements/react'
import { StrictMode, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { definePlayroom } from 'playroom-theme/elements'
import { saveSlot } from 'playroom-theme/progress'

definePlayroom('pr-tabs', 'pr-dialog', 'pr-toast', 'pr-button')
const slot = saveSlot('field-book', { stars: 0 })
export function Notebook() {
  const dialog = useRef<HTMLElementTagNameMap['pr-dialog']>(null)
  const messages = useRef<HTMLElementTagNameMap['pr-toast']>(null)
  const [stars, setStars] = useState(slot.data.stars)
  function change(n: number) {
    slot.data.stars = n
    setStars(n)
    if (!slot.save()) messages.current?.controller?.push('Changes kept in memory')
  }
  return (
    <section data-playroom="midnight" style={{ '--pr-radius': '16px' }}>
      <pr-tabs role="tablist" aria-label="Notebook">
        <button role="tab" id="first" aria-controls="log">
          Log
        </button>
        <button role="tab" id="second" aria-controls="stats">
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
