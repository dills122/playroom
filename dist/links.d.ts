import type { linkControls as link } from '../src/showtime/links.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const linkControls: typeof link
  }
}
