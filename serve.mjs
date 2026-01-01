// Serves the overlay on this machine only, for test mode: http://127.0.0.1:8080/?key=...&room=...
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'

const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/overlay.mjs': ['overlay.mjs', 'text/javascript'],
  '/chat.mjs': ['chat.mjs', 'text/javascript'],
}
const port = Number(process.env.PORT ?? 8080)

createServer(async (req, res) => {
  let file, body
  try {
    file = FILES[new URL(req.url, 'http://127.0.0.1').pathname]
  } catch {
    return res.writeHead(404).end()
  }
  if (req.method !== 'GET' || !file) return res.writeHead(404).end()
  try {
    body = await readFile(new URL(file[0], import.meta.url))
  } catch {
    return res.writeHead(500).end()
  }
  res
    .writeHead(200, {
      'content-type': file[1],
      'referrer-policy': 'no-referrer',
    })
    .end(body)
}).listen(port, '127.0.0.1', () => {
  console.log(`Overlay on http://127.0.0.1:${port}/`)
})
