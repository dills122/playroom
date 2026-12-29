import { safePlacement, type PlacementResult } from 'playroom-theme/placement'
import { travel, type TravelState } from 'playroom-theme/travel'
import { coordinateMotion, type MotionResult } from 'playroom-theme/motion'
import 'playroom-theme/motion.js'
import 'playroom-theme/travel.js'
import 'playroom-theme/placement.js'
import 'playroom-theme/elements'

const pin = document.createElement('a')
const placements: PlacementResult[] = []
const placement = safePlacement({
  alternatives: [{ name: 'above', offsetY: -0.8 }, { name: 'lawn', x: 0.81, y: 0.82 }],
  onChange: report => placements.push(report),
})
document.createElement('pr-connected').options = {
  project: { format: 'playroom-connected', title:'Tree', parameter:'Time', value:0, version:1,
    wide: {width:640,height:480,layers:[]} },
  attachments: [{element:pin, offsetY:0.3, placement}],
}
// @ts-expect-error both artwork fractions must be set
safePlacement({ alternatives: [{name:'lawn', x:0.3}] })
const doors = coordinateMotion(document.body, {
  groups: '.door', parts: '.leaf', onStop({group,active}) { group.toggleAttribute('data-lit',active) },
})
const status: Promise<MotionResult> = doors.update(group => group.id === 'workshop')
const states: TravelState[] = []
travel(document,{ onState: state => states.push(state), save: async ({signal}) => !signal.aborted,
  leave: () => doors.update(false), arrive: ({link}) => link?.focus() })
const classic: [typeof safePlacement, typeof coordinateMotion, typeof travel] =
  [Playroom.safePlacement, Playroom.coordinateMotion, Playroom.travel]
