<template>
  <div class="app-container">
    <el-card shadow="never">
      <div class="page-header">
        <el-tabs v-model="activeTab" @tab-change="handleTabChange">
          <el-tab-pane label="全部消息" name="all" />
          <el-tab-pane label="未读消息" name="unread">
            <template #label>
              <el-badge :value="unreadCount" :hidden="unreadCount === 0" class="tab-badge">
                未读消息
              </el-badge>
            </template>
          </el-tab-pane>
          <el-tab-pane label="已读消息" name="read" />
        </el-tabs>
        <div class="header-actions">
          <el-button type="primary" size="small" v-permission="'operation:notification:send'" @click="showSendDialog = true" class="btn-action">
            <el-icon><Plus /></el-icon> 发布通知
          </el-button>
          <el-button text size="small" type="primary" @click="handleMarkAll" class="btn-action">全部标为已读</el-button>
          <el-button text size="small" type="danger" @click="handleClearAll" class="btn-action">清空所有消息</el-button>
          <el-dropdown trigger="click" class="btn-dropdown" @command="handleDropdownCommand">
            <el-button text size="small" type="primary">
              <el-icon><MoreFilled /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="send" v-permission="'operation:notification:send'">
                  <el-icon><Plus /></el-icon> 发布通知
                </el-dropdown-item>
                <el-dropdown-item command="markAll">
                  <el-icon><Select /></el-icon> 全部标为已读
                </el-dropdown-item>
                <el-dropdown-item command="clearAll" divided>
                  <el-icon><Delete /></el-icon> 清空所有消息
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>
    </el-card>

    <el-card shadow="never" class="list-card" v-loading="loading">
      <div v-if="list.length > 0" class="message-list">
        <div
          v-for="item in list"
          :key="item.id"
          class="message-item"
          :class="{ 'is-unread': item.is_read === 0 }"
          @click="handleItemClick(item)"
        >
          <div class="msg-dot" v-if="item.is_read === 0"></div>
          <div class="msg-body">
            <div class="msg-title">
              <span class="msg-title-text">{{ item.title }}</span>
              <el-tag v-if="item.notify_mode === 'alert'" size="small" type="warning">提醒</el-tag>
              <el-tag v-if="item.type" size="small" :type="typeTagMap[item.type] || 'info'">
                {{ typeLabelMap[item.type] || item.type }}
              </el-tag>
            </div>
            <div class="msg-time">{{ formatTime(item.create_time) }}</div>
          </div>
          <div class="msg-actions" @click.stop>
            <el-button v-if="item.is_read === 0" link size="small" type="primary" @click="handleRead(item.id)">
              标为已读
            </el-button>
            <el-button link size="small" type="danger" @click="handleDelete(item.id)">删除</el-button>
          </div>
        </div>
      </div>
      <el-empty v-else description="暂无消息" />

      <Pagination v-if="total > 0" v-model:page="queryParams.page" v-model:pageSize="queryParams.pageSize" :total="total" @change="fetchList" />
    </el-card>

    <el-dialog v-model="showSendDialog" title="发布通知" width="520px" align-center destroy-on-close>
      <el-form :model="sendForm" label-width="70px">
        <el-form-item label="推送范围">
          <el-radio-group v-model="sendForm.scope">
            <el-radio value="all">全员推送</el-radio>
            <el-radio value="single">指定用户</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="sendForm.scope === 'single'" label="用户ID">
          <el-input v-model="sendForm.userId" type="number" placeholder="输入接收用户ID" />
        </el-form-item>
        <el-form-item label="重要程度">
          <el-select v-model="sendForm.type" style="width: 100%">
            <el-option label="普通" value="normal" />
            <el-option label="重要" value="important" />
            <el-option label="紧急" value="urgent" />
          </el-select>
        </el-form-item>
        <el-form-item label="通知模式">
          <el-radio-group v-model="sendForm.notifyMode">
            <el-radio value="silent">静默通知</el-radio>
            <el-radio value="alert">提醒通知</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="消息标题">
          <el-input v-model="sendForm.title" placeholder="请输入消息标题" />
        </el-form-item>
        <el-form-item label="消息内容">
          <el-input v-model="sendForm.content" type="textarea" :rows="3" placeholder="请输入消息内容" />
        </el-form-item>
        <el-form-item label="跳转链接">
          <el-input v-model="sendForm.jumpUrl" placeholder="可选，如 /finance/reimbursement 或 https://..." />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showSendDialog = false">取消</el-button>
        <el-button type="primary" :loading="sendLoading" @click="handleSend">发送</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showDetailDialog" title="消息详情" width="640px" align-center destroy-on-close class="detail-dialog">
      <div class="detail-content" v-if="detailItem">
        <div class="detail-tags">
          <el-tag size="small" :type="typeTagMap[detailItem.type] || 'info'">
            {{ typeLabelMap[detailItem.type] || detailItem.type }}
          </el-tag>
          <el-tag v-if="detailItem.notify_mode === 'alert'" size="small" type="warning">提醒通知</el-tag>
        </div>
        <h3 class="detail-title">{{ detailItem.title }}</h3>
        <div class="detail-body typo" v-html="parseMarkdown(detailItem.content)"></div>
        <div class="detail-time">{{ formatTime(detailItem.create_time) }}</div>
      </div>
      <template #footer>
        <el-button v-if="detailItem?.jump_url" type="primary" @click="handleDetailJump">前往查看</el-button>
        <el-button @click="showDetailDialog = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import Pagination from '@/components/Pagination.vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, MoreFilled, Select, Delete } from '@element-plus/icons-vue'
