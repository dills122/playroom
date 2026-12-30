const assert = require('node:assert/strict')
const test = require('node:test')
const fc = require('fast-check')
const { sceneAction, sceneActions, sceneInteractions } = require('../dist/scene-actions.js')

const layer = (key, destination, discovery) => ({ type:'control', key, label:key, destination, discovery })
const project = { wide:{ layers:[
  layer('post','reader'), layer('slot','reader','letter'), layer('back','start'),
  layer('reader'), { type:'group', key:'box', hidden:true },
  { ...layer('old','reader','hidden'), parent:'box' },
  { ...layer('tag','reader','gone'), follow:'box' },
] }, destinations:[] }

test('resolve selection, hidden signs, home, shared and host-owned routes without a DOM', () => {
  assert.deepEqual(sceneActions(project, 'start').keys, ['reader','letter'])
  assert.equal(sceneAction(project, 'tall', 'slot'), null)
  assert.equal(sceneAction(project, 'wide', 'old'), null)
  assert.equal(sceneAction(project, 'wide', 'reader').destination, null)
  assert.equal(sceneAction({wide:project.wide}, 'wide', 'reader').destination, 'reader')
  assert.equal(sceneAction(project, 'wide', 'back', 'start').discovery, null)
  assert.equal(sceneAction(project, 'wide', 'slot').discovery, 'letter')
})

test('a rejected route and an aborted session leave discoveries untouched', () => {
  const messages = [], controller = new AbortController()
  const link = sceneInteractions(project, { world:{go:()=>false}, signal:controller.signal,
    onError:error=>messages.push(error) })
  assert.equal(link.activate(project.wide.layers[0]), false)
  controller.abort()
  assert.equal(link.activate(project.wide.layers[0]), false)
  assert.equal(link.discoveries.count, 0)
  assert.equal(messages.length, 1)
  assert.match(messages[0], /reader.*post/)
})

test('random paths across two layouts only credit accepted items, once, even with synchronous visits', () => {
  const tall = { layers:[layer('slot','reader','letter'),layer('key','reader','extra')] }
  const scene = { ...project, tall }
  const choices = [...project.wide.layers.slice(0,4), ...tall.layers]
  fc.assert(fc.property(fc.array(fc.tuple(fc.integer({ min:0, max:5 }), fc.boolean()), {
    minLength:1, maxLength:70,
  }), path => {
    const root = Object.assign(new EventTarget(), { querySelectorAll:()=>[] })
    const changed = [], model = new Set()
    let accepts
    const world = { home:'start', go(id, action) {
      if (accepts) root.dispatchEvent(new CustomEvent('pr:visit', { detail:{ id, world, action } }))
      return accepts
    } }
    const session = sceneInteractions(scene, { root, world, onError:()=>{}, onDiscover:key=>changed.push(key) })
    for (const [index, accept] of path) {
      accepts = accept
      const key = ['reader','letter',null,null,'letter','extra'][index]
      if (key && accept) model.add(key)
      assert.equal(session.activate(choices[index]), index === 3 || accept)
      assert.deepEqual(changed, [...model])
      assert.deepEqual(session.discoveries.keys, [...model])
      assert.equal(session.discoveries.total, 3)
    }
    session.destroy()
  }), { numRuns:250, seed:23064 })
})
