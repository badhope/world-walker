import Router from '@koa/router'
import CardController from '../controller/card'
import serviceConfig from '../config'
import { rateLimit } from '../middleware/rate_limit'

const controller = new CardController()

export const getCardMiddleware = () => {
  const router = new Router({ prefix: '/api/card' })
  router.get('/', controller.getCardsByTimeSort)
  router.get('/grouped', controller.getCardsGrouped)
  router.get('/detail', controller.getCardDetail)
  router.get('/@me', controller.getSelfCards)
  router.get('/activity', controller.getActivity)
  router.get('/return-favorites', controller.getReturnFavorites)
  router.post(
    '/return-favorites/seen',
    rateLimit({ name: 'return-reminder-seen', windowMs: 10 * 60_000, max: 60 }),
    controller.markReturnFavoritesSeen,
  )
  const publishLimit = rateLimit({
    name: 'card-publish',
    windowMs: 10 * 60_000,
    max: 20,
  })
  const deleteLimit = rateLimit({
    name: 'card-delete',
    windowMs: 10 * 60_000,
    max: 15,
  })
  const starLimit = rateLimit({
    name: 'card-star',
    windowMs: 60_000,
    max: serviceConfig.starRatePerMinute,
  })
  const forkLimit = rateLimit({
    name: 'card-fork',
    windowMs: 60_000,
    max: 20,
  })
  router.post('/', publishLimit, controller.createOrUpdateCard)
  router.delete('/', deleteLimit, controller.deleteCard)
  router.post('/quickstar', starLimit, controller.starCard)
  router.post('/fork', forkLimit, controller.forkCard)
  return router.routes()
}