// Tiny static server for check.cjs. Random free port.
const http = require('http'), fs = require('fs'), path = require('path')
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' }
module.exports = (root, delay = () => 0) => new Promise((done) => {
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/sub\/folder\//, '/'))
    setTimeout(() => fs.readFile(file, (err, data) => { res.writeHead(err ? 404 : 200, { 'content-type': TYPES[file.split('.').pop()] || 'application/octet-stream' }); res.end(err ? 'missing' : data) }), delay(req.url))
  }).listen(0, '127.0.0.1', () => done({ url: `http://127.0.0.1:${server.address().port}/sub/folder/`, close: () => server.close() }))
})
