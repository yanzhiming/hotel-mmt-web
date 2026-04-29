import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import VueTianditu from 'vue-tianditu'
import { getSetting } from './api/setting'

import App from './App.vue'
import pinia from './store'
import router from './router'
import { permissionDirective } from './directive/permission'
import './styles/index.css'

const app = createApp(App)

// 注册所有 Element Plus 图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

// 从后端获取天地图 token
let tiandituToken = ''
getSetting('tianditu_token').then(res => {
  if (res.data && res.data.setting_value) {
    tiandituToken = res.data.setting_value
  }
}).finally(() => {
  app.use(pinia)
  app.use(router)
  app.use(ElementPlus, { locale: zhCn })
  app.use(VueTianditu, {
    v: "4.0", // 目前只支持4.0版本
    tk: tiandituToken
  })
  app.directive('permission', permissionDirective)
  app.mount('#app')
})
