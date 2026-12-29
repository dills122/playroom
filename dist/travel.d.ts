import type { travel as helper } from '../src/showtime/travel.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const travel: typeof helper
  }
}
