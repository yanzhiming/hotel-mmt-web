<template>
  <el-watermark :font="font" :content="watermarkContent" :z-index="9999">
    <el-container class="layout-container">
      <!-- 移动端遮罩 -->
      <div v-if="isMobile && drawerVisible" class="drawer-mask" @click="closeDrawer" />
      <el-aside
        :width="isCollapse ? '64px' : '210px'"
        class="layout-aside"
        :class="{ 'drawer-open': isMobile && drawerVisible }"
      >
        <div class="logo-wrap" @click="router.push('/')" title="返回首页">
          <img src="/images/logo.webp" alt="酒店经理管理工具" class="logo-img" />
        </div>
        <Sidebar :collapse="isCollapse" @menu-select="handleMenuSelect" />
      </el-aside>
      <el-container class="layout-main">
        <el-header class="layout-header">
          <Header :collapse="isCollapse" @toggle-collapse="toggleCollapse" />
        </el-header>
        <el-main class="layout-content">
          <router-view v-slot="{ Component }">
            <transition name="fade" mode="out-in">
              <component :is="Component" />
            </transition>
          </router-view>
        </el-main>
      </el-container>
    </el-container>
  </el-watermark>
  <AlertPopup />
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, reactive, computed, provide } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Sidebar from './Sidebar.vue'
import Header from './Header.vue'
import AlertPopup from '@/components/AlertPopup.vue'
import { useUserStore } from '@/store/user'

const font = reactive({
  color: 'rgba(0, 0, 0, .15)',
  fontSize: 14
})

const userStore = useUserStore()
const watermarkContent = computed(() => {
  const nickname = userStore.userInfo.nickname || ''
  const username = userStore.userInfo.username || '未登录'
  return nickname ? `${nickname} (${username})` : username
})

const router = useRouter()
const route = useRoute()
// 从本地存储读取状态，如果没有则默认为false
const isCollapse = ref(JSON.parse(localStorage.getItem('sidebarCollapse') || 'false'))
const isMobile = ref(false)
const drawerVisible = ref(false)

// 提供侧边栏状态给子组件
provide('drawerVisible', drawerVisible)

const checkMobile = () => {
  const mobile = window.innerWidth <= 768
  if (mobile !== isMobile.value) {
    isMobile.value = mobile
    if (mobile) {
      isCollapse.value = false
      drawerVisible.value = false
    }
  }
}

let resizeTimer = null
const onResize = () => {
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeTimer = setTimeout(checkMobile, 100)
}

const toggleCollapse = () => {
  if (isMobile.value) {
    drawerVisible.value = !drawerVisible.value
  } else {
    isCollapse.value = !isCollapse.value
  }
}

const closeDrawer = () => {
  drawerVisible.value = false
}

const handleMenuSelect = () => {
  // 移动端点击菜单项后关闭 drawer
  if (isMobile.value) {
    drawerVisible.value = false
  }
}

// 路由切换时关闭移动端 drawer
watch(() => route.path, () => {
  if (isMobile.value) {
    drawerVisible.value = false
  }
})

// 监听isCollapse变化，保存到本地存储
watch(isCollapse, (newValue) => {
  localStorage.setItem('sidebarCollapse', JSON.stringify(newValue))
})

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', onResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', onResize)
  if (resizeTimer) clearTimeout(resizeTimer)
})
</script>

<style scoped>
.layout-container {
  height: 100vh;
}
.layout-aside {
  background: #304156;
  transition: width 0.3s;
  overflow-x: hidden;
  height: 100vh;
  display: flex;
  flex-direction: column;
}
.logo-wrap {
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #263445;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  cursor: pointer;
}
.logo-img {
  width: 60px;
  height: 40px;
  object-fit: contain;
  border-radius: 4px;
}
.logo-text-mini {
  font-size: 22px;
}
.layout-header {
  background: #fff;
  border-bottom: 1px solid #eee;
  padding: 0 16px;
  height: 50px !important;
  display: flex;
  align-items: center;
}
.layout-content {
  background: #f0f2f5;
  padding: 0;
  overflow-y: auto;
  flex: 1;
  min-height: 0;
}

.layout-main {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 移动端 drawer */
.drawer-mask {
  display: none;
}

@media (max-width: 768px) {
  .layout-aside {
    position: fixed;
    z-index: 99999;
    top: 0;
    bottom: 0;
    left: 0;
    width: 100% !important;
    max-width: 100%;
    transform: translateX(-100%);
    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .layout-aside.drawer-open {
    transform: translateX(0);
  }
  .drawer-mask {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 1000;
    background: rgba(0, 0, 0, 0.5);
    backdrop-filter: blur(2px);
  }
  .layout-content {
    padding: 0;
  }
  .layout-header {
    padding: 0 12px;
  }
  /* Logo 区域移动端优化 */
  .logo-wrap {
    height: 50px;
  }
  .logo-img {
    width: 60px;
    height: 40px;
  }
  /* 移动端滚动条优化 */
  .sidebar-scroll :deep(.el-scrollbar__bar.is-vertical) {
    width: 6px;
  }
  .sidebar-scroll :deep(.el-scrollbar__thumb) {
    min-height: 40px;
  }
}
</style>
