import type { question as helper } from '../src/showtime/question.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const question: typeof helper
  }
}
