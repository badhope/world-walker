import Router from '@koa/router'
import UserController from '../controller/user'

const controller = new UserController()

export const getUserApiMiddleware = () => {
  const router = new Router({ prefix: '/api/user' })
  router.get('/@me', controller.getSelfUser)
  return router.routes()
}