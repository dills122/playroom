import type { sound as helper } from '../src/showtime/sound.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const sound: typeof helper
  }
}
