// Tiny static server for the checks. Serves the folder at /some/sub/path/ to prove paths are relative.
const http = require('http'), fs = require('fs'), path = require('path')
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', svg: 'image/svg+xml' }
module.exports = (root, base = '/a/b/') => new Promise((ok) => {
  root = path.resolve(root)
  const s = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0])
    if (!p.startsWith(base)) return r.writeHead(404).end()
    p = path.join(root, p.slice(base.length) || 'index.html')
    if (!p.startsWith(root)) return r.writeHead(403).end()
    fs.readFile(p, (e, d) => e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }).end(d))
  }).listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}${base}`, close: () => s.close() }))
})
