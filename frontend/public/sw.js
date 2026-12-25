/* StarBridge 星桥 Service Worker：只缓存静态外壳，不碰登录、接口与动态公开页。 */
const CACHE = 'starbridge-shell-0.0.4'
const CORE = [
  '/',
  '/manifest.json',
  '/og-cover.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
]

const OFFLINE_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>星桥 · 暂时没有连上</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 28px; background: #f3efe5; color: #1f2a24; font-family: "Noto Serif SC", "Songti SC", "STSong", Georgia, serif; }
  main { width: min(440px, 100%); text-align: center; }
  .mark { width: 64px; height: 64px; margin: 0 auto 22px; border-radius: 50%; background: #264b3c; color: #f7f1df; display: grid; place-items: center; font-size: 30px; line-height: 1; box-shadow: 0 10px 28px rgba(38, 75, 60, .18); }
  h1 { margin: 0 0 12px; font-size: 24px; letter-spacing: .04em; }
  p { margin: 0 0 26px; color: #5d655d; font-size: 15px; line-height: 1.8; }
  button { border: 0; border-radius: 999px; padding: 11px 28px; background: #264b3c; color: #f8f3e5; font: inherit; font-size: 15px; cursor: pointer; }
  button:active { transform: translateY(1px); }
  .hint { margin-top: 18px; font-size: 12px; color: #8b8d83; }
</style>
</head>
<body>
<main>
  <div class="mark" aria-hidden="true">✦</div>
  <h1>星桥暂时没有连上</h1>
  <p>可能是网络断了，或者服务器在打个盹。<br>恢复连接后再试一次，桥一直在。</p>
  <button type="button" onclick="location.reload()">再试一次</button>
  <div class="hint">StarBridge · 开源项目互助社区</div>
</main>
</body>
</html>`

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      try {
        // 预缓存带哈希的构建资源，断网时外壳也能完整启动。
        const res = await fetch('/index.html', { cache: 'no-cache' })
        if (res && res.ok) {
          const html = await res.clone().text()
          await cache.put('/index.html', res.clone())
          await cache.put('/', res.clone())
          const assets = Array.from(new Set(html.match(/\/assets\/[A-Za-z0-9._-]+/g) || []))
          await Promise.allSettled(assets.map((url) => cache.add(url)))
        }
      } catch {
        // 安装时网络不可用也不阻塞：等待下一次联网再补齐。
      }
      await Promise.allSettled(CORE.map((url) => cache.add(url)))
      await self.skipWaiting()
    })().catch(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('starbridge-') && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return

  let url
  try {
    url = new URL(req.url)
  } catch {
    return
  }
  if (url.origin !== self.location.origin) return

  const path = url.pathname
  if (
    path.startsWith('/api') ||
    path.startsWith('/oauth') ||
    path.startsWith('/badge/') ||
    path.startsWith('/s/') ||
    path.startsWith('/p/') ||
    path === '/sitemap.xml' ||
    path === '/robots.txt' ||
    path.startsWith('/.well-known/') ||
    path === '/sw.js'
  ) {
    return
  }

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((cache) => cache.put('/index.html', copy)).catch(() => {})
          }
          return res
        })
        .catch(
          () =>
            new Response(OFFLINE_HTML, {
              status: 200,
              headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
            }),
        ),
    )
    return
  }

  if (path.startsWith('/assets/')) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res && res.ok) {
              const copy = res.clone()
              caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {})
            }
            return res
          }),
      ),
    )
    return
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {})
          }
          return res
        })
        .catch(() => hit)
      return hit || network
    }),
  )
})