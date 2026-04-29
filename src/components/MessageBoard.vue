<template>
  <div class="message-board">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>留言板</span>
          <el-button 
            type="primary" 
            size="small" 
            @click="showMessageForm = true"
            v-permission="'operation:message:create'"
          >
            发布留言
          </el-button>
        </div>
      </template>

      <!-- 留言列表 -->
      <div class="message-list" v-loading="loading">
        <div 
          v-for="message in messages" 
          :key="message.id" 
          class="message-item"
        >
          <div class="message-header">
            <div class="user-info">
              <el-avatar :size="32" :src="message.avatar || ''">
                {{ message.nickname?.charAt(0) || message.username?.charAt(0) || 'U' }}
              </el-avatar>
              <div class="user-details">
                <span class="username">{{ message.nickname || message.username }}</span>
                <span class="time">{{ formatTime(message.create_time) }}</span>
              </div>
            </div>
            <!-- 删除按钮 -->
            <el-button
              v-if="isAdmin"
              type="danger"
              size="small"
              @click="handleDeleteMessage(message.id)"
            >
              删除
            </el-button>
          </div>
          
          <div class="message-content" v-html="parseMarkdown(message.content)"></div>



          <!-- 回复链接 -->
          <div class="message-actions" v-permission="'operation:message:reply'">
            <a href="javascript:void(0)" class="reply-link" @click="showReplyForm = showReplyForm === message.id ? null : message.id">
              回复
            </a>
          </div>

          <!-- 回复表单 -->
          <div class="reply-form" v-if="showReplyForm === message.id" v-permission="'operation:message:reply'">
            <el-input
              v-model="replyContents[message.id]"
              type="textarea"
              :rows="2"
              placeholder="写下你的回复..."
              class="reply-input"
            />
            <div class="reply-actions">
              <el-button 
                @click="showReplyForm = null"
                size="small"
              >
                取消
              </el-button>
              <el-button 
                type="primary" 
                size="small" 
                @click="handleReply(message.id)"
                :disabled="!replyContents[message.id]?.trim()"
              >
                回复
              </el-button>
            </div>
          </div>

          <!-- 回复 -->
          <div class="replies" v-if="message.replies && message.replies.length > 0">
            <el-divider content-position="left">回复</el-divider>
            <div class="reply-list">
              <div 
                v-for="reply in message.replies" 
                :key="reply.id" 
                class="reply-item"
              >
                <div class="reply-header">
                  <el-avatar :size="24" :src="reply.avatar || ''">
                    {{ reply.nickname?.charAt(0) || reply.username?.charAt(0) || 'U' }}
                  </el-avatar>
                  <div class="reply-details">
                    <span class="reply-username">{{ reply.nickname || reply.username }}</span>
                    <span class="reply-time">{{ formatTime(reply.create_time) }}</span>
                  </div>
                </div>
                <div class="reply-content" v-html="parseMarkdown(reply.content)"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- 空状态 -->
        <div v-if="messages.length === 0 && !loading" class="empty-message">
          <el-empty description="暂无留言" />
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="total > 0" class="pagination">
        <el-pagination
          v-model:current-page="queryParams.page"
          v-model:page-size="queryParams.pageSize"
          layout="total, prev, pager, next, jumper"
          :total="total"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 发布留言弹窗 -->
    <el-dialog
      v-model="showMessageForm"
      title="发布留言"
      width="500px"
    >
      <el-form :model="messageForm" label-width="80px">
        <el-form-item label="内容">
          <el-input
            v-model="messageForm.content"
            type="textarea"
            :rows="4"
            placeholder="请输入留言内容"
          />
        </el-form-item>

      </el-form>
      <template #footer>
        <el-button @click="showMessageForm = false">取消</el-button>
        <el-button 
          type="primary" 
          @click="handleSubmit"
          :loading="submitLoading"
          :disabled="!messageForm.content?.trim()"
        >
          发布
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Document } from '@element-plus/icons-vue'
import { getMessageList, createMessage, createReply, deleteMessage as apiDeleteMessage } from '@/api/message'
import { useUserStore } from '@/store/user'
import { marked } from 'marked'
import DOMPurify from 'dompurify'

// 状态
const loading = ref(false)
const submitLoading = ref(false)
const messages = ref([])
const total = ref(0)
const showMessageForm = ref(false)
const showReplyForm = ref(null)

