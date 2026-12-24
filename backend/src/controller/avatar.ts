import type { Context } from 'koa'

const ALLOWED_AVATAR_HOSTS = new Set([
  'avatars.githubusercontent.com',
  'portrait.gitee.com',
])
const ALLOWED_CONTENT_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
])
const TTL_MS = 12 * 60 * 60 * 1000
const MAX_BYTES = 1_000_000
const MAX_CACHE_ENTRIES = 300

interface CachedAvatar {
  body: Buffer
  contentType: string
  expiresAt: number
}

interface FetchedAvatar {
  body: Buffer
  contentType: string
}

const cache = new Map<string, CachedAvatar>()
const inflight = new Map<string, Promise<FetchedAvatar | null>>()

function parseAllowedAvatarUrl(raw: unknown): URL | null {
  if (typeof raw !== 'string') return null
  const value = raw.trim()
  if (!value || value.length > 600) return null
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return null
  }
  if (url.protocol !== 'https:') return null
  if (url.username || url.password) return null
  if (!ALLOWED_AVATAR_HOSTS.has(url.hostname)) return null
  if (url.port && url.port !== '443') return null
  return url
}

function trimCache() {
  while (cache.size > MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value
    if (oldest === undefined) break
    cache.delete(oldest)
  }
}

async function fetchAvatar(url: URL): Promise<FetchedAvatar | null> {
  try {
    const res = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(6000),
      headers: {
        Accept: 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8',
        'User-Agent': 'StarBridge-Avatar-Proxy',
      },
    })
    if (res.status !== 200) return null
    const rawType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
    if (!ALLOWED_CONTENT_TYPES.has(rawType)) return null
    const buffer = Buffer.from(await res.arrayBuffer())
    if (!buffer.length || buffer.length > MAX_BYTES) return null
    return { body: buffer, contentType: rawType === 'image/jpg' ? 'image/jpeg' : rawType }
  } catch {
    return null
  }
}

async function getAvatarFromUpstream(url: URL, key: string): Promise<FetchedAvatar | null> {
  const existing = inflight.get(key)
  if (existing) return existing
  const task = fetchAvatar(url)
    .then((result) => {
      if (result) {
        cache.set(key, { ...result, expiresAt: Date.now() + TTL_MS })
        trimCache()
      }
      return result
    })
    .finally(() => {
      inflight.delete(key)
    })
  inflight.set(key, task)
  return task
}

/**
 * 国内访问 GitHub 头像经常超时。这里只代理官方头像域名的 HTTPS 图片，
 * 不接收任意 URL，不跟随重定向，并做内存缓存与大小/类型校验。
 */
export class AvatarController {
  async getAvatar(ctx: Context) {
    const raw = ctx.query.src
    const url = parseAllowedAvatarUrl(raw)
    if (!url) {
      ctx.status = 400
      ctx.body = { code: 'INVALID_AVATAR_URL', message: '头像地址不在允许范围内。' }
      return
    }
    const key = url.toString()
    const now = Date.now()
    let cached = cache.get(key)
    if (cached && cached.expiresAt <= now) {
      cache.delete(key)
      cached = undefined
    }
    if (cached) {
      cache.delete(key)
      cache.set(key, cached)
    }
    const avatar = cached || (await getAvatarFromUpstream(url, key))
    if (!avatar) {
      ctx.status = 404
      ctx.set('Cache-Control', 'no-store')
      ctx.body = { code: 'AVATAR_UNAVAILABLE', message: '头像暂时没能加载。' }
      return
    }
    ctx.status = 200
    ctx.type = avatar.contentType
    ctx.set('Cache-Control', 'public, max-age=86400, immutable')
    ctx.set('X-Content-Type-Options', 'nosniff')
    ctx.set('Cross-Origin-Resource-Policy', 'same-origin')
    ctx.body = avatar.body
  }
}

export default AvatarController
