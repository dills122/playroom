import type { bindScene as helper } from '../src/showtime/scene-links.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const bindScene: typeof helper
  }
}
