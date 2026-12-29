import type { coordinateMotion as helper } from '../src/showtime/motion.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const coordinateMotion: typeof helper
  }
}
