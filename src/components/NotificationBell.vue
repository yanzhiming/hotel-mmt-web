<template>
  <div class="notification-bell">
    <el-popover
      placement="bottom-end"
      :width="isMobile ? 300 : 360"
      trigger="click"
      v-model:visible="popoverVisible"
      :teleported="false"
      :transition="'el-zoom-in-top'"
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
            <div class="pop-time">{{ formatTime(item.create_time) }}</div>
          </div>
        </div>
      </div>
      <div class="popover-empty" v-else>
        暂无消息
      </div>
    </el-popover>

    <el-dialog v-model="showDetail" title="消息详情" :width="isMobile ? '90vw' : '600px'" align-center destroy-on-close class="bell-detail-dialog">
      <div class="detail-content" v-if="detailItem">
        <div class="detail-tags">
          <el-tag v-if="detailItem.notify_mode === 'alert'" size="small" type="warning">提醒通知</el-tag>
        </div>
        <h3 class="detail-title">{{ detailItem.title }}</h3>
        <div class="detail-body typo" v-html="parseMarkdown(detailItem.content)"></div>
        <div class="detail-time">{{ formatTime(detailItem.create_time) }}</div>
      </div>
      <template #footer>
        <el-button v-if="detailItem?.jump_url" type="primary" @click="handleDetailJump">前往查看</el-button>
        <el-button @click="showDetail = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { Bell } from '@element-plus/icons-vue'
import { getNotificationList, getUnreadCount, markAllRead, markRead } from '@/api/notification'
import { marked } from 'marked'
import DOMPurify from 'dompurify'

const router = useRouter()
const popoverVisible = ref(false)
const unreadCount = ref(0)
const popoverList = ref([])
const showDetail = ref(false)
const detailItem = ref(null)
const isMobile = ref(false)

const onResize = () => { isMobile.value = window.innerWidth <= 768 }

let refreshTimer = null

marked.use({
  renderer: {
    link({ href, title, text }) {
      const titleAttr = title ? ` title="${title}"` : ''
      return `<a href="${href}" target="_blank" rel="noopener noreferrer"${titleAttr}>${text}</a>`
    }
  }
})

const parseMarkdown = (content) => {
  if (!content) return ''
  return DOMPurify.sanitize(marked(content), { ADD_ATTR: ['target', 'rel'] })
}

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
    const res = await getNotificationList({ page: 1, pageSize: 10, tab: 'unread' })
    const unreadList = res.data?.list || []
    const seen = new Set(unreadList.map(i => i.id))
    let allList = [...unreadList]
    if (unreadList.length < 10) {
      const restRes = await getNotificationList({ page: 1, pageSize: 10, tab: 'all' })
      const rest = (restRes.data?.list || []).filter(i => !seen.has(i.id))
      allList = [...unreadList, ...rest]
    }
    popoverList.value = allList.slice(0, 10)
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
    item.is_read = 1
    unreadCount.value = Math.max(0, unreadCount.value - 1)
  }
  popoverVisible.value = false
  detailItem.value = item
  showDetail.value = true
}

const handleDetailJump = () => {
  if (detailItem.value?.jump_url) {
    openUrl(detailItem.value.jump_url)
  }
  showDetail.value = false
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
  onResize()
  window.addEventListener('resize', onResize)
  fetchUnreadCount()
  fetchPopList()
  refreshTimer = setInterval(() => {
    fetchUnreadCount()
  }, 30000)
})

onUnmounted(() => {
  if (refreshTimer) clearInterval(refreshTimer)
  window.removeEventListener('resize', onResize)
})
</script>

<style scoped>
.notification-bell {
  display: flex;
  align-items: center;
}

.notification-bell :deep(.el-popper) {
  transition: opacity 0.2s, transform 0.2s !important;
  animation-duration: 0.2s !important;
}

.notification-bell :deep(.el-zoom-in-top-enter-active),
.notification-bell :deep(.el-zoom-in-top-leave-active) {
  transition: opacity 0.2s ease, transform 0.2s ease !important;
}

.notification-bell :deep(.el-zoom-in-top-enter-from),
.notification-bell :deep(.el-zoom-in-top-leave-to) {
  opacity: 0 !important;
  transform: translateY(-8px) scaleY(0.96) !important;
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

.detail-content {
  padding: 8px 4px;
  max-height: 50vh;
  overflow-y: auto;
}

.detail-tags {
  margin-bottom: 10px;
}

.detail-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 10px 0;
}

.detail-body {
  font-size: 14px;
  color: #606266;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-word;
  margin-bottom: 14px;
}

.detail-time {
  font-size: 12px;
  color: #c0c4cc;
}

@media (max-width: 768px) {
  .bell-detail-dialog :deep(.el-dialog) {
    max-width: 96vw;
  }

  .bell-btn {
    font-size: 18px;
    padding: 4px;
  }

  .popover-item {
    padding: 10px 6px;
  }

  .pop-title {
    font-size: 12px;
  }

  .pop-time {
    font-size: 10px;
  }
}
</style>
