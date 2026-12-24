import type { Context } from 'koa'
import { isAuthType } from '../types'
import { badRequest, forbidden } from '../errors'
import { requireAuth } from '../auth/session'

export class UserController {
  async getSelfUser(ctx: Context) {
    const auth = requireAuth(ctx)
    const requestedType = ctx.query.type
    if (requestedType !== undefined) {
      if (!isAuthType(requestedType)) {
        throw badRequest('INVALID_TYPE', 'type 必须是 GitHub 或 Gitee')
      }
      if (requestedType !== auth.type) {
        throw forbidden('TYPE_MISMATCH', '当前登录的账号类型与请求不一致')
      }
    }
    ctx.body = auth.user
  }
}

export default UserController