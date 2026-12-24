import type { Context } from 'koa'
import serviceConfig from '../config'
import { isAuthType, type AuthType, type Card } from '../types'
import { repository } from '../stores'

const ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch] || ch)
}

function truncateText(value: unknown, max = 120): string {
  const chars = Array.from(String(value ?? '').replace(/\s+/g, ' ').trim())
  if (chars.length <= max) return chars.join('')
  return chars.slice(0, max).join('') + '…'
}

function repoFullName(title: string): string {
  const raw = String(title || '').trim()
  const matched = /(?:github\.com|gitee\.com)\/([^/]+\/[^/?#]+?)(?:\.git)?\/?$/i.exec(raw)
  return matched ? matched[1] : raw.replace(/^https?:\/\//i, '')
}

function siteBase(ctx: Context): string {
  if (serviceConfig.publicSiteUrl) return serviceConfig.publicSiteUrl
  const forwardedProto = String(ctx.get('x-forwarded-proto') || '').split(',')[0].trim()
  const forwardedHost = String(ctx.get('x-forwarded-host') || '').split(',')[0].trim()
  const proto = forwardedProto || ctx.protocol || 'https'
  const host = forwardedHost || ctx.host || String(ctx.get('host') || '')
  if (!host) return ''
  return `${proto}://${host}`.replace(/\/+$/, '')
}

function parseCardId(raw: unknown): bigint | null {
  const text = typeof raw === 'string' ? raw.trim() : ''
  if (!/^\d{1,19}$/.test(text)) return null
  try {
    const id = BigInt(text)
    if (id <= 0n || id > 9_007_199_254_740_991n) return null
    return id
  } catch {
    return null
  }
}

function parseType(raw: unknown): AuthType {
  return raw === 'Gitee' ? 'Gitee' : 'GitHub'
}

function shareTarget(card: Card): string {
  const typeParam = card.type === 'Gitee' ? '&type=Gitee' : ''
  return `/#/?card=${encodeURIComponent(card.id.toString())}${typeParam}`
}

function pageShell(options: {
  title: string
  description: string
  canonical?: string
  image?: string
  body: string
  refreshTo?: string
}): string {
  const headMeta = [
    `<meta name="description" content="${escapeHtml(options.description)}">`,
    options.canonical
      ? `<link rel="canonical" href="${escapeHtml(options.canonical)}">`
      : '',
    `<meta property="og:site_name" content="StarBridge 星桥">`,
    `<meta property="og:title" content="${escapeHtml(options.title)}">`,
    `<meta property="og:description" content="${escapeHtml(options.description)}">`,
    options.canonical
      ? `<meta property="og:url" content="${escapeHtml(options.canonical)}">`
      : '',
    options.image
      ? `<meta property="og:image" content="${escapeHtml(options.image)}">`
      : '',
    options.image ? `<meta property="og:image:width" content="1200">` : '',
    options.image ? `<meta property="og:image:height" content="630">` : '',
    `<meta name="twitter:card" content="${options.image ? 'summary_large_image' : 'summary'}">`,
    `<meta name="theme-color" content="#f3efe5">`,
  ]
    .filter(Boolean)
    .join('\n  ')
  const redirect = options.refreshTo
    ? `<script>window.location.replace(${JSON.stringify(options.refreshTo).replace(/</g, '\\u003c')});</script>\n  <noscript><meta http-equiv="refresh" content="0;url=${escapeHtml(options.refreshTo)}"></noscript>`
    : ''
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(options.title)}</title>
  ${headMeta}
  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px;
      background: radial-gradient(circle at 1px 1px, rgba(20,33,58,.08) 1px, transparent 1.6px) 0 0/22px 22px, #f3efe5;
      color: #14213a; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; }
    main { width: min(520px, 100%); padding: 34px 30px; border: 1px solid #e2dbcc; border-radius: 18px;
      background: #fdfbf5; box-shadow: 0 18px 50px -22px rgba(20,33,58,.28); text-align: center; }
    .mark { width: 42px; height: 42px; margin: 0 auto 16px; display: grid; place-items: center; border-radius: 12px;
      background: #101b31; color: #f3dcae; font: 700 20px Georgia, "Songti SC", serif; }
    h1 { margin: 0 0 10px; font: 600 24px/1.4 "Songti SC", "STSong", "Noto Serif SC", serif; letter-spacing: .03em; }
    p { margin: 0 0 22px; color: #58627a; font-size: 14px; line-height: 1.8; }
    a { display: inline-flex; align-items: center; justify-content: center; height: 42px; padding: 0 18px; border-radius: 9px;
      background: #1f3f6e; color: #fffdf8; font-size: 14px; font-weight: 600; text-decoration: none; }
    small { display: block; margin-top: 14px; color: #8b8e99; font-size: 12px; }
  </style>
</head>
<body>
  <main>
    ${options.body}
  </main>
  ${redirect}
</body>
</html>`
}

function renderSharePage(ctx: Context, card: Card): string {
  const base = siteBase(ctx)
  const fullName = repoFullName(card.title)
  const repoDesc = String(card.repo?.description || '').trim()
  const context = String(card.context || '').trim()
  const description = truncateText(
    context || repoDesc || '来星桥看看这个开源项目，顺手帮它点一颗星。',
    120,
  )
  const title = `${fullName} · StarBridge 星桥`
  const canonical = `${base}/s/${encodeURIComponent(card.id.toString())}${card.type === 'Gitee' ? '?type=Gitee' : ''}`
  const target = shareTarget(card)
  return pageShell({
    title,
    description,
    canonical,
    image: `${base}/og-cover.png`,
    refreshTo: target,
    body: `<div class="mark" aria-hidden="true">S</div>
    <h1>${escapeHtml(fullName)}</h1>
    <p>${escapeHtml(description)}</p>
    <a href="${escapeHtml(target)}">在星桥打开这个项目</a>
    <small>星点成桥 · 开源项目互助社区</small>`,
  })
}

function renderNotFoundPage(): string {
  return pageShell({
    title: '项目走丢了 · StarBridge 星桥',
    description: '这个分享链接里的仓库不存在或已被删除，去星桥看看其他开源项目吧。',
    body: `<div class="mark" aria-hidden="true">S</div>
    <h1>这个项目不在这里了</h1>
    <p>可能作者已经删除，或者链接里的编号不对。广场上还有别的仓库在等一颗星。</p>
    <a href="/">去项目广场看看</a>
    <small>StarBridge 星桥</small>`,
  })
}

export class ShareController {
  async getSharePage(ctx: Context) {
    const cardId = parseCardId(ctx.params.id)
    const type = parseType(ctx.query.type)
    const card = cardId ? await repository.getCardById(type, cardId) : undefined
    ctx.type = 'text/html; charset=utf-8'
    ctx.set('X-Content-Type-Options', 'nosniff')
    if (!card) {
      ctx.status = 404
      ctx.set('Cache-Control', 'no-store')
      ctx.body = renderNotFoundPage()
      return
    }
    ctx.status = 200
    ctx.set('Cache-Control', 'public, max-age=300')
    ctx.set('X-Robots-Tag', 'index, follow')
    ctx.body = renderSharePage(ctx, card)
  }
}

export default ShareController
