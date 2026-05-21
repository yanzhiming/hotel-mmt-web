import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import VueTianditu from 'vue-tianditu'

import App from './App.vue'
import pinia from './store'
import router from './router'
import { permissionDirective } from './directive/permission'
import './styles/index.css'
import './styles/markdown.css'

const app = createApp(App)

for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

app.use(pinia)
app.use(router)
app.use(ElementPlus, { locale: zhCn })
app.use(VueTianditu, { v: '4.0', tk: '' })
app.directive('permission', permissionDirective)
app.mount('#app')
