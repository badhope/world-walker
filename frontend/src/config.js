// 生产环境走同域反向代理时留空即可（/api、/oauth 由 Caddy/Nginx 转发到后端）
// 本地前后端分离开发时在 .env.development 里设置 VITE_API_SERVER=http://localhost:3050
const apiServer = import.meta.env.VITE_API_SERVER || ''

export const siteConfig = {
  name: import.meta.env.VITE_SITE_NAME || 'StarBridge',
  repoUrl: import.meta.env.VITE_REPO_URL || '',
  giteeEnabled: import.meta.env.VITE_GITEE_ENABLED === 'true',
  version: '0.0.4',
}

export function goStarBridge() {
  if (siteConfig.repoUrl) {
    window.open(siteConfig.repoUrl, '_blank', 'noopener,noreferrer')
  }
}

export default apiServer