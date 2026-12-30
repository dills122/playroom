import type * as Actions from '../src/showtime/scene-actions.mjs' with { 'resolution-mode': 'import' }
declare global {
  namespace Playroom {
    const sceneAction: typeof Actions.sceneAction
    const sceneActions: typeof Actions.sceneActions
    const sceneInteractions: typeof Actions.sceneInteractions
  }
}
