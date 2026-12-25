import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

// Element Plus 按需引入：只打包页面真正用到的组件与样式，避免移动端首屏下载整包 CSS/JS。
import {
  ElDialog,
  ElDrawer,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElInput,
  ElPagination,
} from 'element-plus'
import 'element-plus/es/components/base/style/css'
import 'element-plus/es/components/dialog/style/css'
import 'element-plus/es/components/drawer/style/css'
import 'element-plus/es/components/dropdown/style/css'
import 'element-plus/es/components/dropdown-menu/style/css'
import 'element-plus/es/components/dropdown-item/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/pagination/style/css'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import '@/assets/styles/app.scss'

import axios from 'axios'
import AppIcon from '@/components/AppIcon.vue'

axios.defaults.withCredentials = true

const app = createApp(App)
app.component('AppIcon', AppIcon)
app.use(router)
;[ElDialog, ElDrawer, ElDropdown, ElDropdownMenu, ElDropdownItem, ElInput, ElPagination].forEach(
  (component) => {
    app.use(component)
  },
)
app.mount('#app')

// 仅在生产环境注册 Service Worker：缓存静态外壳，不缓存登录、接口与动态公开页。
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}