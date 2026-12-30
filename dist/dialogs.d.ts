import type { bindDialogs as helper } from '../src/showtime/dialogs.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const bindDialogs: typeof helper
  }
}
