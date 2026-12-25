import axios from 'axios'
import { repository } from '../stores'
import type { AuthType, Card, RepoMeta } from '../types'
import { normalizeRepoMeta } from '../utils/repo_meta'
import { requestGithub } from './platform_http'

const SUCCESS_TTL_MS = 12 * 60 * 60 * 1000
const FAILURE_RETRY_MS = 10 * 60 * 1000
const MAX_HYDRATE_PER_REQUEST = 8
const FETCH_CONCURRENCY = 3

const inflight = new Map<string, Promise<RepoMeta | null>>()

function fullNameFromTitle(type: AuthType, title: string): string | null {
  const pattern =
    type === 'GitHub'
      ? /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/?$/
      : /^https:\/\/gitee\.com\/([\w.-]+)\/([\w.-]+)\/?$/
  const matched = pattern.exec(String(title || '').trim())
  if (!matched) return null
  return `${matched[1]}/${matched[2].replace(/\.git$/i, '')}`
}

function logMetaError(platform: string, err: unknown): void {
  if (axios.isAxiosError(err)) {
    console.warn(
      `[repo-meta/${platform}] request failed`,
      err.response?.status ?? err.code ?? 'unknown',
    )
  } else {
    console.warn(`[repo-meta/${platform}] request failed`, err)
  }
}

async function requestGitHub(fullName: string, token?: string): Promise<unknown> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'StarBridge',
  }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await requestGithub(
    (client) =>
      client.get(`https://api.github.com/repos/${fullName}`, {
        headers,
        timeout: 10_000,
      }),
    { prefer: 'direct' },
  )
  const data = res.data as Record<string, unknown>
  return {
    description: data.description,
    language: data.language,
    stars: data.stargazers_count,
    forks: data.forks_count,
    topics: data.topics,
    homepage: data.homepage,
    pushedAt: data.pushed_at,
    archived: data.archived,
  }
}

async function requestGitee(fullName: string, token?: string): Promise<unknown> {
  const params: Record<string, string> = {}
  if (token) params.access_token = token
  const res = await axios.get(`https://gitee.com/api/v5/repos/${fullName}`, {
    params,
    headers: { Accept: 'application/json', 'User-Agent': 'StarBridge' },
    timeout: 8_000,
  })
  const data = res.data as Record<string, unknown>
  return {
    description: data.description,
    language: data.language,
    stars: data.stargazers_count,
    forks: data.forks_count,
    topics: data.topics,
    homepage: data.homepage,
    pushedAt: data.pushed_at,
    archived: data.archived === true,
  }
}

/**
 * 从 GitHub / Gitee 公开接口获取仓库简介与统计数据。
 * 只读取公开信息，失败时返回 null，交给调用方保留旧快照或稍后重试。
 */
export async function fetchRepoMeta(
  type: AuthType,
  title: string,
  token?: string,
): Promise<RepoMeta | null> {
  const fullName = fullNameFromTitle(type, title)
  if (!fullName) return null
  const key = `${type}:${fullName}`
  const running = inflight.get(key)
  if (running) return running

  const task = (async () => {
    try {
      const raw =
        type === 'GitHub'
          ? await requestGitHub(fullName, token)
          : await requestGitee(fullName, token)
      return normalizeRepoMeta(raw)
    } catch (err) {
      logMetaError(type, err)
      return null
    } finally {
      inflight.delete(key)
    }
  })()
  inflight.set(key, task)
  return task
}

function isFresh(card: Card, now: number): boolean {
  if (!card.repoMetaAt) return false
  const attemptedAt = new Date(card.repoMetaAt).getTime()
  if (!Number.isFinite(attemptedAt)) return false
  const age = now - attemptedAt
  if (age < 0) return false
  return age < (card.repo ? SUCCESS_TTL_MS : FAILURE_RETRY_MS)
}

/**
 * 强制刷新一张卡片的仓库信息（发布、修改后调用）。
 */
export async function refreshCardMeta(
  card: Card,
  token?: string,
): Promise<Card> {
  const meta = await fetchRepoMeta(card.type, card.title, token)
  card.repoMetaAt = new Date()
  if (meta) card.repo = meta
  try {
    await repository.saveRepoMeta(card.id, card.type, meta)
  } catch (err) {
    console.warn('[repo-meta] save failed', err)
  }
  return card
}

async function mapWithLimit<T>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  let index = 0
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = items[index]
      index += 1
      await worker(current)
    }
  })
  await Promise.all(runners)
}

/**
 * 为列表/详情补全仓库元数据：只处理缺数据或超过 12 小时的卡片，
 * 每页最多刷新 8 个，避免拖慢接口或消耗过多上游配额。
 */
export async function hydrateCardsMeta(
  cards: Card[],
  token?: string,
): Promise<Card[]> {
  const now = Date.now()
  const stale = cards.filter((card) => !isFresh(card, now)).slice(0, MAX_HYDRATE_PER_REQUEST)
  if (!stale.length) return cards
  await mapWithLimit(stale, FETCH_CONCURRENCY, async (card) => {
    await refreshCardMeta(card, token)
  })
  return cards
}