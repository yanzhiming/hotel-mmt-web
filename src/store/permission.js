import { defineStore } from 'pinia'

const modules = import.meta.glob('../views/**/*.vue')

const Layout = () => import('@/layout/index.vue')

export const usePermissionStore = defineStore('permission', {
  state: () => ({
    routes: [],
    addedRoutes: []
  }),
  actions: {
    generateRoutes(menus) {
      const dynamicRoutes = convertMenusToRoutes(menus)
      // 404 兜底路由放最后
      dynamicRoutes.push({
        path: '/:pathMatch(.*)*',
        name: 'NotFound',
        redirect: '/404'
      })
      this.addedRoutes = dynamicRoutes
      return dynamicRoutes
    },
    resetRoutes() {
      this.routes = []
      this.addedRoutes = []
    }
  }
})

function convertMenusToRoutes(menus) {
  const routes = []
  for (const menu of menus) {
    const route = {}

    if (menu.type === 'directory') {
      route.path = menu.path.startsWith('/') ? menu.path : `/${menu.path}`
      route.name = `dir_${menu.id}`
      route.component = Layout
      route.meta = { title: menu.name, icon: menu.icon, hidden: menu.visible === 0 }
      route.redirect = 'noRedirect'

      if (menu.children && menu.children.length > 0) {
        route.children = convertChildRoutes(menu.children, route.path)
      }
    } else if (menu.type === 'menu') {
      // 顶级菜单（没有目录包裹）
      const isHidden = menu.visible === 0
      route.path = menu.path.startsWith('/') ? menu.path : `/${menu.path}`
      route.component = Layout
      route.name = `layout_${menu.id}`
      route.meta = { title: menu.name, icon: menu.icon, hidden: isHidden }
      route.children = [{
        path: '',
        name: `menu_${menu.id}`,
        component: resolveComponent(menu.component),
        meta: { title: menu.name, icon: menu.icon, hidden: isHidden }
      }]
    }

    if (route.path) {
      routes.push(route)
    }
  }
  return routes
}

function convertChildRoutes(menus, parentPath = '') {
  const routes = []
  for (const menu of menus) {
    if (menu.type !== 'menu') continue

    // 拼接父路径和子路径
    let fullPath = menu.path
    if (parentPath) {
      fullPath = `${parentPath}/${menu.path}`
    }

    const route = {
      path: menu.path,
      name: `menu_${menu.id}`,
      component: resolveComponent(menu.component),
      meta: {
        title: menu.name,
        icon: menu.icon,
        permission: menu.permission_key,
        hidden: menu.visible === 0
      }
    }

    if (menu.children && menu.children.length > 0) {
      const childMenus = menu.children.filter(c => c.type === 'menu')
      if (childMenus.length > 0) {
        route.children = convertChildRoutes(childMenus, fullPath)
      }
    }

    routes.push(route)
  }
  return routes
}

function resolveComponent(componentPath) {
  if (!componentPath) return () => import('@/views/dashboard/index.vue')
  const key = `../views/${componentPath}.vue`
  if (modules[key]) {
    return modules[key]
  }
  console.warn(`Component not found: ${key}`)
  return () => import('@/views/dashboard/index.vue')
}
