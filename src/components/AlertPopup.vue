<template>
  <el-dialog
    v-model="visible"
    title="消息提醒"
    width="420px"
    align-center
    :close-on-click-modal="false"
    :append-to-body="true"
  >
    <div class="alert-list" v-if="alerts.length > 0">
      <div
        v-for="item in alerts"
        :key="item.id"
        class="alert-item"
        @click="handleAlertClick(item)"
      >
        <div class="alert-title">{{ item.title }}</div>
        <div class="alert-content" v-if="item.content">{{ item.content }}</div>
        <div class="alert-time">{{ formatTime(item.create_time) }}</div>
      </div>
    </div>
    <div class="alert-empty" v-else>暂无提醒</div>

    <template #footer>
      <el-button @click="handleDismissAll">全部标为已读</el-button>
      <el-button type="primary" @click="handleGoCenter">查看全部</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { getPendingAlerts, markAllRead, markRead } from '@/api/notification'

const router = useRouter()
const visible = ref(false)
const alerts = ref([])
let shown = false
let checkTimer = null

const formatTime = (time) => {
  if (!time) return ''
  const d = new Date(time)
  const now = new Date()
  const diff = now - d
  if (diff < 60 * 1000) return '刚刚'
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)}分钟前`
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  }
  return d.toLocaleDateString('zh-CN')
}

const fetchAlerts = async () => {
  try {
    const res = await getPendingAlerts()
    const list = res.data?.list || []
    if (list.length > 0 && !shown) {
      alerts.value = list
      visible.value = true
      shown = true
    } else if (list.length > 0 && !visible.value && !shown) {
      alerts.value = list
      visible.value = true
      shown = true
    }
  } catch { /* ignore */ }
}

const openUrl = (url) => {
  if (/^https?:\/\//i.test(url)) {
    window.open(url, '_blank')
  } else {
    router.push(url)
  }
}

const handleAlertClick = async (item) => {
  await markRead(item.id).catch(() => {})
  visible.value = false
  if (item.jump_url) {
    openUrl(item.jump_url)
  }
}

const handleDismissAll = async () => {
  await markAllRead().catch(() => {})
  alerts.value = []
  visible.value = false
}

const handleGoCenter = () => {
  visible.value = false
  router.push('/notification')
}

onMounted(() => {
  setTimeout(fetchAlerts, 1000)
  checkTimer = setInterval(() => {
    if (!visible.value) {
      shown = false
      fetchAlerts()
    }
  }, 60000)
})

onUnmounted(() => {
  if (checkTimer) clearInterval(checkTimer)
})
</script>

<style scoped>
.alert-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 320px;
  overflow-y: auto;
}

.alert-item {
  padding: 12px;
  border-radius: 6px;
  background: #f5f7fa;
  border-left: 3px solid #e6a23c;
  cursor: pointer;
  transition: background 0.15s;
}

.alert-item:hover {
  background: #fdf6ec;
}

.alert-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
}

.alert-content {
  font-size: 13px;
  color: #606266;
  line-height: 1.5;
  margin-bottom: 4px;
}

.alert-time {
  font-size: 12px;
  color: #c0c4cc;
}

.alert-empty {
  text-align: center;
  padding: 30px 0;
  color: #c0c4cc;
}
</style>
