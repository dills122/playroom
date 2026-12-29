import type { safePlacement as helper } from '../src/showtime/placement.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const safePlacement: typeof helper
  }
}
