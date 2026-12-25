/**
 * 分享链接、复制与系统分享的通用封装。
 * 项目分享使用哈希查询参数，移动端路由守卫会把 query 带到 /mobile。
 */

function getSiteOrigin() {
  if (typeof window === 'undefined') return 'https://starbridge.badhope.top'
  return window.location.origin
}

export function getSiteShareUrl() {
  return getSiteOrigin() + '/'
}

export function getProjectPath(card) {
  const fullName = getRepoFullName(card?.title)
  const [owner, repo] = fullName.split('/')
  if (!owner || !repo) return ''
  const base = `/p/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
  return card?.type === 'Gitee' ? `${base}?type=Gitee` : base
}

export function getRepoFullName(title) {
  const raw = String(title || '').trim()
  const matched = /(?:github\.com|gitee\.com)\/([^/]+\/[^/?#]+?)(?:\.git)?\/?$/i.exec(
    raw,
  )
  return matched ? matched[1] : raw.replace(/^https?:\/\//i, '')
}

export function getCardShareUrl(card) {
  const origin =
    typeof window === 'undefined' ? 'https://starbridge.badhope.top' : window.location.origin
  const id = card?.id
  if (id === undefined || id === null || id === '') return `${origin}/`
  const type = card?.type && card.type !== 'GitHub' ? '?type=' + encodeURIComponent(card.type) : ''
  return `${origin}/s/${encodeURIComponent(id)}${type}`
}

export function getSiteShareMeta() {
  const url = getSiteShareUrl()
  return {
    isSite: true,
    kicker: '星图邀约',
    title: '邀请朋友来星桥',
    desc:
      '把星桥分享给也在做开源的朋友。你替别人点一颗星，对方也能在回赞提醒里找到你。',
    mark: 'S',
    name: 'StarBridge · 星桥',
    sub: '星点成桥，互相点亮认真做的项目',
    url,
    shareText: '我在 StarBridge 星桥放了自己的开源仓库，你帮我点个 Star，我也回你。',
  }
}

export function getCardShareMeta(card) {
  const name = getRepoFullName(card?.title)
  const type = card?.type || 'GitHub'
  const origin = getSiteOrigin()
  const projectPath = getProjectPath(card)
  const projectUrl = projectPath ? `${origin}${projectPath}` : ''
  const id = card?.id
  const typeQuery = type !== 'GitHub' ? `?type=${encodeURIComponent(type)}` : ''
  const badgeUrl =
    id !== undefined && id !== null && id !== ''
      ? `${origin}/badge/${encodeURIComponent(id)}.svg${typeQuery}`
      : ''
  const badgeMarkdown =
    projectUrl && badgeUrl
      ? `[![StarBridge 星桥 · 本站帮点](${badgeUrl})](${projectUrl})`
      : ''
  return {
    isSite: false,
    kicker: '递一个项目',
    title: '把这个项目递给朋友',
    desc:
      '朋友打开链接会先看到项目介绍和仓库，登录 GitHub 就能帮点 Star；对方发项目时，你也可以回点。',
    mark: (type === 'Gitee' ? 'G' : 'GitHub').slice(0, 1),
    name,
    sub: card?.context || `${type} 开源项目 · 来星桥互相点亮`,
    url: getCardShareUrl(card),
    projectUrl,
    badgeUrl,
    badgeMarkdown,
    shareText: `我在 StarBridge 星桥分享了「${name}」，帮我点个 Star 吧；你发项目我也会回你。`,
  }
}

export function canUseNativeShare() {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function'
}

export async function nativeShare(payload) {
  if (!canUseNativeShare()) {
    return { ok: false, unsupported: true }
  }
  try {
    await navigator.share(payload)
    return { ok: true }
  } catch (error) {
    if (error && error.name === 'AbortError') {
      return { ok: false, cancelled: true }
    }
    return { ok: false, message: '系统分享暂时不可用，请复制链接。' }
  }
}

function fallbackCopy(text) {
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.top = '0'
    textarea.style.left = '-9999px'
    textarea.style.opacity = '0'
    textarea.style.fontSize = '16px'
    document.body.appendChild(textarea)
    textarea.focus()
    textarea.select()
    textarea.setSelectionRange(0, text.length)
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch (error) {
    return false
  }
}

export async function copyToClipboard(text) {
  const value = String(text || '')
  if (!value) return false
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value)
      return true
    }
  } catch (error) {
    // 某些内置浏览器会拒绝剪贴板权限，继续走 execCommand 兜底
  }
  return fallbackCopy(value)
}