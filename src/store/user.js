import { defineStore } from 'pinia'
import { login as loginApi, logout as logoutApi, getUserInfo as getUserInfoApi } from '@/api/auth'
import { getSetting } from '@/api/setting'
import { getToken, setToken, removeToken } from '@/utils/auth'
import { usePermissionStore } from './permission'

let tiandituLoaded = false

const loadTiandituScript = (tk) => {
  if (tiandituLoaded || window.T) {
    tiandituLoaded = true
    return Promise.resolve()
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `https://api.tianditu.gov.cn/api?v=4.0&tk=${tk}`
    script.onerror = () => reject(new Error('天地图API加载失败'))
    script.onload = () => {
      if (window.T) {
        tiandituLoaded = true
        resolve()
      }
    }
    document.head.appendChild(script)
  })
}

export const useUserStore = defineStore('user', {
  state: () => ({
    token: getToken() || '',
    userInfo: {},
    roles: [],
    permissions: []
  }),
  actions: {
    async login(loginForm) {
      const res = await loginApi(loginForm)
      this.token = res.data.token
      setToken(res.data.token)
      return res
    },
    async getUserInfo() {
      const res = await getUserInfoApi()
      const { user, roles, menus, permissions } = res.data
      this.userInfo = user
      this.roles = roles
      this.permissions = permissions

      const permissionStore = usePermissionStore()
      permissionStore.generateRoutes(menus)

      getSetting('tianditu_token').then(settingRes => {
        if (settingRes.data?.setting_value) {
          loadTiandituScript(settingRes.data.setting_value).catch(err => {
            console.error('天地图加载失败:', err.message)
          })
        }
      }).catch(() => {})

      return res.data
    },
    async logout() {
      try {
        await logoutApi()
      } catch (e) {
        // ignore
      }
      this.token = ''
      this.userInfo = {}
      this.roles = []
      this.permissions = []
      removeToken()
      const permissionStore = usePermissionStore()
      permissionStore.resetRoutes()
    },
    hasPermission(key) {
      return this.permissions.includes(key)
    }
  }
})
