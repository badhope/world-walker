import Router from '@koa/router'
import CardController from '../controller/card'

const controller = new CardController()

export const getCardMiddleware = () => {
  const router = new Router({ prefix: '/api/card' })
  router.get('/', controller.getCardsByTimeSort)
  router.get('/grouped', controller.getCardsGrouped)
  router.get('/detail', controller.getCardDetail)
  router.get('/@me', controller.getSelfCards)
  router.get('/activity', controller.getActivity)
  router.get('/return-favorites', controller.getReturnFavorites)
  router.post('/', controller.createOrUpdateCard)
  router.delete('/', controller.deleteCard)
  router.post('/quickstar', controller.starCard)
  router.post('/fork', controller.forkCard)
  return router.routes()
}