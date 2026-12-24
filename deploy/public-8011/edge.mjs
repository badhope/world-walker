import https from 'node:https'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const FRONTEND_ROOT = '/home/ubuntu/starbridge-public/frontend'
const CERT_DIR = '/home/ubuntu/starbridge-public/certbot/config/live/starbridge.badhope.top'
const BACKEND_PORT = 3051
const LISTEN_PORT = 8011

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
}

function sendFile(file, req, res) {
  fs.readFile(file, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('Not found')
      return
    }
    const ext = path.extname(file).toLowerCase()
    const headers = {
      'content-type': MIME[ext] || 'application/octet-stream',
      'x-content-type-options': 'nosniff',
    }
    if (file.includes(`${path.sep}assets${path.sep}`)) {
      headers['cache-control'] = 'public, max-age=31536000, immutable'
    } else {
      headers['cache-control'] = 'no-cache'
    }
    if (res.getHeader('strict-transport-security') === undefined) {
      headers['strict-transport-security'] = 'max-age=31536000'
    }
    res.writeHead(200, headers)
    if (req.method === 'HEAD') res.end()
    else res.end(buf)
  })
}

const server = https.createServer(
  {
    key: fs.readFileSync(path.join(CERT_DIR, 'privkey.pem')),
    cert: fs.readFileSync(path.join(CERT_DIR, 'fullchain.pem')),
  },
  (req, res) => {
    let url
    try {
      url = new URL(req.url || '/', 'https://starbridge.badhope.top:8011')
    } catch {
      res.writeHead(400)
      res.end('Bad request')
      return
    }
    const p = url.pathname
    if (p === '/api' || p.startsWith('/api/') || p === '/oauth' || p.startsWith('/oauth/')) {
      const headers = {
        ...req.headers,
        host: `127.0.0.1:${BACKEND_PORT}`,
        'x-forwarded-host': req.headers.host || 'starbridge.badhope.top:8011',
        'x-forwarded-proto': 'https',
        'x-forwarded-for': req.headers['x-forwarded-for']
          ? `${req.headers['x-forwarded-for']}, ${req.socket.remoteAddress}`
          : req.socket.remoteAddress,
      }
      const proxyReq = http.request(
        { host: '127.0.0.1', port: BACKEND_PORT, method: req.method, path: req.url, headers },
        (proxyRes) => {
          res.writeHead(proxyRes.statusCode || 502, proxyRes.headers)
          proxyRes.pipe(res)
        },
      )
      proxyReq.on('error', (err) => {
        console.error('[edge] proxy error:', err.message)
        if (!res.headersSent) {
          res.writeHead(502, { 'content-type': 'application/json; charset=utf-8' })
          res.end(JSON.stringify({ code: 'BAD_GATEWAY', message: '服务暂时不可用，请稍后再试' }))
        } else {
          res.end()
        }
      })
      req.pipe(proxyReq)
      return
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('Method not allowed')
      return
    }

    let rel
    try {
      rel = decodeURIComponent(p)
    } catch {
      res.writeHead(400)
      res.end('Bad request')
      return
    }
    if (rel.includes('\0') || rel.split('/').includes('..')) {
      res.writeHead(400)
      res.end('Bad request')
      return
    }
    if (rel === '/') rel = '/index.html'
    const file = path.join(FRONTEND_ROOT, rel)
    if (!file.startsWith(FRONTEND_ROOT + path.sep)) {
      res.writeHead(400)
      res.end('Bad request')
      return
    }
    fs.stat(file, (err, st) => {
      if (err || !st.isFile()) {
        sendFile(path.join(FRONTEND_ROOT, 'index.html'), req, res)
      } else {
        sendFile(file, req, res)
      }
    })
  },
)
server.listen(LISTEN_PORT, '0.0.0.0', () => {
  console.log(`StarBridge edge listening on https://0.0.0.0:${LISTEN_PORT} -> 127.0.0.1:${BACKEND_PORT}`)
})
