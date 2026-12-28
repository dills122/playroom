// Tiny static server that mounts site/ in a subfolder, to prove the paths are relative.
const http = require('http'), fs = require('fs'), path = require('path')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' }
module.exports = () => new Promise((done) => {
  const root = path.join(__dirname, 'site')
  const server = http.createServer((q, s) => {
    let p = decodeURIComponent(q.url.split('?')[0])
    if (!p.startsWith('/some/folder/')) return s.writeHead(404).end()
    p = path.join(root, p.slice(13) || 'index.html')
    if (!p.startsWith(root) || !fs.existsSync(p)) return s.writeHead(404).end()
    s.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' })
    fs.createReadStream(p).pipe(s)
  }).listen(0, '127.0.0.1', () => done({ url: `http://127.0.0.1:${server.address().port}/some/folder/`, close: () => server.close() }))
})
