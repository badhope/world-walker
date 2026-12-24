import crypto from 'crypto'
import type { Context } from 'koa'
import serviceConfig from '../config'
import { unauthorized } from '../errors'
import type { AuthType, User } from '../types'

export const SESSION_COOKIE = 'sb_session'
export const TOKEN_COOKIE = 'sb_token'
export const OAUTH_STATE_COOKIE = 'sb_oauth_state'
export const OAUTH_NEXT_COOKIE = 'sb_oauth_next'

const DAY_MS = 24 * 60 * 60 * 1000
const SESSION_MAX_AGE = DAY_MS
const OAUTH_STATE_MAX_AGE = 10 * 60 * 1000

export interface AuthState {
  type: AuthType
  user: User
}

interface SessionPayload {
  t: AuthType
  id: string
  n: string
  a: string
}

const baseCookieOptions = {
  sameSite: 'lax' as const,
  secure: serviceConfig.isProduction,
}

function hintPrefix(type: AuthType): string {
  return type.toLowerCase()
}

/**
 * 写入登录态：
 * - sb_session / sb_token 是签名 + httpOnly 的 Cookie，服务端只信任这两个；
 * - githubId / githubName / githubAvatar（或 gitee*）仅用于前端展示，服务端不用于鉴权。
 */
export function setSession(
  ctx: Context,
  type: AuthType,
  user: Pick<User, 'id' | 'name' | 'avatar'>,
  accessToken: string,
): void {
  const payload: SessionPayload = {
    t: type,
    id: user.id.toString(),
    n: user.name,
    a: user.avatar,
  }
  const shared = { ...baseCookieOptions, maxAge: SESSION_MAX_AGE }

  // Cookie 值统一做 URL 编码，避免 JSON 里的引号/逗号被浏览器或代理截断
  ctx.cookies.set(
    SESSION_COOKIE,
    encodeURIComponent(JSON.stringify(payload)),
    {
      ...shared,
      httpOnly: true,
      signed: true,
    },
  )
  ctx.cookies.set(TOKEN_COOKIE, accessToken, {
    ...shared,
    httpOnly: true,
    signed: true,
  })

  const prefix = hintPrefix(type)
  ctx.cookies.set(`${prefix}Id`, user.id.toString(), {
    ...shared,
    httpOnly: false,
  })
  ctx.cookies.set(`${prefix}Name`, encodeURIComponent(user.name), {
    ...shared,
    httpOnly: false,
  })
  ctx.cookies.set(`${prefix}Avatar`, encodeURIComponent(user.avatar), {
    ...shared,
    httpOnly: false,
  })
}

export function clearSession(ctx: Context): void {
  const expired = { expires: new Date(0), sameSite: 'lax' as const }
  ctx.cookies.set(SESSION_COOKIE, '', { ...expired, httpOnly: true, signed: true })
  ctx.cookies.set(TOKEN_COOKIE, '', { ...expired, httpOnly: true, signed: true })
  for (const prefix of ['github', 'gitee']) {
    for (const key of ['Id', 'Name', 'Avatar']) {
      ctx.cookies.set(`${prefix}${key}`, '', { ...expired, httpOnly: false })
    }
  }
}

export function getSession(ctx: Context): SessionPayload | undefined {
  const raw = ctx.cookies.get(SESSION_COOKIE, { signed: true })
  if (!raw || typeof raw !== 'string') return undefined
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as Partial<SessionPayload>
    if (
      (parsed.t === 'GitHub' || parsed.t === 'Gitee') &&
      typeof parsed.id === 'string' &&
      /^\d+$/.test(parsed.id)
    ) {
      return {
        t: parsed.t,
        id: parsed.id,
        n: typeof parsed.n === 'string' ? parsed.n : '',
        a: typeof parsed.a === 'string' ? parsed.a : '',
      }
    }
  } catch {
    // 伪造或损坏的 Cookie 直接忽略
  }
  return undefined
}

export function getAccessToken(ctx: Context): string | undefined {
  const token = ctx.cookies.get(TOKEN_COOKIE, { signed: true })
  return typeof token === 'string' && token.length > 0 ? token : undefined
}

export function setOAuthState(ctx: Context, state: string): void {
  ctx.cookies.set(OAUTH_STATE_COOKIE, state, {
    ...baseCookieOptions,
    httpOnly: true,
    signed: true,
    maxAge: OAUTH_STATE_MAX_AGE,
  })
}

export function verifyOAuthState(ctx: Context, state: string): boolean {
  const saved = ctx.cookies.get(OAUTH_STATE_COOKIE, { signed: true })
  // 无论成功与否都立刻作废 state，防止重放
  ctx.cookies.set(OAUTH_STATE_COOKIE, '', {
    ...baseCookieOptions,
    httpOnly: true,
    signed: true,
    expires: new Date(0),
  })
  return typeof saved === 'string' && saved.length > 0 && saved === state
}

/**
 * 登录后只允许回到站内哈希路由，避免开放重定向。
 */
export function normalizeOAuthNext(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const value = raw.trim()
  if (value.length === 0 || value.length > 300) return undefined
  if (/[\r\n\t\\]/.test(value)) return undefined
  if (value === '/') return value
  return value.startsWith('/#/') ? value : undefined
}

export function setOAuthNext(ctx: Context, raw: unknown): void {
  const next = normalizeOAuthNext(raw)
  if (!next) {
    ctx.cookies.set(OAUTH_NEXT_COOKIE, '', {
      ...baseCookieOptions,
      httpOnly: true,
      signed: true,
      expires: new Date(0),
    })
    return
  }
  ctx.cookies.set(OAUTH_NEXT_COOKIE, next, {
    ...baseCookieOptions,
    httpOnly: true,
    signed: true,
    maxAge: OAUTH_STATE_MAX_AGE,
  })
}

export function consumeOAuthNext(ctx: Context): string {
  const saved = ctx.cookies.get(OAUTH_NEXT_COOKIE, { signed: true })
  ctx.cookies.set(OAUTH_NEXT_COOKIE, '', {
    ...baseCookieOptions,
    httpOnly: true,
    signed: true,
    expires: new Date(0),
  })
  return normalizeOAuthNext(saved) ?? '/'
}

export function getAuth(ctx: Context): AuthState | undefined {
  return ctx.state.auth as AuthState | undefined
}

export function requireAuth(ctx: Context): AuthState {
  const auth = getAuth(ctx)
  if (!auth) throw unauthorized()
  return auth
}

export function generateState(): string {
  return crypto.randomBytes(24).toString('hex')
}