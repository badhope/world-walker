import Router from '@koa/router'
import AvatarController from '../controller/avatar'
import { rateLimit } from '../middleware/rate_limit'

export const getAvatarMiddleware = () => {
  const controller = new AvatarController()
  const router = new Router({ prefix: '/api' })
  router.get(
    '/avatar',
    rateLimit({ name: 'avatar-proxy', windowMs: 60_000, max: 300 }),
    controller.getAvatar,
  )
  return router.routes()
}
