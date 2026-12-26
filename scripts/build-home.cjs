// GitHub Pages serves this repository at /playroom/. Keep the workshop as
// the single source, including for people who open the checkout from disk.
const { readFileSync, writeFileSync } = require('node:fs')
const workshop = readFileSync('showcase/index.html', 'utf8')
const home = workshop
  .replace(
    '<html lang="en">',
    '<!-- Generated from showcase/index.html by npm run build. -->\n<html lang="en">'
  )
  .replace(/(href|src)="([^"]+)"/g, (attribute, key, path) => {
    if (path.startsWith('#')) return attribute
    if (path.startsWith('https://dills122.github.io/playroom/docs/research/')) {
      return key + '="' + path.slice('https://dills122.github.io/playroom/'.length) + 'index.html"'
    }
    if (path.startsWith('https:')) return attribute
    const local = path.startsWith('../') ? path.slice(3) : 'showcase/' + path
    return key + '="' + local + '"'
  })
writeFileSync('index.html', home)
