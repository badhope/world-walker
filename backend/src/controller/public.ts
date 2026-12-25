import type { Context } from 'koa'
import { repository } from '../stores'
import type { AuthType, Card, CardOwner } from '../types'
import {
  escapeHtml,
  parsePublicType,
  projectPath,
  repoFullName,
  repoOwnerName,
  shareTarget,
  siteBase,
  truncateText,
} from '../utils/public'

interface ProjectPageOptions {
  card: Card
  ownerCards: Card[]
  base: string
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

function parseRepoParam(raw: unknown): string | null {
  const text = typeof raw === 'string' ? raw.trim() : ''
  if (!text || text.length > 100 || text === '.' || text === '..') return null
  return /^[\w.-]+$/.test(text) ? text : null
}

function ownerOf(card: Card): CardOwner {
  return {
    name: (card.owner?.name || '').trim() || repoOwnerName(card.title) || '匿名作者',
    avatar: (card.owner?.avatar || '').trim(),
  }
}

function badgeUrl(base: string, card: Pick<Card, 'id' | 'type'>): string {
  const typeSuffix = card.type === 'Gitee' ? '?type=Gitee' : ''
  return `${base}/badge/${encodeURIComponent(card.id.toString())}.svg${typeSuffix}`
}

function safeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

function publicHead(options: {
  title: string
  description: string
  canonical?: string
  image?: string
  jsonLd?: string
}): string {
  const meta = [
    `<meta name="description" content="${escapeHtml(options.description)}">`,
    options.canonical
      ? `<link rel="canonical" href="${escapeHtml(options.canonical)}">`
      : '',
    `<meta property="og:site_name" content="StarBridge 星桥">`,
    `<meta property="og:type" content="website">`,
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
  return `${meta}${options.jsonLd ? `\n  <script type="application/ld+json">${options.jsonLd}</script>` : ''}`
}

const PUBLIC_PAGE_STYLE = `
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; color: #344056; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
      background: radial-gradient(circle at 1px 1px, rgba(20,33,58,.075) 1px, transparent 1.6px) 0 0/22px 22px, #f3efe5; }
    a { color: #1f3f6e; }
    .top { max-width: 960px; margin: 0 auto; padding: 22px 20px 0; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
    .brand { display: inline-flex; align-items: center; gap: 10px; color: #14213a; text-decoration: none; }
    .mark { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 10px; background: #101b31; color: #f0dfbd; font: 700 17px Georgia, "Songti SC", serif; }
    .brand strong { font: 600 21px/1 Georgia, "Songti SC", "STSong", "Noto Serif SC", serif; letter-spacing: .01em; }
    .brand em { margin-left: 6px; color: #6a6e7a; font: 500 12px/1 sans-serif; font-style: normal; letter-spacing: .12em; }
    .top nav { display: flex; gap: 14px; font-size: 13px; }
    .top nav a { text-decoration: none; }
    main { max-width: 960px; margin: 0 auto; padding: 22px 20px 48px; }
    .card { border: 1px solid #e2dbcc; border-radius: 20px; background: #fdfbf5; box-shadow: 0 24px 55px -34px rgba(20,33,58,.34); overflow: hidden; }
    .hero { padding: 30px 30px 26px; background: radial-gradient(520px 220px at 96% 0%, rgba(201,155,78,.15), transparent 72%), linear-gradient(180deg, #fcf8f0 0%, #fdfbf5 72%); }
    .eyebrow { margin-bottom: 15px; color: #7a4f14; font: 600 11.5px/1 "SFMono-Regular", Consolas, monospace; letter-spacing: .16em; }
    .title-row { display: flex; align-items: center; gap: 14px; }
    .repo-mark { display: grid; place-items: center; width: 48px; height: 48px; flex-shrink: 0; border: 1px solid #e2dbcc; border-radius: 14px; background: #f7f1e5; color: #1f3f6e; font: 700 19px Georgia, serif; }
    h1 { margin: 0; color: #14213a; font: 600 28px/1.25 Georgia, "Songti SC", "STSong", "Noto Serif SC", serif; letter-spacing: .01em; overflow-wrap: anywhere; }
    .byline { margin: 6px 0 0; color: #6a6e7a; font-size: 13px; }
    .context { margin: 19px 0 0; color: #14213a; font-size: 15px; line-height: 1.78; }
    .official { margin: 12px 0 0; color: #58627a; font-size: 13.5px; line-height: 1.72; }
    .official span { display: inline-block; margin-right: 7px; padding: 2px 7px; border-radius: 6px; background: #f0eadf; color: #7a4f14; font-size: 11.5px; font-weight: 600; }
    .chips { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 16px; }
    .chip { display: inline-flex; align-items: center; height: 27px; padding: 0 10px; border: 1px solid #e2dbcc; border-radius: 999px; background: #fdfbf5; color: #344056; font-size: 12px; line-height: 1; }
    .chip.soft { border-color: #dcc49b; background: #f7ecd8; color: #7a4f14; }
    .topics { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 11px; }
    .topic { padding: 4px 8px; border: 1px solid #ece5d8; border-radius: 7px; background: #faf6ee; color: #6a6e7a; font: 11.5px/1.2 "SFMono-Regular", Consolas, monospace; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px; }
    .btn { display: inline-flex; align-items: center; justify-content: center; min-height: 42px; padding: 0 18px; border: 1px solid #cbc2b0; border-radius: 10px; background: #fdfbf5; color: #1f3f6e; font-size: 13.5px; font-weight: 600; text-decoration: none; }
    .btn.primary { border-color: #1f3f6e; background: #1f3f6e; color: #fffdf8; }
    .badge-row { display: flex; align-items: center; gap: 12px; margin-top: 22px; padding-top: 17px; border-top: 1px solid #ece5d8; color: #6a6e7a; font-size: 12px; }
    .badge-row span { flex-shrink: 0; }
    .badge-row img { display: block; width: 236px; max-width: 100%; height: 32px; }
    .more { padding: 22px 30px 26px; border-top: 1px solid #e2dbcc; background: #faf7f0; }
    .more h2 { margin: 0 0 12px; color: #14213a; font: 600 17px/1.4 Georgia, "Songti SC", "STSong", "Noto Serif SC", serif; }
    .more ul { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; margin: 0; padding: 0; list-style: none; }
    .more li { min-width: 0; }
    .more a { display: block; min-width: 0; overflow: hidden; padding: 11px 13px; border: 1px solid #e2dbcc; border-radius: 11px; background: #fdfbf5; color: #14213a; text-decoration: none; }
    .more strong { display: block; font-size: 13.5px; font-weight: 650; overflow-wrap: anywhere; }
    .more small { display: block; margin-top: 4px; color: #6a6e7a; font-size: 12px; line-height: 1.5; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    footer { max-width: 960px; margin: 0 auto; padding: 0 20px 30px; color: #777268; font-size: 12px; text-align: center; }
    .empty { padding: 42px 30px; text-align: center; }
    .empty .mark { margin: 0 auto 15px; width: 42px; height: 42px; font-size: 20px; }
    .empty h1 { font-size: 23px; }
    .empty p { margin: 12px 0 20px; color: #58627a; font-size: 14px; line-height: 1.75; }
    @media (max-width: 620px) {
      .top { padding-top: 16px; }
      .brand strong { font-size: 18px; }
      .top nav { font-size: 12px; gap: 10px; }
      main { padding: 16px 14px 34px; }
      .card { border-radius: 16px; }
      .hero { padding: 22px 18px 20px; }
      h1 { font-size: 22px; }
      .repo-mark { width: 42px; height: 42px; border-radius: 12px; font-size: 17px; }
      .more { padding: 18px; }
      .more ul { grid-template-columns: minmax(0, 1fr); }
      .actions .btn { flex: 1 1 100%; }
      .badge-row { flex-direction: column; align-items: flex-start; gap: 8px; }
      footer { padding: 0 14px 22px; }
    }
`

function renderProjectPage(options: ProjectPageOptions): string {
  const { card, ownerCards, base } = options
  const fullName = repoFullName(card.title)
  const owner = ownerOf(card)
  const context = String(card.context || '').trim()
  const repoDesc = String(card.repo?.description || '').trim()
  const primaryText =
    context || repoDesc || '来星桥看看这个开源项目，顺手帮它点一颗星。'
  const description = truncateText(primaryText, 150)
  const title = `${fullName} · StarBridge 星桥`
  const canonical = `${base}${projectPath(card)}`
  const image = `${base}/og-cover.png`
  const typeLabel = card.type === 'Gitee' ? 'Gitee' : 'GitHub'
  const mark = (fullName.split('/')[1] || fullName || 'S').trim().charAt(0).toUpperCase() || 'S'
  const topics = Array.isArray(card.repo?.topics)
    ? card.repo?.topics.filter((topic) => typeof topic === 'string' && topic.trim()).slice(0, 8) || []
    : []
  const modifiedAt = card.repo?.pushedAt
    ? new Date(card.repo.pushedAt)
    : card.updatedAt
  const modified =
    modifiedAt instanceof Date && !Number.isNaN(modifiedAt.getTime())
      ? modifiedAt.toISOString()
      : new Date().toISOString()

  const chips = [
    card.repo?.language
      ? `<span class="chip">${escapeHtml(card.repo.language)}</span>`
      : '',
    card.repo
      ? `<span class="chip">${typeLabel} ${Number(card.repo.stars) || 0} Star · ${Number(card.repo.forks) || 0} Fork</span>`
      : '',
    `<span class="chip soft">本站帮点 ${card.starCount} · Fork ${card.forkCount}</span>`,
    card.repo?.archived ? '<span class="chip soft">已归档</span>' : '',
  ]
    .filter(Boolean)
    .join('')

  const otherItems = ownerCards
    .map((item) => {
      const name = repoFullName(item.title)
      const desc = truncateText(item.context || item.repo?.description || '来看看这个仓库', 54)
      return `<li><a href="${escapeHtml(projectPath(item))}"><strong>${escapeHtml(name)}</strong><small>${escapeHtml(desc)}</small></a></li>`
    })
    .join('')

  const jsonLd = safeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    name: fullName,
    description,
    codeRepository: card.title,
    url: canonical,
    ...(card.repo?.language ? { programmingLanguage: card.repo.language } : {}),
    ...(card.repo?.pushedAt ? { dateModified: card.repo.pushedAt } : {}),
    author: {
      '@type': 'Person',
      name: owner.name,
    },
    isPartOf: {
      '@type': 'WebSite',
      name: 'StarBridge 星桥',
      url: `${base}/`,
    },
  })

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  ${publicHead({ title, description, canonical, image, jsonLd })}
  <style>${PUBLIC_PAGE_STYLE}</style>
</head>
<body>
  <header class="top">
    <a class="brand" href="/"><span class="mark" aria-hidden="true">S</span><strong>StarBridge<em>星桥</em></strong></a>
    <nav><a href="/">项目广场</a><a href="https://github.com/badhope/starbridge" rel="noopener">本站已开源</a></nav>
  </header>
  <main>
    <article class="card">
      <section class="hero">
        <div class="eyebrow">项目档案 · 星图手记</div>
        <div class="title-row">
          <span class="repo-mark" aria-hidden="true">${escapeHtml(mark)}</span>
          <div>
            <h1>${escapeHtml(fullName)}</h1>
            <p class="byline">${escapeHtml(owner.name)} 的作品 · ${typeLabel}</p>
          </div>
        </div>
        <p class="context">${escapeHtml(context || repoDesc || '作者还没写下推荐语，先去仓库看看它在做什么。')}</p>
        ${repoDesc && repoDesc !== context ? `<p class="official"><span>仓库简介</span>${escapeHtml(repoDesc)}</p>` : ''}
        <div class="chips">${chips}</div>
        ${topics.length ? `<div class="topics">${topics.map((topic) => `<span class="topic">#${escapeHtml(topic)}</span>`).join('')}</div>` : ''}
        <div class="actions">
          <a class="btn primary" href="${escapeHtml(shareTarget(card))}">在星桥打开并点亮</a>
          <a class="btn" href="${escapeHtml(card.title)}" target="_blank" rel="noopener noreferrer">去 ${typeLabel} 看仓库 ↗</a>
        </div>
        <div class="badge-row">
          <span>README 徽章</span>
          <img src="${escapeHtml(badgeUrl(base, card))}" alt="StarBridge 星桥徽章" width="236" height="32">
        </div>
      </section>
      ${
        otherItems
          ? `<section class="more"><h2>${escapeHtml(owner.name)} 的其他项目</h2><ul>${otherItems}</ul></section>`
          : ''
      }
    </article>
  </main>
  <footer>星点成桥 · 开源项目互助社区 · <a href="${escapeHtml(base)}/">starbridge.badhope.top</a></footer>
</body>
</html>`
}

function renderPublicNotFoundPage(): string {
  const title = '这个项目不在星桥广场 · StarBridge 星桥'
  const description = '这个仓库还没有被发布到星桥，或者已经由作者删除。去项目广场看看其他开源项目吧。'
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  ${publicHead({ title, description })}
  <style>${PUBLIC_PAGE_STYLE}</style>
</head>
<body>
  <header class="top">
    <a class="brand" href="/"><span class="mark" aria-hidden="true">S</span><strong>StarBridge<em>星桥</em></strong></a>
  </header>
  <main>
    <article class="card empty">
      <div class="mark" aria-hidden="true">S</div>
      <h1>这个项目不在星桥广场</h1>
      <p>可能它还没有被作者递上来，或者已经被删除。广场上还有别的仓库在等一颗星。</p>
      <a class="btn primary" href="/">去项目广场看看</a>
    </article>
  </main>
  <footer>星点成桥 · 开源项目互助社区</footer>
</body>
</html>`
}

function badgeSvg(options: { text: string; title: string }): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="236" height="32" viewBox="0 0 236 32" role="img" aria-label="${escapeHtml(options.title)}">
  <title>${escapeHtml(options.title)}</title>
  <rect x=".5" y=".5" width="235" height="31" rx="6" fill="#f7ecd8" stroke="#dcc49b"/>
  <path d="M6.5.5H64V31.5H6.5A6 6 0 0 1 .5 25.5V6.5A6 6 0 0 1 6.5.5Z" fill="#101b31"/>
  <path d="M21 8.2 23.1 13.7 28 15.8 23.1 17.9 21 23.4 18.9 17.9 14 15.8 18.9 13.7Z" fill="#e8c893"/>
  <text x="31" y="20.6" fill="#fbf3e2" font-family="Songti SC, STSong, Noto Serif SC, Georgia, serif" font-size="13" font-weight="700">星桥</text>
  <text x="150" y="20.6" fill="#7a4f14" font-family="-apple-system, BlinkMacSystemFont, PingFang SC, Microsoft YaHei, sans-serif" font-size="11.5" font-weight="700" text-anchor="middle">${escapeHtml(options.text)}</text>
</svg>`
}

function renderBadge(card: Card): string {
  const fullName = repoFullName(card.title)
  const text = `本站帮点 ${card.starCount} · 来递项目`
  return badgeSvg({
    text,
    title: `StarBridge 星桥 · ${fullName} · 本站帮点 ${card.starCount}`,
  })
}

function renderMissingBadge(label: string): string {
  return badgeSvg({
    text: '项目不在广场',
    title: `StarBridge 星桥 · ${label || '项目'} 不在广场`,
  })
}

export class PublicController {
  async getRobots(ctx: Context) {
    const base = siteBase(ctx)
    ctx.type = 'text/plain; charset=utf-8'
    ctx.set('Cache-Control', 'public, max-age=3600')
    ctx.body = `User-agent: *
Allow: /
Disallow: /api/
Disallow: /oauth/
Sitemap: ${base}/sitemap.xml
`
  }

  async getSitemap(ctx: Context) {
    const base = siteBase(ctx)
    const cards = await repository.getPublicCardIndex()
    const urls = [
      `<url><loc>${escapeHtml(`${base}/`)}</loc><changefreq>hourly</changefreq><priority>1.0</priority></url>`,
      ...cards.map((card) => {
        const lastmod = card.updatedAt.toISOString().slice(0, 10)
        return `<url><loc>${escapeHtml(`${base}${projectPath(card)}`)}</loc><lastmod>${lastmod}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`
      }),
    ].join('\n  ')
    ctx.type = 'application/xml; charset=utf-8'
    ctx.set('Cache-Control', 'public, max-age=300')
    ctx.body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${urls}
</urlset>
`
  }

  async getProjectPage(ctx: Context) {
    const owner = parseRepoParam(ctx.params.owner)
    const repo = parseRepoParam(ctx.params.repo)
    const type: AuthType = parsePublicType(ctx.query.type)
    ctx.type = 'text/html; charset=utf-8'
    ctx.set('X-Content-Type-Options', 'nosniff')
    if (!owner || !repo) {
      ctx.status = 404
      ctx.set('Cache-Control', 'no-store')
      ctx.body = renderPublicNotFoundPage()
      return
    }
    const fullName = `${owner}/${repo}`
    const card = await repository.getCardByRepoFullName(type, fullName)
    if (!card) {
      ctx.status = 404
      ctx.set('Cache-Control', 'no-store')
      ctx.set('X-Robots-Tag', 'noindex, follow')
      ctx.body = renderPublicNotFoundPage()
      return
    }
    const ownerCards = await repository.getOwnerOtherCards(type, card.userId, card.id, 6)
    ctx.status = 200
    ctx.set('Cache-Control', 'public, max-age=300')
    ctx.set('X-Robots-Tag', 'index, follow')
    ctx.body = renderProjectPage({ card, ownerCards, base: siteBase(ctx) })
  }

  async getBadge(ctx: Context) {
    const raw = typeof ctx.params.id === 'string' ? ctx.params.id.trim() : ''
    const idText = raw.toLowerCase().endsWith('.svg') ? raw.slice(0, -4) : raw
    const cardId = parseCardId(idText)
    const type = parsePublicType(ctx.query.type)
    const card = cardId ? await repository.getCardById(type, cardId) : undefined
    ctx.type = 'image/svg+xml; charset=utf-8'
    ctx.set('X-Content-Type-Options', 'nosniff')
    ctx.set('X-Robots-Tag', 'noindex, nofollow')
    if (!card) {
      ctx.status = 404
      ctx.set('Cache-Control', 'public, max-age=60')
      ctx.body = renderMissingBadge(idText)
      return
    }
    ctx.status = 200
    ctx.set('Cache-Control', 'public, max-age=120, stale-while-revalidate=60')
    ctx.body = renderBadge(card)
  }
}

export default PublicController