import {
  getNotificationList, getUnreadCount, markRead,
  markAllRead, deleteNotification, removeAllNotifications,
  sendNotification, sendAllNotification
} from '@/api/notification'
import { marked } from 'marked'
import DOMPurify from 'dompurify'

const router = useRouter()
const loading = ref(false)
const list = ref([])
const total = ref(0)
const unreadCount = ref(0)
const activeTab = ref('all')

const queryParams = reactive({ page: 1, pageSize: 10 })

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

const showSendDialog = ref(false)
const sendLoading = ref(false)
const showDetailDialog = ref(false)
const detailItem = ref(null)
const sendForm = reactive({
  scope: 'all',
  userId: '',
  type: 'normal',
  notifyMode: 'silent',
  title: '',
  content: '',
  jumpUrl: ''
})

const typeTagMap = {
  normal: 'info',
  important: 'warning',
  urgent: 'danger'
}

const typeLabelMap = {
  normal: '普通',
  important: '重要',
  urgent: '紧急'
}

const formatTime = (time) => {
  if (!time) return ''
  return new Date(time).toLocaleString('zh-CN')
}

const fetchUnreadCount = async () => {
  try {
    const res = await getUnreadCount()
    unreadCount.value = res.data?.count || 0
  } catch { /* ignore */ }
}

