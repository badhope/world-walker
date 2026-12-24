import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import '@/assets/styles/app.scss'

import axios from 'axios'
import AppIcon from '@/components/AppIcon.vue'

axios.defaults.withCredentials = true

const app = createApp(App)
app.component('AppIcon', AppIcon)
app.use(router)
app.use(ElementPlus)
app.mount('#app')