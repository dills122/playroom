import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const repo = new URL('../../', import.meta.url)

export async function exampleServer(theme = repo, site = repo) {
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.js': 'text/javascript',
    '.mjs': 'text/javascript',
    '.json': 'application/json',
    '.css': 'text/css',
    '.woff2': 'font/woff2',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.mp3': 'audio/mpeg',
    '.mp4': 'video/mp4',
    '.vtt': 'text/vtt',
    '.md': 'text/plain',
    '.txt': 'text/plain',
    '.zip': 'application/zip',
    '.tgz': 'application/gzip',
  }
  const server = createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://127.0.0.1')
    const path = pathname.slice('/playroom/'.length) + (pathname.endsWith('/') ? 'index.html' : '')
    const type = path === 'LICENSE' ? 'text/plain' : types[extname(path)]
    if (
      pathname.startsWith('/playroom/') &&
      type &&
      /^[a-z0-9_./-]+$/i.test(path) &&
      !path.includes('..')
    ) {
      try {
        // A missing file in the consumer must fail, even if it exists in the repo.
        const root = path === 'catalog.json' || /^(dist|fonts)\//.test(path) ? theme : site
        const content = await readFile(new URL('./' + path, root))
        res.writeHead(200, { 'content-type': type }).end(content)
        return
      } catch {}
    }
    res.writeHead(404).end()
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port + '/playroom/'
  return { server, base }
}
