// Run the same fixtures locally and on an installed archive. Keep all traces,
// including a counterexample's original (unreduced) action sequence.
import { spawn } from 'node:child_process'
import { appendFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { exampleServer } from '../worlds/server.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
const groups = {
  selection: {
    auto: ['controls.html', 'controls'],
    explicit: ['controls.html?manual', 'controls'],
    'redraw-auto': ['controls.html?follow', 'controls'],
    'redraw-explicit': ['controls.html?follow&manual', 'controls'],
  },
  partners: {
    chain: ['chain.html', 'contract', 'selectionMatches'],
    'chain-manual': ['chain.html?manual', 'contract'],
    'chain-late': ['chain.html?late', 'contract'],
    recovery: ['recovery.html', 'contract', 'ownershipMatches'],
  },
  ownership: {
    availability: ['availability.html', 'contract', 'focusMatches'],
    scopes: ['nested.html', 'contract', 'reportsMatch'],
    'inner-first': ['nested.html?inner', 'contract'],
    'outer-first': ['nested.html?outer', 'contract'],
    helpers: ['helpers.html', 'contract', 'focusMatches'],
    lifecycle: ['lifecycle.html', 'contract', 'bindingsMatch'],
  },
  collections: {
    shelf: ['shelf.html', 'contract', 'focusMatches'],
    writers: ['writers.html', 'contract', 'persistenceMatches'],
  },
  interop: {
    commands: ['commands.html', 'contract', 'targetsMatch'],
    backstage: ['backstage.html', 'contract', 'reportsMatch'],
    'scene-scope': ['scene-scope.html', 'contract', 'progressMatches'],
  },
  layout: {
    'fit-refresh': ['fit-refresh.html', 'contract', 'fitMatches'],
    kinetic: ['kinetic.html', 'contract', 'geometryMatches'],
    'fluid-fit': ['fluid-fit.html', 'contract', 'fitMatches'],
    'responsive-board': ['responsive-board.html', 'contract', 'geometryMatches'],
  },
  stress: {
    'interrupt-trip': ['interrupt-trip.html', 'contract', 'travelMatches'],
    'interrupt-motion': ['interrupt-motion.html', 'contract', 'motionMatches'],
    'rapid-swap': ['rapid-swap.html', 'contract', 'reportsMatch'],
    'deep-layout': ['deep-layout.html', 'contract', 'geometryMatches'],
    'grid-resize': ['grid-resize.html', 'contract', 'focusMatches'],
  },
  treehouse: {
    'tree-map': ['/after-school/sector-v/', 'treehouse'],
    'tree-hatches': ['treehouse.html?hatches', 'contract', 'motionMatches'],
    'tree-flight': ['treehouse.html?flight', 'contract', 'motionMatches'],
    'tree-layout': ['treehouse.html?layout', 'contract', 'geometryMatches'],
    'tree-history': ['treehouse.html?history', 'contract', 'travelMatches'],
    'tree-file': ['treehouse.html?file', 'contract', 'persistenceMatches'],
  },
  examples: {
    radio: ['/docs/composing/', 'radio'],
    library: ['/examples/library/', 'examples'],
    postcard: ['/examples/post/', 'examples'],
    weather: ['/examples/weather/', 'examples'],
    garden: ['/examples/garden/', 'garden'],
  },
}

const all = Object.assign({}, ...Object.values(groups))
// Keep old trace names valid. The three unassisted paths are now the defaults.
const targetsByName = {
  ...all,
  'sync-retry': ['interrupt-trip.html?sync', 'contract'],
  'auto-refit': ['fit-refresh.html?auto', 'contract'],
  'nested-mount': ['deep-layout.html?cold', 'contract'],
}
// Guard against vacuous passes, e.g. an overlay hiding a whole control.
// Inspect only generated actions, never a property's diagnostics or replay command.
const coverage = {
  '/after-school/sector-v/': ['Exterior', 'Cutaway', 'Motion', 'Pressing Escape', 'Pressing Enter',
    '1 · Lookout', '2 · Command center', '3 · Crew quarters', '4 · Hangar', '5 · 2×4 workshop', '6 · Secret basement',
    '1Lookout', '2Command center', '3Crew quarters', '4Hangar', '52×4 workshop', '6Secret basement'],
  'treehouse.html?hatches': ['Early', 'Midway', 'Last latch', 'Reverse twice'],
  'treehouse.html?flight': ['Approach', 'Blackout', 'Door light', 'Cancel late', 'Switch entry'],
  'treehouse.html?layout': ['Narrow', 'Wide', 'Rotate', 'Next room', 'Previous room'],
  'treehouse.html?history': ['Enter and back', 'Change room', 'Cancel trip', 'Toggle motion'],
  'treehouse.html?file': ['Choose mission', 'Save mission', 'Field file', 'Reload'],
  'availability.html': ['Block entry', 'Hide row', 'Toggle fieldset', 'Reopen seat', 'Redraw seats', 'Switch owner', 'Focus first'],
  'controls.html': [
    'Pick ',
    'Tab ',
    'Code next',
    'Restore previous',
    'Reset',
    'Redraw both',
    'Clone both',
    'Refresh picker',
  ],
  'chain.html': [
    'Pick ',
    'Tab ',
    'Map ',
    'Visit ',
    'Previous',
    'Next',
    'Reset',
    'Restore',
    'Resize board',
    'Reconnect',
    'Redraw',
    'Pressing ArrowLeft',
    'Pressing ArrowDown',
  ],
  'recovery.html': [
    'Start reload',
    'Repair reload',
    'Form reset',
    'Disable default',
    'Restore C',
    'Move buttons',
  ],
  'nested.html': [
    'Outer ',
    'Inner ',
    'Move section',
    'Rebuild parent',
    'Remount owner',
    'Restore inner',
  ],
  'helpers.html': [
    'Details',
    'Commands',
    'Favorite',
    'Pin',
    'Show Undo',
    '"Undo"',
    ' desk',
    'Pressing Escape',
  ],
  'lifecycle.html': [
    'Move all',
    'Reverse order',
    'Remove and return',
    'Next palette',
    'Toggle favorite',
    'Refresh favorite',
  ],
  'shelf.html': [
    'Star Birds', 'Star Fish', 'Star Trees', 'Saved only', 'Reverse order',
    'Restore all', 'Reopen shelf', 'Pressing Space',
  ],
  'writers.html': [
    'Left bee', 'Right bee', 'Left bat', 'Right bat', 'Left fox', 'Right fox',
    'Refresh left', 'Refresh right', 'Edit both copies', 'Clear during edit', 'Import old stamps',
  ],
  'scene-scope.html': [
    'Toggle child scope', 'Move station dial', 'Move annex dial', 'Replace controls',
    'Set time in code', 'Rain', 'Sun', 'Snow',
  ],
  'responsive-board.html': [
    'Wide board', 'Tall board', 'Exact fit', 'Below minimum', 'Toggle obstacle',
    'Move stops', 'Focus into fallback', 'List ', 'Map ', 'Pick ',
  ],
  'fluid-fit.html': [
    'Wide frame', 'Phone frame', 'Short frame', 'Blend frames', 'Nudge width', 'Switch fit',
    'Rotate order', 'Redraw choices', 'Rebind layout', 'Force overlap', 'Ant', 'Bee', 'Cat',
    'Dog',
  ],
  'kinetic.html': [
    'Turn wheel', 'Center wheel', 'Flip group', 'Change scale', 'Shift joint', 'Change wire',
    'Swap ends', 'Select in code', 'Dock red', 'Dock blue', 'Dock green',
  ],
  'backstage.html': [
    'North floor', 'South floor', 'Advance hidden floor', 'Resize hidden floor',
    'Redraw hidden picker', 'Find ', 'Visit ', 'Previous room', 'Next room',
    'Pressing ArrowRight',
  ],
  'commands.html': [
    'Lock group', 'Lock ticket', 'Rebuild commands', 'Switch size', 'Desk info', 'Map info',
    'Map ticket', 'Desk seat', 'Close sheet', 'Pressing Escape',
  ],
  'fit-refresh.html': [
    'Swap target size', 'Short screen', 'Tight screen', 'Full screen', 'Measure again',
    'Replace twice', 'Rebind fitter', 'Tree oak', 'Tree fir',
  ],
  'grid-resize.html': [
    'Focus seat five', 'Phone width', 'Wide width', 'Tablet width', 'Rotate twice',
    'Refresh grid', 'Pressing ArrowRight', 'Pressing ArrowLeft', 'Pressing ArrowDown',
    'Pressing ArrowUp', 'Pressing Enter', 'Pressing Space',
  ],
  'deep-layout.html': [
    'Big case', 'Medium case', 'Small case', 'Rotate viewport', 'Reverse mount order',
    'Rebind middle', 'Mirror inner', 'Zoom case', 'L0', 'R1', 'L2', 'R2',
  ],
  'rapid-swap.html': [
    'Replace three times', 'Old field changes', 'Reset then restore', 'Replace on save',
    'Change native field', 'Swap controls', 'Reorder picker', 'Read ', 'Show ',
    'Pressing ArrowRight',
  ],
  'interrupt-motion.html': [
    'Reverse early', 'Reverse late', 'Reverse twice', 'Abort and remount', 'Cancel sweep',
    'Finish instantly', 'Resume sweep', 'Scrub to end', 'Repeat request',
  ],
  'interrupt-trip.html': [
    'Start east', 'Start west', 'Veto departure', 'Remount travel', 'Advance trip',
    'Finish trip', 'Cancel and retry', 'Retry from reset', 'Fail request',
    'Remove in flight', 'Cancel trip', 'Pressing Escape',
  ],
  '/docs/composing/': [
    'Preview other station',
    'Reconnect porch',
    'Trail AM',
    'Pressing Tab',
    'Pressing Arrow',
  ],
  '/examples/library/': [
    'Typing ',
    'Show all',
    'Read',
    'Next',
    'Back',
    'Finish',
    'Pressing Escape',
  ],
  '/examples/post/': ['Typing ', 'Previous', 'Next', 'Clicking <textarea>'],
  '/examples/weather/': ['Pressing Arrow', 'Log day', 'Remove day', 'Clicking <input>'],
  '/examples/garden/': [
    'Carrot', 'Tomato', 'Lettuce', 'Erase', 'Pressing Space', 'Pressing ArrowLeft',
    'Pressing ArrowRight', 'Pressing ArrowUp', 'Pressing ArrowDown',
  ],
}
const args = process.argv.slice(2)
const smoke = args[0] === '--smoke'
const faults = args[0] === '--faults'
if (smoke || faults) args.shift()
const [mode, name, traceFile] = args
const replay = mode === '--replay'
const suite = mode === '--suite'
if (
  args.length &&
  !(suite && args.length === 2 && Object.hasOwn(groups, name)) &&
  !(mode === '--target' && args.length === 2 && Object.hasOwn(targetsByName, name)) &&
  !(replay && !faults && !smoke && args.length === 3 && Object.hasOwn(targetsByName, name))
)
  throw Error('Use [--smoke | --faults] [--suite NAME | --target NAME] or --replay TARGET TRACE')
const selected = !mode ? all : suite ? groups[name] : { [name]: targetsByName[name] }
const targets = Object.entries(selected).filter(([, config]) => !faults || config[2])
if (!targets.length) throw Error('No fault checks in this selection')

const root = resolve('test-results/bombadil')
mkdirSync(root, { recursive: true })
const out = mkdtempSync(join(root, 'run-'))
console.log('Evidence:', out)
const theme = process.env.PLAYROOM_THEME
const { base, server } = await exampleServer(theme && pathToFileURL(resolve(theme) + '/'))
const results = []
try {
  for (const [target, [path, spec, fault]] of targets) {
    const url = new URL(path.startsWith('/') ? path.slice(1) : 'test/bombadil/' + path, base)
    if (faults) url.searchParams.set('fault', '1')
    const log = join(out, target + '.log')
    const trace = join(out, target + '.trace')
    const options = replay
      ? ['--reproduce', resolve(traceFile)]
      : [
          '--exit-on-violation',
          '--no-screenshots',
          '--time-limit',
          // The limit includes cold browser startup. Faults exit on the first violation.
          // Ten real round trips with motion can take over 15 seconds.
          smoke ? (target === 'tree-history' ? '20s' : '4s') : '45s',
        ]
    const child = spawn(
      join(here, 'node_modules/.bin/bombadil'),
      [
        'browser',
        'test',
        '--headless',
        '--width',
        '1110',
        '--height',
        '930',
        '--output-path',
        trace,
        ...options,
        url.href,
        spec + '.ts',
      ],
      { cwd: here, timeout: 120000 }
    )
    let text = ''
    for (const stream of [child.stdout, child.stderr])
      stream.on('data', (chunk) => {
        text += chunk
      })
    const status = await new Promise((resolve, reject) => {
      child.on('error', reject)
      child.on('close', resolve)
    })
    writeFileSync(log, text)
    const actions = text.match(/^\d+:\d+\.\d+ (?:Clicking|Pressing|Typing) .+$/gm) ?? []
    const buttons = actions.filter((line) => line.includes('Clicking <'))
    const clicks = buttons.length
    const distinct = new Set(buttons.map((line) => line.slice(line.indexOf('<')))).size
    const required = coverage[path] ?? coverage[path.split('?')[0]]
    const missing = required.filter((item) => !actions.some((line) => line.includes(item)))
    const violations = Array.from(text.matchAll(/^(\w+) was violated:/gm), (match) => match[1])
    const violation = violations.join(', ') || undefined
    // An idle tab, unrelated exception or crash cannot pass a negative test.
    const passed = faults
      ? status === 2 && violation === fault
      : status === 0 &&
        !violation &&
        (replay ||
          (clicks >= 10 &&
            distinct >= 2 &&
            (smoke || !missing.length) &&
            text.includes('Test finished after time limit')))
    results.push({
      target,
      spec,
      actions: actions.length,
      clicks,
      distinct,
      missing,
      status,
      violation,
      passed,
    })
    writeFileSync(
      join(out, 'summary.json'),
      JSON.stringify({ smoke, faults, replay, results }, null, 2)
    )
    console.log(
      target,
      passed ? (faults ? 'caught ' + fault : 'passed') : 'FAILED',
      clicks,
      'clicks'
    )
    if (!passed) {
      if (missing.length) console.error('Missing interaction coverage:', missing.join(', '))
      console.error(text.slice(-1400))
      if (!faults) console.error('Replay with npm run test:bombadil -- --replay', target, trace)
      process.exitCode = 1
    }
  }
} finally {
  server.close()
  if (process.env.GITHUB_STEP_SUMMARY) {
    const rows = results.map(({ target, passed, actions, clicks, violation, missing }) => {
      const result = faults && passed ? 'Caught ' + violation : passed ? 'Passed' : 'Failed'
      const details = passed
        ? ''
        : violation || (missing.length ? 'Missed ' + missing.join(', ') : 'See log')
      return `| ${target} | ${result} | ${actions} | ${clicks} | ${details} |`
    })
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      [
        faults ? '### Deliberately broken connections' : '### Browser exploration',
        '',
        '| Target | Result | Actions | Clicks | Details |',
        '| --- | --- | ---: | ---: | --- |',
        ...rows,
        '',
        'Find the original logs, traces and summary.json in the job artifacts.',
        '',
      ].join('\n')
    )
  }
}
