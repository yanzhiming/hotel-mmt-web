<template>
  <div class="notification-bell">
    <el-popover
      placement="bottom-end"
      :width="360"
      trigger="click"
      v-model:visible="popoverVisible"
      @show="onPopoverShow"
    >
      <template #reference>
        <el-badge :value="unreadCount" :hidden="unreadCount === 0" :max="99" class="bell-badge">
          <el-button text class="bell-btn">
            <el-icon :size="20"><Bell /></el-icon>
          </el-button>
        </el-badge>
      </template>

      <div class="popover-header">
        <span class="popover-title">消息通知</span>
        <div class="popover-header-actions">
          <el-button v-if="popoverList.length > 0" text size="small" type="primary" @click="handleMarkAllPop">
            全部已读
          </el-button>
          <el-button text size="small" type="primary" @click="goToCenter">查看全部</el-button>
        </div>
      </div>

      <div class="popover-list" v-if="popoverList.length > 0">
        <div
          v-for="item in popoverList"
          :key="item.id"
          class="popover-item"
          :class="{ 'is-unread': item.is_read === 0 }"
          @click="handlePopItem(item)"
        >
          <div class="pop-dot" v-if="item.is_read === 0"></div>
          <div class="pop-body">
            <div class="pop-title">{{ item.title }}</div>
            <div class="pop-content">{{ item.content }}</div>
            <div class="pop-time">{{ formatTime(item.create_time) }}</div>
          </div>
        </div>
      </div>
      <div class="popover-empty" v-else>
        暂无消息
      </div>
    </el-popover>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { Bell } from '@element-plus/icons-vue'
import { getNotificationList, getUnreadCount, markAllRead, markRead } from '@/api/notification'

const router = useRouter()
const popoverVisible = ref(false)
const unreadCount = ref(0)
const popoverList = ref([])

let refreshTimer = null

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

const fetchUnreadCount = async () => {
  try {
    const res = await getUnreadCount()
    unreadCount.value = res.data?.count || 0
  } catch { /* ignore */ }
}

const fetchPopList = async () => {
  try {
    const res = await getNotificationList({ page: 1, pageSize: 5, tab: 'all' })
    popoverList.value = res.data?.list || []
  } catch {
    popoverList.value = []
  }
}

const onPopoverShow = () => {
  fetchPopList()
}

const openUrl = (url) => {
  if (/^https?:\/\//i.test(url)) {
    window.open(url, '_blank')
  } else {
    router.push(url)
  }
}

const handlePopItem = async (item) => {
  if (item.is_read === 0) {
    await markRead(item.id).catch(() => {})
    unreadCount.value = Math.max(0, unreadCount.value - 1)
  }
  popoverVisible.value = false
  if (item.jump_url) {
    openUrl(item.jump_url)
  } else {
    router.push('/notification')
  }
}

const handleMarkAllPop = async () => {
  await markAllRead().catch(() => {})
  popoverList.value = popoverList.value.map(item => ({ ...item, is_read: 1 }))
  unreadCount.value = 0
}

const goToCenter = () => {
  popoverVisible.value = false
  router.push('/notification')
}

onMounted(() => {
  fetchUnreadCount()
  refreshTimer = setInterval(fetchUnreadCount, 30000)
})

onUnmounted(() => {
  if (refreshTimer) clearInterval(refreshTimer)
})
</script>

<style scoped>
.notification-bell {
  display: flex;
  align-items: center;
}

.bell-badge {
  margin-right: 4px;
}

.bell-btn {
  padding: 6px;
  color: #606266;
  font-size: 20px;
}

.bell-btn:hover {
  color: #409EFF;
  background: rgba(64, 158, 255, 0.1);
}

.popover-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 10px;
  border-bottom: 1px solid #f0f0f0;
  margin-bottom: 8px;
}

.popover-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.popover-header-actions {
  display: flex;
  gap: 4px;
}

.popover-list {
  max-height: 320px;
  overflow-y: auto;
}

.popover-item {
  display: flex;
  align-items: flex-start;
  padding: 10px 8px;
  border-bottom: 1px solid #f5f5f5;
  cursor: pointer;
  gap: 8px;
  transition: background 0.15s;
}

.popover-item:hover {
  background: #fafafa;
}

.popover-item.is-unread {
  background: #f0f7ff;
}

.pop-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #409EFF;
  margin-top: 6px;
  flex-shrink: 0;
}

.pop-body {
  flex: 1;
  min-width: 0;
}

.pop-title {
  font-size: 13px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pop-content {
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-bottom: 2px;
}

.pop-time {
  font-size: 11px;
  color: #c0c4cc;
}

.popover-empty {
  text-align: center;
  padding: 30px 0;
  color: #c0c4cc;
  font-size: 13px;
}

@media (max-width: 768px) {
  .bell-btn {
    font-size: 18px;
    padding: 4px;
  }
}
</style>
