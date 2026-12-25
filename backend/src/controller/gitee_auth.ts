import axios from 'axios'
import type { Context } from 'koa'
import {
  clearSession,
  consumeOAuthNext,
  generateState,
  setOAuthNext,
  setOAuthState,
  setSession,
  verifyOAuthState,
} from '../auth/session'
import serviceConfig from '../config'
import { AppError, badRequest } from '../errors'
import { safeErrorSummary } from '../services/platform_http'
import { repository } from '../stores'

function getQueryString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

export class GiteeAuthController {
  async userLogout(ctx: Context) {
    clearSession(ctx)
    ctx.body = { ok: true }
  }

  async redirectGiteeAuth(ctx: Context) {
    const auth = serviceConfig.auth
    if (!auth.giteeClientId || !auth.giteeClientSecret) {
      throw new AppError(503, 'OAUTH_NOT_CONFIGURED', 'Gitee 登录尚未配置')
    }
    const state = generateState()
    setOAuthState(ctx, state)
    setOAuthNext(ctx, ctx.query.next)

    const params = new URLSearchParams({
      client_id: auth.giteeClientId,
      redirect_uri: auth.giteeCallbackPath,
      response_type: 'code',
      scope: 'user_info projects',
      state,
    })
    ctx.redirect(`https://gitee.com/oauth/authorize?${params}`)
  }

  async giteeCallBack(ctx: Context) {
    const auth = serviceConfig.auth
    const code = getQueryString(ctx.query.code)
    const state = getQueryString(ctx.query.state)

    if (!code || !state || !verifyOAuthState(ctx, state)) {
      throw badRequest('INVALID_OAUTH_STATE', '登录请求已失效，请返回重试')
    }
    if (!auth.giteeClientId || !auth.giteeClientSecret) {
      throw new AppError(503, 'OAUTH_NOT_CONFIGURED', 'Gitee 登录尚未配置')
    }

    let accessToken: string
    try {
      const body = new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: auth.giteeClientId,
        client_secret: auth.giteeClientSecret,
        redirect_uri: auth.giteeCallbackPath,
      })
      const tokenResponse = await axios.post<{
        access_token?: string
        error?: string
        error_description?: string
      }>('https://gitee.com/oauth/token', body.toString(), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        timeout: 10_000,
      })
      if (!tokenResponse.data.access_token) {
        throw new Error(
          tokenResponse.data.error_description ||
            tokenResponse.data.error ||
            'Gitee 未返回 access_token',
        )
      }
      accessToken = tokenResponse.data.access_token
    } catch (err) {
      console.error(
        '[oauth/gitee] token exchange failed:',
        safeErrorSummary(err),
      )
      throw new AppError(502, 'GITEE_OAUTH_FAILED', 'Gitee 授权失败，请重试')
    }

    try {
      const profileResponse = await axios.get<{
        id: number
        login?: string
        name?: string
        avatar_url?: string
      }>('https://gitee.com/api/v5/user', {
        // Gitee API v5 文档使用 access_token 查询参数认证
        params: { access_token: accessToken },
        headers: { Accept: 'application/json' },
        timeout: 10_000,
      })
      const profile = profileResponse.data
      const login = profile.login || profile.name
      if (!profile?.id || !login) {
        throw new Error('Gitee 用户信息不完整')
      }
      const user = await repository.upsertUser(
        'Gitee',
        BigInt(profile.id),
        login,
        profile.avatar_url ?? '',
      )
      setSession(ctx, 'Gitee', user, accessToken)
      ctx.redirect(consumeOAuthNext(ctx))
    } catch (err) {
      console.error(
        '[oauth/gitee] fetch profile failed:',
        safeErrorSummary(err),
      )
      throw new AppError(502, 'GITEE_PROFILE_FAILED', '获取 Gitee 用户信息失败')
    }
  }
}

export default GiteeAuthController