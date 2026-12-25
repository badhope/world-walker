import type { Context } from 'koa'
import serviceConfig from '../config'
import type { AuthType, Card } from '../types'

const ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch] || ch)
}

export function truncateText(value: unknown, max = 120): string {
  const chars = Array.from(String(value ?? '').replace(/\s+/g, ' ').trim())
  if (chars.length <= max) return chars.join('')
  return chars.slice(0, max).join('') + '…'
}

export function repoFullName(title: string): string {
  const raw = String(title || '').trim()
  const matched = /(?:github\.com|gitee\.com)\/([^/]+\/[^/?#]+?)(?:\.git)?\/?$/i.exec(raw)
  return matched ? matched[1] : raw.replace(/^https?:\/\//i, '')
}

export function repoOwnerName(title: string): string {
  const fullName = repoFullName(title)
  return fullName.includes('/') ? fullName.split('/')[0] : ''
}

export function siteBase(ctx: Context): string {
  if (serviceConfig.publicSiteUrl) return serviceConfig.publicSiteUrl
  const forwardedProto = String(ctx.get('x-forwarded-proto') || '').split(',')[0].trim()
  const forwardedHost = String(ctx.get('x-forwarded-host') || '').split(',')[0].trim()
  const proto = forwardedProto || ctx.protocol || 'https'
  const host = forwardedHost || ctx.host || String(ctx.get('host') || '')
  if (!host) return ''
  return `${proto}://${host}`.replace(/\/+$/, '')
}

export function parsePublicType(raw: unknown): AuthType {
  return raw === 'Gitee' ? 'Gitee' : 'GitHub'
}

/** 项目的可读公开页路径：/p/:owner/:repo（Gitee 带 ?type=Gitee）。 */
export function projectPath(card: Pick<Card, 'title' | 'type'>): string {
  const fullName = repoFullName(card.title)
  const [owner, repo] = fullName.split('/')
  if (!owner || !repo) return '/'
  const path = `/p/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
  return card.type === 'Gitee' ? `${path}?type=Gitee` : path
}

/** 站内项目详情落地地址（hash 路由，保留现有入口）。 */
export function shareTarget(card: Pick<Card, 'id' | 'type'>): string {
  const typeParam = card.type === 'Gitee' ? '&type=Gitee' : ''
  return `/#/?card=${encodeURIComponent(card.id.toString())}${typeParam}`
}