import type { inspect as helper } from '../src/showtime/devtools.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const inspect: typeof helper
  }
}
