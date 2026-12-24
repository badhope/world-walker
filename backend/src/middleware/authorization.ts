import type { Context, Next } from 'koa'
import { getSession } from '../auth/session'
import { repository } from '../stores'

/**
 * 只信任签名过的 sb_session Cookie 来识别用户。
 * 前端的 githubId / githubName 等明文 Cookie 仅用于展示，绝不参与鉴权。
 */
export const authorization = async (ctx: Context, next: Next) => {
  const session = getSession(ctx)
  if (session) {
    try {
      const userId = BigInt(session.id)
      let user = await repository.getUserById(session.t, userId)
      if (!user) {
        // 会话有效但库里没有记录（例如刚清库），按会话里的资料补建
        user = await repository.upsertUser(
          session.t,
          userId,
          session.n,
          session.a,
        )
      }
      ctx.state.auth = { type: session.t, user }
    } catch (err) {
      console.error('[auth] failed to load session user', err)
    }
  }
  await next()
}