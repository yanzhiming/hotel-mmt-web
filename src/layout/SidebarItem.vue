<template>
  <template v-if="!item.meta?.hidden">
    <!-- 只有一个子菜单时直接显示 -->
    <template v-if="hasOneShowingChild(item)">
      <el-menu-item :index="onlyChild.path">
        <el-icon v-if="onlyChild.meta?.icon">
          <component :is="onlyChild.meta.icon" />
        </el-icon>
        <template #title>{{ onlyChild.meta?.title }}</template>
      </el-menu-item>
    </template>
    <!-- 有多个子菜单时显示子菜单 -->
    <el-sub-menu v-else :index="basePath">
      <template #title>
        <el-icon v-if="item.meta?.icon">
          <component :is="item.meta.icon" />
        </el-icon>
        <span>{{ item.meta?.title }}</span>
      </template>
      <sidebar-item
        v-for="child in visibleChildren"
        :key="child.path"
        :item="child"
        :base-path="child.path"
      />
    </el-sub-menu>
  </template>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  item: { type: Object, required: true },
  basePath: { type: String, default: '' }
})

const onlyChild = ref({})

const visibleChildren = computed(() => {
  return (props.item.children || []).filter(c => !c.meta?.hidden)
})

function hasOneShowingChild(item) {
  const children = (item.children || []).filter(c => !c.meta?.hidden)
  if (children.length === 1) {
    onlyChild.value = children[0]
    return true
  }
  if (children.length === 0) {
    onlyChild.value = { ...item, path: props.basePath }
    return true
  }
  return false
}
</script>

<style scoped>
/* 移动端触摸优化 */
@media (max-width: 768px) {
  :deep(.el-menu-item),
  :deep(.el-sub-menu__title) {
    height: 52px !important;
    line-height: 52px !important;
    font-size: 15px !important;
    padding-left: 12px !important;
    padding-right: 12px !important;
  }

  :deep(.el-menu-item .el-icon),
  :deep(.el-sub-menu__title .el-icon) {
    font-size: 20px !important;
    margin-right: 12px;
  }

  /* 子菜单项优化 */
  :deep(.el-menu--inline .el-menu-item) {
    height: 46px !important;
    line-height: 46px !important;
    font-size: 14px !important;
    padding-left: 48px !important;
  }

  :deep(.el-menu--inline .el-menu-item .el-icon) {
    font-size: 18px !important;
  }
}
</style>
