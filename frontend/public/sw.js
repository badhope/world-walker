/* StarBridge 星桥 Service Worker：只缓存静态外壳，不碰登录、接口与动态公开页。 */
const CACHE = 'starbridge-shell-1.0.0'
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
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#061320">
<title>星桥 · 暂时没有连上</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 28px;
    color: #f7f0e2; overflow: hidden;
    background:
      radial-gradient(420px 300px at 86% 12%, rgba(243, 181, 74, 0.16), transparent 70%),
      radial-gradient(360px 260px at 8% 88%, rgba(95, 214, 197, 0.12), transparent 72%),
      #061320;
    font-family: "Noto Serif SC", "Songti SC", "STSong", Georgia, serif;
  }
  body::before {
    content: ""; position: fixed; inset: 0; pointer-events: none; opacity: 0.62;
    background-image:
      radial-gradient(circle at 14% 18%, rgba(255, 245, 216, 0.9) 0 1.3px, transparent 2.2px),
      radial-gradient(circle at 78% 14%, rgba(243, 181, 74, 0.85) 0 1.6px, transparent 2.6px),
      radial-gradient(circle at 64% 74%, rgba(255, 245, 216, 0.65) 0 1.1px, transparent 2px),
      radial-gradient(circle at 26% 68%, rgba(95, 214, 197, 0.6) 0 1.2px, transparent 2.2px),
      radial-gradient(circle at 92% 56%, rgba(255, 245, 216, 0.5) 0 1px, transparent 1.8px);
    background-size: 360px 320px, 420px 380px, 300px 280px, 380px 340px, 460px 420px;
  }
  main {
    position: relative; width: min(440px, 100%); padding: 34px 28px 28px; text-align: center;
    border: 1px solid rgba(243, 181, 74, 0.28); border-radius: 26px;
    background: linear-gradient(180deg, rgba(18, 40, 66, 0.9) 0%, rgba(8, 22, 38, 0.82) 100%);
    box-shadow: 0 32px 80px -36px rgba(0, 0, 0, 0.9), inset 0 1px 0 rgba(255, 247, 230, 0.14);
  }
  main::before {
    content: ""; position: absolute; top: 0; left: 22px; right: 22px; height: 2px; border-radius: 2px;
    background: linear-gradient(90deg, transparent, rgba(95, 214, 197, 0.7), rgba(243, 181, 74, 0.9), transparent);
  }
  .kicker { margin-bottom: 8px; color: #f3b54a; font-family: Georgia, serif; font-size: 11px; font-weight: 700; letter-spacing: 0.2em; }
  .mark {
    width: 74px; height: 74px; margin: 0 auto 18px; border-radius: 21px; display: grid; place-items: center;
    border: 1px solid rgba(243, 181, 74, 0.36);
    background: radial-gradient(circle at 50% 30%, #1d4f86 0%, #0a1f36 76%);
    box-shadow: 0 0 32px rgba(243, 181, 74, 0.18);
  }
  h1 { margin: 0 0 12px; color: #fff8ea; font-size: 26px; letter-spacing: 0.04em; }
  p { margin: 0 0 24px; color: rgba(231, 238, 247, 0.74); font-family: "Noto Sans SC", system-ui, sans-serif; font-size: 15px; line-height: 1.8; }
  button {
    border: 0; border-radius: 999px; padding: 12px 30px; cursor: pointer;
    background: linear-gradient(135deg, #ffe08c 0%, #f3b54a 55%, #e09a2e 100%);
    color: #1b1407; font-family: inherit; font-size: 15px; font-weight: 700;
    box-shadow: 0 12px 28px -12px rgba(243, 181, 74, 0.62);
  }
  button:active { transform: translateY(1px); }
  .hint { margin-top: 18px; color: rgba(156, 179, 203, 0.7); font-family: "Noto Sans SC", system-ui, sans-serif; font-size: 12px; letter-spacing: 0.04em; }
</style>
</head>
<body>
<main>
  <div class="mark" aria-hidden="true">
    <svg width="46" height="46" viewBox="0 0 64 64" fill="none">
      <path d="M12 45c7-12 14-20 20-24 6 4 13 12 20 24" stroke="#e6a93d" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M17 42v9M47 42v9M32 37v14" stroke="#9cbfe2" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>
      <path d="M32 8l2.8 8 8 2.8-8 2.8-2.8 8-2.8-8-8-2.8 8-2.8 2.8-8Z" fill="#fff1c9"/>
      <circle cx="12" cy="45" r="2" fill="#5fd6c5"/><circle cx="52" cy="45" r="2" fill="#5fd6c5"/>
    </svg>
  </div>
  <div class="kicker">STARBRIDGE · 星桥</div>
  <h1>星桥暂时没有连上</h1>
  <p>可能是网络断了，或者服务器在打个盹。<br>恢复连接后再试一次，桥一直在。</p>
  <button type="button" onclick="location.reload()">再试一次</button>
  <div class="hint">开源项目互助社区 · 星点成桥</div>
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