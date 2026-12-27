import type { sequence as helper } from '../src/showtime/sequence.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const sequence: typeof helper
  }
}
