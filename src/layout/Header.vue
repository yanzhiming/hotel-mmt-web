<template>
  <div class="header-container">
    <div class="header-left">
      <el-icon class="collapse-btn" @click="$emit('toggleCollapse')" :size="20">
        <component :is="collapse ? 'Expand' : 'Fold'" />
      </el-icon>
      <div class="page-title">{{ currentPageTitle }}</div>
      <el-breadcrumb separator="/">
        <el-breadcrumb-item v-for="item in breadcrumbs" :key="item.path">
          {{ item.meta?.title || item.name }}
        </el-breadcrumb-item>
      </el-breadcrumb>
    </div>
    <div class="header-right">
      <NotificationBell />
      <el-dropdown trigger="click" @command="handleCommand">
        <span class="user-info">
          <span class="username">{{ userStore.userInfo.nickname || userStore.userInfo.username || 'Admin' }}</span>
          <el-icon><ArrowDown /></el-icon>
        </span>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="profile">个人中心</el-dropdown-item>
            <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { ElMessageBox } from 'element-plus'
import { resetRouter } from '@/router'
import NotificationBell from '@/components/NotificationBell.vue'

defineProps({
  collapse: Boolean
})
defineEmits(['toggleCollapse'])

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const breadcrumbs = computed(() => {
  return route.matched.filter(item => item.meta?.title)
})

const currentPageTitle = computed(() => {
  const matched = route.matched
  if (matched.length) {
    return matched[matched.length - 1].meta?.title || '酒店经理管理工具'
  }
  return '酒店经理管理工具'
})

const handleCommand = async (command) => {
  if (command === 'profile') {
    router.push('/profile')
  } else if (command === 'logout') {
    try {
      await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
        type: 'warning',
        confirmButtonText: '确定',
        cancelButtonText: '取消'
      })
      resetRouter()
      await userStore.logout()
      router.push('/login')
    } catch {
      // cancelled
    }
  }
}
</script>

<style scoped>
.header-container {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}
.collapse-btn {
  display: none;
  cursor: pointer;
  color: #333;
}
.collapse-btn:hover {
  color: #409eff;
}
.page-title {
  font-size: 16px;
  font-weight: 500;
  color: #333;
  display: none;
}
.header-right {
  display: flex;
  align-items: center;
}
.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  color: #333;
}
.username {
  font-size: 14px;
}

@media (max-width: 768px) {
  .collapse-btn {
    display: block;
  }
  .header-left {
    gap: 8px;
  }
  .header-left :deep(.el-breadcrumb) {
    display: none;
  }
  .page-title {
    display: block;
    margin-left: 4px;
    font-size: 14px;
  }
  .user-info {
    gap: 4px;
  }
  .username {
    font-size: 13px;
  }
  /* .username {
    display: none;
  } */
}
</style>
