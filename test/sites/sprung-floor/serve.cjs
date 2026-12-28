// Tiny static server for the finished site, mounted in a subfolder to prove paths are relative.
const http = require('http'), fs = require('fs'), path = require('path')
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2' }
module.exports = () => new Promise((ok) => {
  const s = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0])
    if (p === '/favicon.ico') return r.writeHead(204).end()
    if (!p.startsWith('/deep/hall/')) return r.writeHead(404).end()
    p = path.join(__dirname, 'site', p.slice(11) || 'index.html')
    if (!fs.existsSync(p)) return r.writeHead(404).end()
    r.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'text/plain' }).end(fs.readFileSync(p))
  }).listen(0, '127.0.0.1', () => ok({ base: `http://127.0.0.1:${s.address().port}/deep/hall/`, close: () => s.close() }))
})
