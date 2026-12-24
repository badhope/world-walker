import type { Context, Next } from 'koa'

interface RateLimitOptions {
  /** 桶名前缀，不同接口分开计数 */
  name: string
  /** 统计窗口（毫秒） */
  windowMs: number
  /** 窗口内允许的最大次数 */
  max: number
}

interface Bucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()
const MAX_BUCKETS = 5000

function cleanupExpired(now: number) {
  if (buckets.size < 800) return
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key)
  }
  while (buckets.size > MAX_BUCKETS) {
    const oldest = buckets.keys().next().value
    if (oldest === undefined) break
    buckets.delete(oldest)
  }
}

function clientKey(ctx: Context, name: string): string {
  const auth = ctx.state.auth as
    | { type?: string; user?: { id?: bigint | string | number } }
    | undefined
  if (auth?.user?.id !== undefined && auth.type) {
    return `${name}:user:${auth.type}:${String(auth.user.id)}`
  }
  return `${name}:ip:${ctx.ip || 'unknown'}`
}

/**
 * 进程内固定窗口限流。单实例用户态部署足够轻量；
 * 登录用户按平台 + 用户 ID 计数，未登录请求按 IP 计数。
 */
export function rateLimit(options: RateLimitOptions) {
  const { name, windowMs, max } = options
  return async (ctx: Context, next: Next) => {
    const now = Date.now()
    cleanupExpired(now)
    const key = clientKey(ctx, name)
    let bucket = buckets.get(key)
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs }
      buckets.set(key, bucket)
    }
    bucket.count += 1
    const remaining = Math.max(0, max - bucket.count)
    ctx.set('X-RateLimit-Limit', String(max))
    ctx.set('X-RateLimit-Remaining', String(remaining))
    if (bucket.count > max) {
      const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
      ctx.set('Retry-After', String(retryAfter))
      ctx.status = 429
      ctx.body = {
        code: 'RATE_LIMITED',
        message: '操作有点频繁，歇一会儿再试。',
      }
      return
    }
    await next()
  }
}
