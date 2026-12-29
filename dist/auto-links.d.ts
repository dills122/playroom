import type { autoLinks as helper } from '../src/showtime/auto-links.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const autoLinks: typeof helper
  }
}
