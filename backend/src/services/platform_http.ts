import axios, { type AxiosInstance } from 'axios'
import serviceConfig, { type GitHubProxyConfig } from '../config'

function createGithubClient(
  proxy: GitHubProxyConfig | undefined,
  timeout: number,
): AxiosInstance {
  return axios.create({
    timeout,
    proxy: proxy ?? false,
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'StarBridge',
    },
  })
}

// 北京源站直连 GitHub 偶发超时；GITHUB_PROXY_URL 指向本机端口转发到香港中转，直连留作兜底。
export const githubHttp = createGithubClient(
  serviceConfig.githubProxy,
  serviceConfig.githubHttpTimeoutMs,
)
export const githubDirectHttp = createGithubClient(
  undefined,
  Math.min(serviceConfig.githubHttpTimeoutMs, 12_000),
)

/** 只保留可安全写日志的错误摘要，绝不带出 axios config（请求体里有 client_secret）。 */
export function safeErrorSummary(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const parts: string[] = []
    if (err.code) parts.push(err.code)
    if (err.message) parts.push(err.message)
    if (err.response?.status) parts.push(`status=${err.response.status}`)
    const data = err.response?.data as Record<string, unknown> | undefined
    if (data && typeof data === 'object') {
      if (typeof data.error === 'string') parts.push(`error=${data.error}`)
      if (typeof data.error_description === 'string') {
        parts.push(`description=${data.error_description.slice(0, 160)}`)
      }
    }
    return parts.join(' | ') || 'axios error'
  }
  return err instanceof Error ? err.message : String(err)
}

function shouldFallback(err: unknown): boolean {
  if (!axios.isAxiosError(err)) return false
  const status = err.response?.status
  return !status || status >= 500
}

/**
 * 走 GitHub 客户端发起请求；配置了代理时默认代理优先，网络错误 / 5xx 再换另一条线路。
 * 公开仓库元数据用 prefer='direct'（直连优先），避免匿名请求挤在香港出口的 IP 配额上。
 * 4xx 属于业务响应，不重复请求。
 */
export async function requestGithub<T>(
  request: (client: AxiosInstance) => Promise<T>,
  options: { prefer?: 'proxy' | 'direct' } = {},
): Promise<T> {
  const clients = serviceConfig.githubProxy
    ? options.prefer === 'direct'
      ? [githubDirectHttp, githubHttp]
      : [githubHttp, githubDirectHttp]
    : [githubHttp]
  let lastError: unknown
  for (let index = 0; index < clients.length; index += 1) {
    try {
      return await request(clients[index])
    } catch (err) {
      lastError = err
      if (index === clients.length - 1 || !shouldFallback(err)) throw err
      const nextRoute = clients[index + 1] === githubHttp ? 'proxy' : 'direct'
      console.warn(
        `[github] request failed, retrying via ${nextRoute}:`,
        safeErrorSummary(err),
      )
    }
  }
  throw lastError
}