const fetchList = async () => {
  loading.value = true
  try {
    const res = await getNotificationList({
      page: queryParams.page,
      pageSize: queryParams.pageSize,
      tab: activeTab.value
    })
    list.value = res.data?.list || []
    total.value = res.data?.total || 0
  } catch {
    list.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

const handleTabChange = () => {
  queryParams.page = 1
  fetchList()
}

const openJumpUrl = (url) => {
  if (!url) return
  if (/^https?:\/\//i.test(url)) {
    window.open(url, '_blank')
  } else {
    router.push(url)
  }
}

const handleItemClick = (item) => {
  detailItem.value = item
  showDetailDialog.value = true
  if (item.is_read === 0) {
    handleRead(item.id)
  }
}

const handleDetailJump = () => {
  if (detailItem.value?.jump_url) {
    openJumpUrl(detailItem.value.jump_url)
  }
  showDetailDialog.value = false
}

const handleRead = async (id) => {
  try {
    await markRead(id)
    list.value = list.value.map(item => item.id === id ? { ...item, is_read: 1 } : item)
    unreadCount.value = Math.max(0, unreadCount.value - 1)
    ElMessage.success('已标为已读')
  } catch { /* ignore */ }
}

const handleMarkAll = async () => {
  try {
    await markAllRead()
    list.value = list.value.map(item => ({ ...item, is_read: 1 }))
    unreadCount.value = 0
    ElMessage.success('全部已读')
  } catch { /* ignore */ }
}

const handleDelete = async (id) => {
  try {
    await deleteNotification(id)
    list.value = list.value.filter(item => item.id !== id)
    total.value = Math.max(0, total.value - 1)
    ElMessage.success('已删除')
  } catch { /* ignore */ }
}

const handleClearAll = async () => {
  try {
    await ElMessageBox.confirm('确定清空所有消息吗？此操作不可恢复', '提示', { type: 'warning' })
  } catch { return }

  try {
    await removeAllNotifications()
    list.value = []
    total.value = 0
    unreadCount.value = 0
    ElMessage.success('已清空')
  } catch { /* ignore */ }
}

const handleDropdownCommand = (command) => {
  if (command === 'send') {
    showSendDialog.value = true
  } else if (command === 'markAll') {
    handleMarkAll()
  } else if (command === 'clearAll') {
    handleClearAll()
  }
}

const handleSend = async () => {
  if (!sendForm.title.trim()) {
    ElMessage.warning('请输入消息标题')
    return
  }
  sendLoading.value = true
  try {
    const payload = {
      title: sendForm.title,
      content: sendForm.content,
      type: sendForm.type,
      notifyMode: sendForm.notifyMode,
      jumpUrl: sendForm.jumpUrl
    }
    if (sendForm.scope === 'all') {
      await sendAllNotification(payload)
    } else {
      if (!sendForm.userId) {
        ElMessage.warning('请输入接收用户ID')
        sendLoading.value = false
        return
      }
      await sendNotification({ ...payload, userId: parseInt(sendForm.userId) })
    }
    ElMessage.success('发送成功')
    showSendDialog.value = false
    sendForm.title = ''
    sendForm.content = ''
    sendForm.jumpUrl = ''
    sendForm.userId = ''
    sendForm.scope = 'all'
    sendForm.notifyMode = 'silent'
    fetchList()
    fetchUnreadCount()
  } catch { /* ignore */ }
  finally { sendLoading.value = false }
}

onMounted(() => {
  fetchList()
  fetchUnreadCount()
})
</script>

<style scoped>
.page-header {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 12px;
}

.page-header :deep(.el-tabs__header) {
  margin-bottom: 0;
}

.tab-badge {
  margin-right: 0;
}

.header-actions {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-shrink: 0;
  justify-self: end;
}

.btn-dropdown {
  display: none;
}

.list-card {
  margin-top: 12px;
}

.message-list {
  display: flex;
  flex-direction: column;
}

.message-item {
  display: flex;
  align-items: flex-start;
  padding: 14px 16px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
  transition: background 0.2s;
  gap: 10px;
}

.message-item:hover {
  background: #fafafa;
}

.message-item.is-unread {
  background: #f0f7ff;
}

.message-item.is-unread:hover {
  background: #e6f1fc;
}

.msg-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #409EFF;
  margin-top: 7px;
  flex-shrink: 0;
}

.msg-body {
  flex: 1;
  min-width: 0;
}

.msg-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.msg-title-text {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.msg-time {
  font-size: 12px;
  color: #c0c4cc;
  margin-top: 4px;
}

.msg-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
  padding-top: 2px;
}

.btn-dropdown {
  display: none;
}

.detail-content {
  padding: 8px 4px;
  max-height: 55vh;
  overflow-y: auto;
}

.detail-tags {
  display: flex;
  gap: 6px;
  margin-bottom: 12px;
}

.detail-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 12px 0;
}

.detail-body {
  font-size: 14px;
  color: #606266;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-word;
  margin-bottom: 16px;
}

.detail-time {
  font-size: 12px;
  color: #c0c4cc;
}

@media (max-width: 768px) {
  .btn-action {
    display: none !important;
  }

  .btn-dropdown {
    display: inline-flex;
  }

  .detail-dialog :deep(.el-dialog) {
    width: 90vw !important;
    max-width: 400px;
  }

  .msg-actions {
    flex-direction: column;
    gap: 0;
  }

  .message-item {
    padding: 12px 8px;
  }
}
</style>
