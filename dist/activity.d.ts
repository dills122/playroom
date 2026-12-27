import type { activity as helper } from '../src/showtime/activity.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const activity: typeof helper
  }
}
