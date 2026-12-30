import { readFileSync } from 'node:fs'
import { buildLesson } from './build-lesson.mjs'
import { project } from '../examples/bubble-bay/src/map.js'
import { sub } from '../examples/bubble-bay/src/art.js'

const source = path => readFileSync(new URL('../examples/bubble-bay/' + path, import.meta.url), 'utf8')

buildLesson('bubble-bay', {
  files: ['src/art.js', 'src/map.js', 'src/crew.js', 'src/pages/crew.astro'],
  checkpoints: [
    ['lessons/plain.astro'],
    ['lessons/board.astro', 'lessons/pin.js'],
    ['lessons/board.astro', 'lessons/wire.js'],
    ['lessons/board.astro', 'lessons/paint.js'],
    ['lessons/tide.astro', 'lessons/current.js'],
  ],
  sources: steps => 'const baySteps = ' + JSON.stringify(steps, null, 2) +
    '\nconst crewFiles = ' + JSON.stringify({
      crew: source('src/crew.js'), log: source('src/pages/crew.astro'),
    }),
  extras: {
    'bubble-bay.json': JSON.stringify(project, null, 2) + '\n',
    'art.js': readFileSync(new URL('../examples/bubble-bay/src/art.js', import.meta.url)),
    'pip.svg': `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="260" viewBox="0 0 320 260">${sub}</svg>\n`,
  },
})
