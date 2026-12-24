/**
 * 分享链接、复制与系统分享的通用封装。
 * 项目分享使用哈希查询参数，移动端路由守卫会把 query 带到 /mobile。
 */

export function getSiteShareUrl() {
  if (typeof window === 'undefined') return 'https://starbridge.badhope.top/'
  return window.location.origin + '/'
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
  const type = card?.type && card.type !== 'GitHub' ? '&type=' + encodeURIComponent(card.type) : ''
  return `${origin}/#/?card=${encodeURIComponent(card?.id ?? '')}${type}`
}

export function getSiteShareMeta() {
  const url = getSiteShareUrl()
  return {
    isSite: true,
    kicker: 'INVITE FRIENDS',
    title: '邀请朋友来星桥',
    desc:
      '把 StarBridge 分享给做开源的朋友：你帮别人点亮 Star，对方也会回到提醒里帮你点一次。',
    mark: 'S',
    name: 'StarBridge · 星桥',
    sub: '星点成桥，让认真做的开源项目被看见',
    url,
    shareText: 'StarBridge 星桥：开源项目互助社区，你帮我点 Star，我回帮你点。',
  }
}

export function getCardShareMeta(card) {
  const name = getRepoFullName(card?.title)
  const type = card?.type || 'GitHub'
  return {
    isSite: false,
    kicker: 'SHARE PROJECT',
    title: '把这个项目递给朋友',
    desc:
      '朋友打开链接、登录 GitHub 就能帮点 Star；等你帮过对方时，也会出现在对方的回赞提醒里。',
    mark: (type === 'Gitee' ? 'G' : 'GitHub').slice(0, 1),
    name,
    sub: card?.context || `${type} 开源项目 · 来星桥互相点亮`,
    url: getCardShareUrl(card),
    shareText: `我在 StarBridge 星桥分享了「${name}」，帮我点个 Star 吧，你发项目我也会回你。`,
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