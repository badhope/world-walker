import Router from '@koa/router'
import ShareController from '../controller/share'
import { rateLimit } from '../middleware/rate_limit'

export const getShareMiddleware = () => {
  const controller = new ShareController()
  const router = new Router()
  router.get(
    '/s/:id',
    rateLimit({ name: 'share-page', windowMs: 60_000, max: 180 }),
    controller.getSharePage,
  )
  return router.routes()
}
