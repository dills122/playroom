// Browser bundles add one global function. Named imports stay tree-shakable.
import 'playroom-theme/sequence.js'
import 'playroom-theme/activity.js'
import 'playroom-theme/guide.js'
import 'playroom-theme/composition.js'
import 'playroom-theme/viewport.js'
import 'playroom-theme/atlas.js'
import 'playroom-theme/question.js'

const atlas: typeof import('playroom-theme/atlas').atlas = Playroom.atlas
const question: typeof import('playroom-theme/question').question = Playroom.question
const helpers = [
  Playroom.sequence,
  Playroom.activity,
  Playroom.guide,
  Playroom.composition,
  Playroom.viewport,
]
void [atlas, question, ...helpers]
