import type * as Effects from '../src/showtime/effects.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const coverEffect: typeof Effects.coverEffect
    const zoomTo: typeof Effects.zoomTo
  }
}
