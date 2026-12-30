import type { discoveries as helper } from '../src/showtime/discoveries.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const discoveries: typeof helper
  }
}
