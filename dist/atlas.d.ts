import type { atlas as helper } from '../src/showtime/atlas.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const atlas: typeof helper
  }
}
