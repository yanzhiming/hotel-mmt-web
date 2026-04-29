import { useUserStore } from '@/store/user'

export const permissionDirective = {
  mounted(el, binding) {
    const { value } = binding
    if (!value) return

    const userStore = useUserStore()
    const permissions = userStore.permissions

    if (value instanceof Array) {
      const hasPermission = value.some(key => permissions.includes(key))
      if (!hasPermission && el.parentNode) {
        el.parentNode.removeChild(el)
      }
    } else {
      if (!permissions.includes(value) && el.parentNode) {
        el.parentNode.removeChild(el)
      }
    }
  }
}
