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
import { AppError } from '../errors'
import {
  requestGithub,
  safeErrorSummary,
} from '../services/platform_http'
import { repository } from '../stores'

function getQueryString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

export class GitHubAuthController {
  async userLogout(ctx: Context) {
    clearSession(ctx)
    ctx.body = { ok: true }
  }

  async redirectGithubAuth(ctx: Context) {
    const auth = serviceConfig.auth
    if (!auth.githubClientId || !auth.githubClientSecret) {
      throw new AppError(503, 'OAUTH_NOT_CONFIGURED', 'GitHub 登录尚未配置')
    }
    const state = generateState()
    setOAuthState(ctx, state)
    setOAuthNext(ctx, ctx.query.next)

    const params = new URLSearchParams({
      client_id: auth.githubClientId,
      redirect_uri: auth.githubCallbackPath,
      scope: 'public_repo',
      state,
      allow_signup: 'true',
    })
    ctx.redirect(`https://github.com/login/oauth/authorize?${params}`)
  }

  async githubCallBack(ctx: Context) {
    const auth = serviceConfig.auth
    const code = getQueryString(ctx.query.code)
    const state = getQueryString(ctx.query.state)

    if (!code || !state || !verifyOAuthState(ctx, state)) {
      // 浏览器后退/刷新旧回调或授权取消时，不把用户留在 400 JSON 页；回到首页（已登录则保持登录）
      ctx.redirect(auth.githubRedirectPath)
      return
    }
    if (!auth.githubClientId || !auth.githubClientSecret) {
      throw new AppError(503, 'OAUTH_NOT_CONFIGURED', 'GitHub 登录尚未配置')
    }

    let accessToken: string
    try {
      const tokenResponse = await requestGithub((client) =>
        client.post<{
          access_token?: string
          error?: string
          error_description?: string
        }>(
          'https://github.com/login/oauth/access_token',
          {
            client_id: auth.githubClientId,
            client_secret: auth.githubClientSecret,
            code,
            redirect_uri: auth.githubCallbackPath,
          },
          {
            headers: { Accept: 'application/json' },
          },
        ),
      )
      if (!tokenResponse.data.access_token) {
        throw new Error(
          tokenResponse.data.error_description ||
            tokenResponse.data.error ||
            'GitHub 未返回 access_token',
        )
      }
      accessToken = tokenResponse.data.access_token
    } catch (err) {
      console.error(
        '[oauth/github] token exchange failed:',
        safeErrorSummary(err),
      )
      throw new AppError(502, 'GITHUB_OAUTH_FAILED', 'GitHub 授权失败，请重试')
    }

    try {
      const profileResponse = await requestGithub((client) =>
        client.get<{
          id: number
          login: string
          avatar_url?: string
        }>('https://api.github.com/user', {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      )
      const profile = profileResponse.data
      if (!profile?.id || !profile.login) {
        throw new Error('GitHub 用户信息不完整')
      }
      const user = await repository.upsertUser(
        'GitHub',
        BigInt(profile.id),
        profile.login,
        profile.avatar_url ?? '',
      )
      setSession(ctx, 'GitHub', user, accessToken)
      ctx.redirect(consumeOAuthNext(ctx))
    } catch (err) {
      console.error(
        '[oauth/github] fetch profile failed:',
        safeErrorSummary(err),
      )
      throw new AppError(502, 'GITHUB_PROFILE_FAILED', '获取 GitHub 用户信息失败')
    }
  }
}

export default GitHubAuthController