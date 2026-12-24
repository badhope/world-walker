import { goStarBridge } from '@/config.js'

export { goStarBridge }

/**
 * 跳转到指定页面
 */
export function goUrl(url) {
  window.open(url, '_blank', 'noopener,noreferrer')
}