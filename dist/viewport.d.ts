import type { viewport as helper } from '../src/showtime/viewport.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const viewport: typeof helper
  }
}
