import type { RepoMeta } from '../types'

function text(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return ''
  return value.trim().slice(0, maxLength)
}

function count(value: unknown): number {
  const number = Number(value)
  if (!Number.isFinite(number) || number <= 0) return 0
  return Math.min(Math.floor(number), 2_147_483_647)
}

function isoDate(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

/**
 * 把数据库里的 JSONB 或上游接口返回的数据整理成稳定的仓库元数据。
 */
export function normalizeRepoMeta(raw: unknown): RepoMeta | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  const topics = Array.isArray(record.topics)
    ? record.topics
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 8)
    : []
  return {
    description: text(record.description, 500),
    language: text(record.language, 40),
    stars: count(record.stars),
    forks: count(record.forks),
    topics,
    homepage: text(record.homepage, 300),
    pushedAt: isoDate(record.pushedAt),
    archived: record.archived === true,
  }
}