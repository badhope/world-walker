import cors from '@koa/cors'
import Koa from 'koa'
import koaBody from 'koa-body'
import http from 'http'
import serviceConfig from './config'
import { AppError } from './errors'
import { authorization } from './middleware/authorization'
import { getAvatarMiddleware } from './routers/avatar'
import { getCardMiddleware } from './routers/card'
import { getOAuthMiddleware } from './routers/oauth'
import { getPublicMiddleware } from './routers/public'
import { getShareMiddleware } from './routers/share'
import { getUserApiMiddleware } from './routers/user'
import { repository } from './stores'

declare global {
  interface BigInt {
    toJSON(): string
  }
}

// 让接口里的 bigint 字段在 JSON 中序列化为字符串（与原接口保持一致，避免精度丢失）
BigInt.prototype.toJSON = function (this: bigint) {
  return this.toString()
}

const app = new Koa()
app.proxy = true
app.keys = [serviceConfig.cookieSecret]

// 统一错误处理：业务错误返回 { code, message }，未知错误不泄漏堆栈
app.use(async (ctx, next) => {
  try {
    await next()
  } catch (err) {
    if (err instanceof AppError) {
      ctx.status = err.status
      ctx.body = { code: err.code, message: err.message }
      return
    }
    console.error('[error]', err)
    const status =
      typeof (err as { status?: unknown })?.status === 'number'
        ? ((err as { status: number }).status >= 400
            ? (err as { status: number }).status
            : 500)
        : 500
    ctx.status = status
    ctx.body = {
      code: status === 404 ? 'NOT_FOUND' : 'INTERNAL_ERROR',
      message: serviceConfig.isProduction
        ? status === 404
          ? '接口不存在'
          : '服务器内部错误'
        : String((err as Error)?.message ?? err),
    }
  }
})

// 仅在显式配置了跨域来源时启用 CORS；同域反代部署无需跨域
if (serviceConfig.corsOrigins.length > 0) {
  const allowedOrigins = new Set(serviceConfig.corsOrigins)
  app.use(
    cors({
      origin: (ctx) => {
        const origin = ctx.get('Origin')
        return allowedOrigins.has(origin) ? origin : ''
      },
      credentials: true,
      allowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization', 'Accept'],
      maxAge: 600,
    }),
  )
}

app.use(
  koaBody({
    jsonLimit: '1mb',
    formLimit: '1mb',
    textLimit: '1mb',
  }),
)

// 健康检查：供 Docker / 负载均衡探活
app.use(async (ctx, next) => {
  if (ctx.method === 'GET' && ctx.path === '/api/health') {
    try {
      await repository.ping()
      ctx.body = { status: 'ok', service: 'starbridge-backend' }
    } catch (err) {
      console.error('[health] database ping failed', err)
      ctx.status = 503
      ctx.body = { status: 'degraded', service: 'starbridge-backend' }
    }
    return
  }
  await next()
})

app.use(authorization)
app.use(getOAuthMiddleware())
app.use(getShareMiddleware())
app.use(getPublicMiddleware())
app.use(getAvatarMiddleware())
app.use(getCardMiddleware())
app.use(getUserApiMiddleware())

// 未匹配到任何路由时统一返回 JSON 404
app.use(async (ctx) => {
  ctx.status = 404
  ctx.body = { code: 'NOT_FOUND', message: '接口不存在' }
})

const server = http.createServer(app.callback())

async function bootstrap() {
  try {
    await repository.ensureSchema()
  } catch (err) {
    console.error('[schema] ensure schema failed', err)
    process.exit(1)
  }
  server.listen(serviceConfig.apiPort, () => {
    console.log(
      `StarBridge backend listening on http://0.0.0.0:${serviceConfig.apiPort} (${serviceConfig.nodeEnv})`,
    )
  })
}

void bootstrap()

const shutdown = (signal: string) => {
  console.log(`[server] received ${signal}, shutting down...`)
  server.close(() => {
    repository
      .close()
      .catch((err) => console.error('[server] error closing db pool', err))
      .finally(() => process.exit(0))
  })
  // 兜底：10 秒内无法优雅退出就强制结束
  setTimeout(() => process.exit(1), 10_000).unref()
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))