// 查询参数
const queryParams = ref({
  page: 1,
  pageSize: 5
})

// 回复内容
const replyContents = ref({})

// 留言表单
const messageForm = ref({
  content: ''
})

// 格式化时间
const formatTime = (time) => {
  if (!time) return ''
  return new Date(time).toLocaleString('zh-CN')
}

// 格式化文件大小
const formatFileSize = (size) => {
  if (!size) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let unitIndex = 0
  let currentSize = size
  while (currentSize >= 1024 && unitIndex < units.length - 1) {
    currentSize /= 1024
    unitIndex++
  }
  return `${currentSize.toFixed(2)} ${units[unitIndex]}`
}

// 解析markdown
const parseMarkdown = (content) => {
  if (!content) return ''
  const html = marked(content)
  // 使用DOMPurify清理HTML，防止XSS攻击
  return DOMPurify.sanitize(html)
}

// 加载留言列表
const loadMessages = async () => {
  loading.value = true
  try {
    const res = await getMessageList(queryParams.value)
    if (res && res.data) {
      messages.value = res.data.list || []
      total.value = res.data.total || 0
    } else {
      messages.value = []
      total.value = 0
    }
  } catch (error) {
    ElMessage.error('加载留言失败')
    messages.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

// 处理分页
const handleCurrentChange = (current) => {
  queryParams.value.page = current
  loadMessages()
}

// 提交留言
const handleSubmit = async () => {
  if (!messageForm.value.content.trim()) {
    ElMessage.warning('请输入留言内容')
    return
  }

  submitLoading.value = true
  try {
    await createMessage({ content: messageForm.value.content })
    ElMessage.success('发布成功')
    showMessageForm.value = false
    resetForm()
    loadMessages()
  } catch (error) {
    ElMessage.error('发布失败')
  } finally {
    submitLoading.value = false
  }
}

// 重置表单
const resetForm = () => {
  messageForm.value.content = ''
}

// 处理回复
const handleReply = async (messageId) => {
  const content = replyContents.value[messageId]
  if (!content || !content.trim()) {
    ElMessage.warning('请输入回复内容')
    return
  }

  try {
    await createReply({
      messageId,
      content
    })
    ElMessage.success('回复成功')
    replyContents.value[messageId] = ''
  } catch (error) {
    ElMessage.error('回复失败')
  } finally {
    // 无论成功还是失败，都重新加载留言列表
    // 这样即使前端显示失败但实际上回复成功的情况下，页面也会更新
    loadMessages()
  }
}

// 获取用户store
const userStore = useUserStore()

// 检查是否是管理员
const isAdmin = computed(() => {
  try {
    // 打印调试信息
    console.log('User store:', userStore)
    console.log('User store userInfo:', userStore.userInfo)
    console.log('User store roles:', userStore.roles)
    console.log('User store permissions:', userStore.permissions)
    
    // 检查用户信息是否存在
    if (!userStore.userInfo || Object.keys(userStore.userInfo).length === 0) {
      console.log('User info is empty')
      return false
    }
    
    // 检查角色信息
    if (userStore.roles && userStore.roles.length > 0) {
      console.log('Roles is array:', userStore.roles.length)
      userStore.roles.forEach((role, index) => {
        console.log(`Role ${index}:`, role)
      })
      
      const result = userStore.roles.some(role => {
        // 检查不同格式的角色键
        const roleKey = role.roleKey || role.key || role.role_key || role.name
        console.log('Checking role key:', roleKey)
        return roleKey === 'admin' || roleKey === 'normal_admin' ||
               roleKey === '超级管理员' || roleKey === '普通管理员'
      })
      console.log('Admin check result (roles array):', result)
      return result
    }
    
    // 检查权限信息
    if (userStore.permissions && userStore.permissions.length > 0) {
      console.log('Checking permissions:', userStore.permissions)
      const result = userStore.permissions.some(perm => {
        return perm === 'admin' || perm === 'normal_admin' ||
               perm.includes('admin') || perm.includes('normal_admin')
      })
      console.log('Admin check result (permissions):', result)
      return result
    }
    
    console.log('No admin role found in any format')
    return false
  } catch (error) {
    console.error('Error in isAdmin:', error)
    return false
  }
})

// 检查是否可以删除留言
const canDeleteMessage = (message) => {
  try {
    // 获取当前用户信息
    const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}')
    const userId = userInfo.id
    
    // 检查是否是留言作者
    if (message.user_id === userId) {
      return true
    }
    
    // 检查是否是管理员
    return isAdmin.value
  } catch (error) {
    console.error('Error in canDeleteMessage:', error)
    return false
  }
}

// 删除留言
const handleDeleteMessage = async (messageId) => {
  try {
    await apiDeleteMessage(messageId)
    ElMessage.success('删除成功')
    loadMessages()
  } catch (error) {
    // 处理后端返回的错误
    if (error.response && error.response.data) {
      ElMessage.error(error.response.data.message || '删除失败')
    } else {
      ElMessage.error('删除失败')
    }
  }
}

// 页面挂载时加载数据
onMounted(() => {
  loadMessages()
})
</script>

<style scoped>
.message-board {
  margin-top: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.message-list {
  margin-top: 10px;
}

.message-item {
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 20px;
}

.message-item:last-child {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.message-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user-details {
  display: flex;
  flex-direction: column;
}

.username {
  font-weight: 500;
  font-size: 14px;
}

.time {
  font-size: 12px;
  color: #909399;
}

.message-content {
  font-size: 14px;
  line-height: 1.5;
  margin-bottom: 15px;
  white-space: pre-wrap;
  color: #303133;
}

.message-content h1,
.message-content h2,
.message-content h3,
.message-content h4,
.message-content h5,
.message-content h6 {
  margin-top: 16px;
  margin-bottom: 8px;
  font-weight: 600;
  line-height: 1.25;
}

.message-content h1 {
  font-size: 2em;
}

.message-content h2 {
  font-size: 1.5em;
}

.message-content h3 {
  font-size: 1.25em;
}

.message-content p {
  margin-top: 0;
  margin-bottom: 8px;
}

.message-content ul,
.message-content ol {
  margin-top: 0;
  margin-bottom: 8px;
  padding-left: 24px;
}

.message-content li {
  margin-bottom: 4px;
}

.message-content code {
  background-color: #f5f5f5;
  padding: 2px 4px;
  border-radius: 3px;
  font-family: 'Courier New', Courier, monospace;
  font-size: 0.9em;
}

.message-content pre {
  background-color: #f5f5f5;
  padding: 12px;
  border-radius: 4px;
  overflow-x: auto;
  margin-top: 0;
  margin-bottom: 8px;
}

.message-content pre code {
  background-color: transparent;
  padding: 0;
  font-size: 0.9em;
}

.message-content a {
  color: #409EFF;
  text-decoration: none;
}

.message-content a:hover {
  text-decoration: underline;
  color: #66b1ff;
}

.message-content blockquote {
  border-left: 4px solid #d9d9d9;
  padding-left: 16px;
  color: #666;
  margin-top: 0;
  margin-bottom: 8px;
}

.reply-content {
  font-size: 13px;
  line-height: 1.4;
  color: #606266;
}

.reply-content h1,
.reply-content h2,
.reply-content h3,
.reply-content h4,
.reply-content h5,
.reply-content h6 {
  margin-top: 12px;
  margin-bottom: 6px;
  font-weight: 600;
  line-height: 1.25;
  font-size: 0.9em;
}

.reply-content p {
  margin-top: 0;
  margin-bottom: 6px;
}

.reply-content ul,
.reply-content ol {
  margin-top: 0;
  margin-bottom: 6px;
  padding-left: 20px;
}

.reply-content li {
  margin-bottom: 3px;
}

.reply-content code {
  background-color: #f0f0f0;
  padding: 1px 3px;
  border-radius: 3px;
  font-family: 'Courier New', Courier, monospace;
  font-size: 0.85em;
}

.reply-content pre {
  background-color: #f0f0f0;
  padding: 8px;
  border-radius: 3px;
  overflow-x: auto;
  margin-top: 0;
  margin-bottom: 6px;
  font-size: 0.85em;
}

.reply-content pre code {
  background-color: transparent;
  padding: 0;
}

.reply-content a {
  color: #409EFF;
  text-decoration: none;
  font-size: 0.9em;
}

.reply-content a:hover {
  text-decoration: underline;
  color: #66b1ff;
}

.reply-content blockquote {
  border-left: 3px solid #d9d9d9;
  padding-left: 12px;
  color: #666;
  margin-top: 0;
  margin-bottom: 6px;
  font-size: 0.9em;
}

.attachments {
  margin-bottom: 15px;
}

.attachment-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.attachment-item {
  margin-bottom: 5px;
}

.file-size {
  font-size: 12px;
  color: #909399;
  margin-left: 5px;
}

.replies {
  margin-bottom: 15px;
  position: relative;
  padding-left: 20px;
}

.replies::before {
  content: '';
  position: absolute;
  left: 10px;
  top: 0;
  bottom: 0;
  width: 1px;
  background-color: #e4e7ed;
}

.reply-list {
  max-height: 300px;
  overflow-y: auto;
  padding-right: 5px;
}

.reply-list::-webkit-scrollbar {
  width: 6px;
}

.reply-list::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.reply-list::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.reply-list::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

.reply-item {
  padding: 10px;
  border-radius: 4px;
  margin-bottom: 10px;
  position: relative;
  left: -5px;
  border-left: 3px solid #409EFF;
  padding-left: 15px;
}

.reply-item:nth-child(odd) {
  background-color: #f9f9f9;
}

.reply-item:nth-child(even) {
  background-color: #f0f9eb;
}

.reply-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 5px;
}

.reply-details {
  display: flex;
  flex-direction: column;
}

.reply-username {
  font-size: 13px;
  font-weight: 500;
}

.reply-time {
  font-size: 11px;
  color: #909399;
}

.reply-content {
  font-size: 13px;
  line-height: 1.4;
  color: #606266;
}

.reply-form {
  margin-top: 15px;
}

.reply-input {
  margin-bottom: 10px;
}

.reply-actions {
  display: flex;
  justify-content: flex-end;
}

.empty-message {
  padding: 40px 0;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.message-actions {
  margin-top: 10px;
  display: flex;
  justify-content: flex-end;
}

.reply-link {
  color: #409EFF;
  text-decoration: none;
  font-size: 14px;
  cursor: pointer;
}

.reply-link:hover {
  text-decoration: underline;
  color: #66b1ff;
}

.reply-toggle {
  color: #409EFF;
  text-decoration: none;
  font-size: 12px;
  cursor: pointer;
  margin-left: 10px;
}

.reply-toggle:hover {
  text-decoration: underline;
  color: #66b1ff;
}


/* 响应式样式 */
@media (max-width: 768px) {
  .message-board {
    margin-top: 10px;
  }
  
  .message-item {
    padding: 12px;
    margin-bottom: 15px;
  }
  
  .message-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .user-info {
    gap: 8px;
  }
  
  .username {
    font-size: 13px;
  }
  
  .time {
    font-size: 11px;
  }
  
  .message-content {
    font-size: 13px;
    margin-bottom: 12px;
  }
  
  .message-actions {
    margin-top: 8px;
  }
  
  .reply-link {
    font-size: 13px;
  }
  
  .reply-form {
    margin-top: 12px;
  }
  
  .reply-input {
    margin-bottom: 8px;
  }
  
  .replies {
    margin-bottom: 12px;
    padding-left: 15px;
  }
  
  .replies::before {
    left: 7px;
  }
  
  .reply-item {
    padding: 8px;
    margin-bottom: 8px;
    left: -3px;
    padding-left: 12px;
  }
  
  .reply-header {
    gap: 6px;
    margin-bottom: 4px;
  }
  
  .reply-username {
    font-size: 12px;
  }
  
  .reply-time {
    font-size: 10px;
  }
  
  .reply-content {
    font-size: 12px;
  }
  
  .reply-list {
    max-height: 200px;
  }
  
  .pagination {
    margin-top: 15px;
    justify-content: center;
  }
  
  .el-pagination {
    font-size: 12px;
  }
  
  .el-pagination__sizes {
    display: none;
  }
  
  .el-dialog {
    width: 95% !important;
    margin: 10px auto !important;
  }
  
  .el-dialog__header {
    padding: 12px 16px;
  }
  
  .el-dialog__title {
    font-size: 14px;
  }
  
  .el-dialog__body {
    padding: 16px;
  }
  
  .el-dialog__footer {
    padding: 12px 16px;
  }
  
  .el-button {
    font-size: 12px;
    padding: 6px 12px;
  }
  
  .el-input__inner {
    font-size: 13px;
  }
  
  .el-textarea__inner {
    font-size: 13px;
  }
}
</style>
