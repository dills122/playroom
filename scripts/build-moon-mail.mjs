import { buildLesson } from './build-lesson.mjs'

buildLesson('moon-mail', {
  files: ['public/moon.svg'],
  checkpoints: [1, 2, 3, 4].map(i => ['lessons/' + i + '.astro']),
  sources: steps => 'const moonPages = ' + JSON.stringify(steps.map(step => step.page), null, 2),
})
