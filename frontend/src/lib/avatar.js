const AVATAR_HOSTS = new Set([
  'avatars.githubusercontent.com',
  'portrait.gitee.com',
])

/**
 * 把 GitHub / Gitee 官方头像地址换成本站代理地址，国内访问更稳；
 * 不在白名单内的地址直接返回空字符串，由界面回退到首字母头像。
 */
export function avatarUrl(raw) {
  const value = String(raw || '').trim()
  if (!value) return ''
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || !AVATAR_HOSTS.has(url.hostname)) return ''
    return `/api/avatar?src=${encodeURIComponent(value)}`
  } catch {
    return ''
  }
}

export default avatarUrl
