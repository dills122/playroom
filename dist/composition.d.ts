import type { composition as helper } from '../src/showtime/composition.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const composition: typeof helper
  }
}
