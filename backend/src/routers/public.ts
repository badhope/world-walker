import Router from '@koa/router'
import PublicController from '../controller/public'
import { rateLimit } from '../middleware/rate_limit'

export const getPublicMiddleware = () => {
  const controller = new PublicController()
  const router = new Router()
  const limiter = rateLimit({ name: 'public-page', windowMs: 60_000, max: 600 })
  router.get('/robots.txt', limiter, controller.getRobots)
  router.get('/sitemap.xml', limiter, controller.getSitemap)
  router.get('/p/:owner/:repo', limiter, controller.getProjectPage)
  router.get('/badge/:id', limiter, controller.getBadge)
  return router.routes()
}
