import type { Context } from 'koa'
import type { AuthType, Card } from '../types'
import { repository } from '../stores'
import {
  escapeHtml,
  parsePublicType,
  repoFullName,
  shareTarget,
  siteBase,
  truncateText,
} from '../utils/public'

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
    `<meta name="theme-color" content="#061320">`,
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
    :root { color-scheme: dark; }
    * { box-sizing: border-box; }
    body { position: relative; margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; overflow-x: hidden;
      background:
        radial-gradient(460px 320px at 86% 8%, rgba(243, 181, 74, .16), transparent 70%),
        radial-gradient(360px 260px at 6% 92%, rgba(95, 214, 197, .12), transparent 72%),
        #061320;
      color: #eef3f9; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; }
    body::before { content: ""; position: fixed; inset: 0; pointer-events: none; opacity: .55;
      background-image:
        radial-gradient(circle at 16% 20%, rgba(255,245,216,.8) 0 1.2px, transparent 2.2px),
        radial-gradient(circle at 80% 18%, rgba(243,181,74,.8) 0 1.4px, transparent 2.4px),
        radial-gradient(circle at 70% 78%, rgba(255,245,216,.55) 0 1px, transparent 1.8px);
      background-size: 360px 320px, 440px 390px, 300px 280px; }
    main { position: relative; width: min(520px, 100%); padding: 36px 30px 30px; border: 1px solid rgba(243, 181, 74, .24); border-radius: 26px;
      background: linear-gradient(180deg, rgba(18, 40, 66, .9) 0%, rgba(8, 22, 38, .84) 100%);
      box-shadow: 0 32px 80px -36px rgba(0, 0, 0, .92), inset 0 1px 0 rgba(255, 247, 230, .13); text-align: center; }
    main::before { content: ""; position: absolute; top: 0; left: 24px; right: 24px; height: 2px; border-radius: 2px;
      background: linear-gradient(90deg, transparent, rgba(95, 214, 197, .7), rgba(243, 181, 74, .9), transparent); }
    .mark { width: 48px; height: 48px; margin: 0 auto 16px; display: grid; place-items: center; border-radius: 14px;
      border: 1px solid rgba(243, 181, 74, .36); background: radial-gradient(circle at 50% 28%, #1d4f86 0%, #0a1f36 78%);
      color: #f3b54a; font: 700 21px Georgia, "Songti SC", serif; box-shadow: 0 0 26px rgba(243, 181, 74, .16); }
    h1 { margin: 0 0 10px; color: #fff8ea; font: 600 25px/1.4 "Songti SC", "STSong", "Noto Serif SC", serif; letter-spacing: .03em; overflow-wrap: anywhere; }
    p { margin: 0 0 22px; color: #c4d1e1; font-size: 14px; line-height: 1.8; }
    a { display: inline-flex; align-items: center; justify-content: center; min-height: 42px; padding: 0 22px; border-radius: 999px;
      background: linear-gradient(135deg, #ffe08c 0%, #f3b54a 55%, #e09a2e 100%); color: #1b1407; font-size: 14px; font-weight: 700; text-decoration: none;
      box-shadow: 0 14px 30px -14px rgba(243, 181, 74, .62); }
    small { display: block; margin-top: 15px; color: #93a8be; font-size: 12px; }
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
    body: `<div class="mark" aria-hidden="true">✦</div>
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
    body: `<div class="mark" aria-hidden="true">✦</div>
    <h1>这个项目不在这里了</h1>
    <p>可能作者已经删除，或者链接里的编号不对。广场上还有别的仓库在等一颗星。</p>
    <a href="/">去项目广场看看</a>
    <small>StarBridge 星桥</small>`,
  })
}

export class ShareController {
  async getSharePage(ctx: Context) {
    const cardId = parseCardId(ctx.params.id)
    const type = parsePublicType(ctx.query.type)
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
