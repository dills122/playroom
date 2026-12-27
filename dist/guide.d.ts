import type { guide as helper } from '../src/showtime/guide.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const guide: typeof helper
  }
}
