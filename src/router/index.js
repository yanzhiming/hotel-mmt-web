import { createRouter, createWebHashHistory } from 'vue-router'
import NProgress from 'nprogress'
import { getToken } from '@/utils/auth'
import { useUserStore } from '@/store/user'
import { usePermissionStore } from '@/store/permission'

const Layout = () => import('@/layout/index.vue')

// 静态路由
const constantRoutes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/index.vue'),
    meta: { title: '登录' }
  },
  {
    path: '/404',
    name: 'Page404',
    component: () => import('@/views/404.vue'),
    meta: { title: '404' }
  },
  {
    path: '/',
    component: Layout,
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '首页', icon: 'HomeFilled', affix: true }
      }
    ]
  },
  {
    path: '/profile',
    component: Layout,
    children: [
      {
        path: '',
        name: 'Profile',
        component: () => import('@/views/profile/index.vue'),
        meta: { title: '个人中心', hidden: true }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes: constantRoutes
})

const whiteList = ['/login', '/404']
let hasAddedRoutes = false

router.beforeEach(async (to, from, next) => {
  NProgress.start()
  document.title = to.meta.title ? `${to.meta.title} - 酒店经理管理工具` : '酒店经理管理工具'

  const token = getToken()

  if (to.path === '/login') {
    if (token) {
      next({ path: '/' })
    } else {
      next()
    }
    return
  }

  if (!token) {
    if (whiteList.includes(to.path)) {
      next()
    } else {
      next(`/login?redirect=${to.path}`)
    }
    return
  }

  if (!hasAddedRoutes) {
    try {
      const userStore = useUserStore()
      await userStore.getUserInfo()

      const permissionStore = usePermissionStore()
      const dynamicRoutes = permissionStore.addedRoutes

      // 移除临时通配符路由
      if (router.hasRoute('TempNotFound')) {
        router.removeRoute('TempNotFound')
      }

      dynamicRoutes.forEach(route => {
        router.addRoute(route)
      })

      hasAddedRoutes = true
      next({ ...to, replace: true })
    } catch (error) {
      console.error('Get user info failed:', error)
      const userStore = useUserStore()
      await userStore.logout()
      next(`/login?redirect=${to.path}`)
    }
    return
  }

  next()
})

router.afterEach(() => {
  NProgress.done()
})

export function resetRouter() {
  hasAddedRoutes = false
  const permissionStore = usePermissionStore()
  permissionStore.addedRoutes.forEach(route => {
    if (route.name && router.hasRoute(route.name)) {
      router.removeRoute(route.name)
    }
  })
}

export { constantRoutes }
export default router
