import Router from '@koa/router'
import GiteeAuthController from '../controller/gitee_auth'
import GitHubAuthController from '../controller/github_auth'

export const getOAuthMiddleware = () => {
  const githubController = new GitHubAuthController()
  const giteeController = new GiteeAuthController()
  const router = new Router({ prefix: '/oauth' })

  router.get('/github/login', githubController.redirectGithubAuth)
  router.get('/github/callback', githubController.githubCallBack)
  router.get('/github/logout', githubController.userLogout)

  router.get('/gitee/login', giteeController.redirectGiteeAuth)
  router.get('/gitee/callback', giteeController.giteeCallBack)
  router.get('/gitee/logout', giteeController.userLogout)

  return router.routes()
}