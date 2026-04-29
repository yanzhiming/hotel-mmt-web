<template>
  <div class="sidebar-wrap">
    <el-scrollbar class="sidebar-scroll">
      <el-menu
        :default-active="activeMenu"
        background-color="#304156"
        text-color="#bfcbd9"
        active-text-color="#409eff"
        :unique-opened="true"
        router
        @select="handleSelect"
      >
        <sidebar-item
          v-for="route in menuRoutes"
          :key="route.path"
          :item="route"
          :base-path="route.path"
        />
      </el-menu>
    </el-scrollbar>
    <div class="sidebar-bottom">
      <div class="sidebar-copyright">
        <p v-show="!collapse">邮箱: <a href="mailto:yan@zhiming.xyz" style="color: #409eff; text-decoration: none;">yan@zhiming.xyz</a></p>
        <p v-show="!collapse">皖ICP备2023011518号-4</p>
        <p v-show="!collapse">© 2026 MMT. All rights reserved.</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SidebarItem from './SidebarItem.vue'

const props = defineProps({
  collapse: Boolean
})

const emit = defineEmits(['menu-select'])

const route = useRoute()
const router = useRouter()

const activeMenu = computed(() => route.path)

const handleSelect = (index) => {
  emit('menu-select', index)
}

const menuRoutes = computed(() => {
  return router.getRoutes()
    .filter(r => r.meta && !r.meta.hidden && r.children?.length)
    .map(r => {
      const parent = {
        path: r.path,
        meta: r.meta,
        children: r.children
          ?.filter(c => !c.meta?.hidden)
          .map(c => ({
            path: c.path ? (r.path + '/' + c.path).replace(/\/+/g, '/') : r.path,
            meta: c.meta,
            children: c.children
          }))
      }
      return parent
    })
    .filter(r => {
      // 过滤掉没有可见子路由的
      if (!r.children || r.children.length === 0) return false
      return true
    })
})
</script>

<style scoped>
.sidebar-wrap {
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow: hidden;
}
.sidebar-scroll {
  flex: 1;
  overflow: hidden;
}
.sidebar-bottom {
  border-top: 1px solid #3d5166;
}
.sidebar-copyright {
  padding: 12px 16px;
  text-align: center;
  font-size: 11px;
  color: #6b8299;
  letter-spacing: 0.3px;
}
.sidebar-copyright p {
  margin: 3px 0;
}

/* ── 菜单容器 ── */
:deep(.el-menu) {
  border-right: none;
  padding: 8px 0;
}

/* ── 一级菜单项 ── */
:deep(.el-menu-item) {
  height: 42px;
  line-height: 42px;
  margin: 2px 10px;
  border-radius: 6px;
  font-size: 13px;
  color: #bfcbd9;
  transition: all 0.2s;
  padding-left: 16px !important;
}

:deep(.el-menu-item:hover) {
  background-color: #3d5166 !important;
  color: #bfcbd9 !important;
}

:deep(.el-menu-item.is-active) {
  background: #409eff !important;
  color: #fff !important;
}

/* ── 一级分组标题 ── */
:deep(.el-sub-menu__title) {
  height: 42px;
  line-height: 42px;
  margin: 2px 10px;
  border-radius: 6px;
  font-size: 13px;
  color: #bfcbd9;
  transition: all 0.2s;
  padding-left: 16px !important;
}

:deep(.el-sub-menu__title:hover) {
  background-color: #3d5166 !important;
  color: #bfcbd9 !important;
}

:deep(.el-sub-menu.is-active > .el-sub-menu__title) {
  color: #409eff !important;
}

/* ── 展开/收起箭头 ── */
:deep(.el-sub-menu__icon-arrow) {
  font-size: 12px !important;
  color: #bfcbd9;
  transition: transform 0.3s;
}
:deep(.el-sub-menu.is-opened > .el-sub-menu__title .el-sub-menu__icon-arrow) {
  transform: rotate(90deg);
}
:deep(.el-sub-menu__title:hover .el-sub-menu__icon-arrow) {
  color: #bfcbd9;
}

/* ── 子菜单区域 ── */
:deep(.el-menu--inline) {
  margin: 0 8px 4px;
}

/* ── 子菜单项 ── */
:deep(.el-menu--inline .el-menu-item) {
  height: 38px;
  line-height: 38px;
  margin: 1px 6px;
  padding-left: 40px !important;
  font-size: 12.5px;
  color: #bfcbd9;
  border-radius: 4px;
}

:deep(.el-menu--inline .el-menu-item:hover) {
  background-color: #3d5166 !important;
  color: #bfcbd9 !important;
}

:deep(.el-menu--inline .el-menu-item.is-active) {
  background: #409eff !important;
  color: #fff !important;
}

/* ── 图标 ── */
:deep(.el-menu-item .el-icon),
:deep(.el-sub-menu__title .el-icon) {
  font-size: 15px;
  margin-right: 8px;
  vertical-align: middle;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
}

/* ── 滚动条 ── */
:deep(.el-scrollbar__bar.is-vertical) {
  width: 4px;
}
:deep(.el-scrollbar__thumb) {
  background-color: #4a6278;
  border-radius: 4px;
}

/* ── 移动端 ── */
@media (max-width: 768px) {
  :deep(.el-menu-item),
  :deep(.el-sub-menu__title) {
    height: 48px !important;
    line-height: 48px !important;
    font-size: 14px !important;
    padding-left: 20px !important;
  }
  :deep(.el-menu-item .el-icon),
  :deep(.el-sub-menu__title .el-icon) {
    font-size: 18px !important;
    width: 22px !important;
    height: 22px !important;
  }
  :deep(.el-menu--inline .el-menu-item) {
    height: 44px !important;
    line-height: 44px !important;
    padding-left: 52px !important;
  }
}

/* ── 折叠状态悬浮菜单 ── */
:deep(.el-popper.is-light) {
  background: #304156 !important;
  border: none;
}
:deep(.el-popper.is-light .el-menu) {
  background: #304156;
}
:deep(.el-popper.is-light .el-menu-item),
:deep(.el-popper.is-light .el-sub-menu__title) {
  height: 42px;
  line-height: 42px;
  margin: 2px 10px;
  border-radius: 6px;
  font-size: 13px;
  color: #bfcbd9;
  padding-left: 16px !important;
}
:deep(.el-popper.is-light .el-menu-item .el-icon),
:deep(.el-popper.is-light .el-sub-menu__title .el-icon) {
  font-size: 15px;
  margin-right: 8px;
  vertical-align: middle;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
}
:deep(.el-popper.is-light .el-menu-item:hover),
:deep(.el-popper.is-light .el-sub-menu__title:hover) {
  background-color: #3d5166 !important;
  color: #bfcbd9 !important;
}
:deep(.el-popper.is-light .el-menu-item.is-active) {
  background: #409eff !important;
  color: #fff !important;
}
:deep(.el-popper.is-light .el-menu--inline) {
  margin: 0 8px 4px;
}
:deep(.el-popper.is-light .el-menu--inline .el-menu-item) {
  height: 38px;
  line-height: 38px;
  margin: 1px 6px;
  padding-left: 40px !important;
  font-size: 12.5px;
  color: #bfcbd9;
  border-radius: 4px;
}
:deep(.el-popper.is-light .el-menu--inline .el-menu-item:hover) {
  background-color: #3d5166 !important;
  color: #bfcbd9 !important;
}
:deep(.el-popper.is-light .el-menu--inline .el-menu-item.is-active) {
  background: #409eff !important;
  color: #fff !important;
}
</style>