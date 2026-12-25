import dotenv from 'dotenv'

const nodeEnv = process.env.NODE_ENV ?? 'development'

// 优先加载带环境的文件（.env.production / .env.development），再用 .env 兜底。
// dotenv 不会覆盖已存在的环境变量，因此真正的环境变量（Docker、PM2 等注入）优先级最高。
dotenv.config({ path: `.env.${nodeEnv}`, quiet: true })
dotenv.config({ quiet: true })

const isProduction = nodeEnv === 'production'

function getCookieSecret(): string {
  const secret = process.env.COOKIE_SECRET?.trim()
  if (secret) return secret
  if (isProduction) {
    throw new Error('COOKIE_SECRET is required in production')
  }
  console.warn('[config] COOKIE_SECRET 未设置，开发环境使用临时默认值')
  return 'starbridge-development-only-secret-do-not-use-in-production'
}

function parseOrigins(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function parseBoundedInt(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  const parsed = Number.parseInt(String(raw ?? '').trim(), 10)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(max, Math.max(min, parsed))
}

export interface GitHubProxyConfig {
  protocol: 'http' | 'https'
  host: string
  port: number
  auth?: { username: string; password: string }
}

function parseHttpProxy(raw: string | undefined): GitHubProxyConfig | undefined {
  const value = raw?.trim()
  if (!value) return undefined
  try {
    const url = new URL(value)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error('protocol')
    }
    const port = Number(url.port) || (url.protocol === 'https:' ? 443 : 80)
    return {
      protocol: url.protocol === 'https:' ? 'https' : 'http',
      host: url.hostname,
      port,
      ...(url.username
        ? {
            auth: {
              username: decodeURIComponent(url.username),
              password: decodeURIComponent(url.password),
            },
          }
        : {}),
    }
  } catch {
    console.warn('[config] GITHUB_PROXY_URL 无法解析，将直连 GitHub')
    return undefined
  }
}



const localOrigin = nodeEnv === 'production' ? '/' : 'http://localhost:5173'

const serviceConfig = {
  nodeEnv,
  isProduction,
  apiPort: Number(process.env.API_PORT) || 3050,
  databaseUrl:
    process.env.POSTGRES_DATABASE_URL ||
    'postgresql://starbridge:starbridge@localhost:5432/starbridge',
  cookieSecret: getCookieSecret(),
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
  publicSiteUrl: (process.env.PUBLIC_SITE_URL || '').trim().replace(/\/+$/, ''),
  githubProxy: parseHttpProxy(process.env.GITHUB_PROXY_URL),
  githubHttpTimeoutMs: Math.max(3000, Number(process.env.GITHUB_HTTP_TIMEOUT_MS) || 15_000),
  // Star 风控护栏：每人每个自然日（北京时间）最多帮点 15 个，每分钟最多 5 次，两次之间至少隔 3 秒
  starDailyLimit: parseBoundedInt(process.env.STAR_DAILY_LIMIT, 15, 1, 50),
  starMinIntervalMs: parseBoundedInt(process.env.STAR_MIN_INTERVAL_MS, 3000, 0, 60_000),
  starRatePerMinute: parseBoundedInt(process.env.STAR_PER_MINUTE_LIMIT, 5, 1, 30),
  auth: {
    githubClientId: process.env.GITHUB_CLIENT_ID || '',
    githubClientSecret: process.env.GITHUB_CLIENT_SECRET || '',
    githubCallbackPath:
      process.env.GITHUB_CALLBACK_PATH ||
      'http://localhost:3050/oauth/github/callback',
    githubRedirectPath: process.env.GITHUB_REDIRECT_PATH || localOrigin,
    giteeClientId: process.env.GITEE_CLIENT_ID || '',
    giteeClientSecret: process.env.GITEE_CLIENT_SECRET || '',
    giteeCallbackPath:
      process.env.GITEE_CALLBACK_PATH ||
      'http://localhost:3050/oauth/gitee/callback',
    giteeRedirectPath: process.env.GITEE_REDIRECT_PATH || localOrigin,
  },
}

export default serviceConfig