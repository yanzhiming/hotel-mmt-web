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
  font-size: 16px;
  line-height: 1.68;
  margin-bottom: 15px;
  color: #222;
  font-family: -apple-system, BlinkMacSystemFont, Helvetica Neue, Arial, Segoe UI, PingFang SC, Microsoft Yahei, Hiragino Sans GB, sans-serif, Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol, Noto Color Emoji;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

.message-content :deep(*) {
  box-sizing: border-box;
}

.message-content :deep(> *:first-child) {
  margin-top: 0 !important;
}

.message-content :deep(> *:last-child) {
  margin-bottom: 0 !important;
}

.message-content :deep(h1),
.message-content :deep(h2),
.message-content :deep(h3),
.message-content :deep(h4),
.message-content :deep(h5),
.message-content :deep(h6) {
  color: #262626;
  font-weight: 500;
  line-height: 1.4;
  margin-top: 1em;
  margin-bottom: 0.37em;
  margin-left: 0;
  margin-right: 0;
}

.message-content :deep(h1) {
  font-size: 26px;
}

.message-content :deep(h2) {
  font-size: 22px;
}

.message-content :deep(h3) {
  font-size: 20px;
}

.message-content :deep(h4) {
  font-size: 18px;
}

.message-content :deep(h5) {
  font-size: 16px;
}

.message-content :deep(h6) {
  font-size: 16px;
}

.message-content :deep(p) {
  margin-left: 0;
  margin-right: 0;
  margin-top: 8px;
  margin-bottom: 8px;
}

.message-content :deep(ul) {
  margin-left: 0;
  padding-left: 22px;
  list-style: none;
  margin-top: 8px;
  margin-bottom: 8px;
}

.message-content :deep(ul > li:not([class*=task-list-item])) {
  word-wrap: break-all;
  padding-left: 0;
}

.message-content :deep(ul > li:not([class*=task-list-item])::before) {
  position: absolute;
  top: 2px;
  content: "•";
  color: #2478c5;
  display: inline-block;
  margin-left: -20px;
  margin-right: 20px;
  width: 0;
  font-size: 0.8em;
  transform: scale(1.25);
  font-family: PingFangSC-Regular, PingFang SC;
}

.message-content :deep(ul > li:not([class*=task-list-item]) li:not([class*=task-list-item])::before) {
  content: "◦";
  transform: scale(1);
  font-weight: 700;
}

.message-content :deep(ul > li:not([class*=task-list-item]) li:not([class*=task-list-item]) li:not([class*=task-list-item])::before) {
  content: "▪";
  transform: scale(1.25);
  font-weight: normal;
}

.message-content :deep(ol) {
  counter-reset: ol_counter;
  margin-left: 0;
  padding-left: 22px;
  list-style: none;
  margin-top: 8px;
  margin-bottom: 8px;
}

.message-content :deep(ol > li:not([class*=task-list-item])) {
  word-wrap: break-all;
  padding-left: 0;
  position: relative;
}

.message-content :deep(ol > li:not([class*=task-list-item])::before) {
  content: counter(ol_counter) ".";
  counter-increment: ol_counter;
  color: #2478c5;
  position: absolute;
  margin-left: -22px;
  margin-right: 4px;
  padding-left: 2px;
  padding-right: 2px;
  text-align: left;
  white-space: nowrap;
  overflow: visible;
  min-width: 18px;
  border-radius: 2px;
  transform: translateX(-2px);
  font-family: Helvetica Neue, Consolas;
}

.message-content :deep(li) {
  word-wrap: break-all;
}

.message-content :deep(li + li) {
  margin-top: 4px;
}

.message-content :deep(ul ul),
.message-content :deep(ol ul),
.message-content :deep(ul ol),
.message-content :deep(ol ol) {
  margin-top: 0;
  margin-bottom: 0;
}

.message-content :deep(code) {
  border-radius: 4px;
  margin-left: 2px;
  margin-right: 2px;
  border: 1px solid #bfbfbf;
  background-color: white;
  word-spacing: normal;
  line-height: 1.6;
  padding: 0 2px;
  color: #424242;
  font-family: var(--monospace, 'Courier New', Courier, monospace);
  font-size: 0.9em;
}

.message-content :deep(pre) {
  border-radius: 3px;
  border: 1px solid #bfbfbf;
  padding: 10px;
  background-color: white;
  overflow-x: auto;
  margin-top: 8px;
  margin-bottom: 8px;
}

.message-content :deep(pre code) {
  background-color: transparent;
  padding: 0;
  border: none;
  margin-left: 0;
  margin-right: 0;
  font-size: 0.9em;
}

.message-content :deep(a) {
  color: #2478c5;
  text-decoration: none;
  overflow-wrap: break-word;
  word-wrap: break-word;
  white-space: pre-wrap;
  hyphens: auto;
  word-break: break-word;
}

.message-content :deep(a:hover) {
  text-decoration: underline;
  color: #2478c5;
}

.message-content :deep(blockquote) {
  display: block;
  margin-left: 0;
  padding-left: 14px;
  border-left: 2px solid #2478c5;
  color: inherit;
  margin-top: 8px;
  margin-bottom: 8px;
}

.message-content :deep(blockquote > :first-child) {
  margin-top: 0;
}

.message-content :deep(blockquote > :last-child) {
  margin-bottom: 0;
}

.message-content :deep(hr) {
  margin: 13px 0 12px;
  border: 0;
  height: 1px;
  background-origin: content-box;
  background-image: linear-gradient(90deg, #bfbfbf, #bfbfbf);
  background-repeat: no-repeat;
}

.message-content :deep(img) {
  max-width: 100%;
  height: auto;
}

.message-content :deep(table) {
  color: #424242;
  border-collapse: collapse;
  background-color: white;
  border-spacing: 2px;
  font-size: 1em;
  margin-top: 8px;
  margin-bottom: 8px;
}

.message-content :deep(th),
.message-content :deep(td) {
  border-color: #bfbfbf;
  border-width: 1px;
  border-style: solid;
  padding: 8px 8px;
  font-size: 1em;
}

.message-content :deep(th) {
  font-weight: 500;
}

.message-content :deep(td) {
  font-weight: normal;
}

.message-content :deep(b),
.message-content :deep(strong) {
  font-weight: bold;
}

.message-content :deep(i),
.message-content :deep(cite),
.message-content :deep(em),
.message-content :deep(var),
.message-content :deep(address),
.message-content :deep(dfn) {
  font-style: italic;
}

.message-content :deep(del),
.message-content :deep(s) {
  color: #525252;
}

.message-content :deep(u) {
  text-decoration: none;
  background-image: linear-gradient(to bottom, rgba(0, 0, 0, 0) 50%, #2478c5 50%);
  background-repeat: repeat-x;
  background-size: 2px 2px;
  background-position: 0 1em;
}

.message-content :deep(mark) {
  color: #222;
  padding: 0.2em 0;
  background-color: #d3ffa4;
}

.message-content :deep(.task-list-item) {
  list-style-type: none;
  padding-left: 0.3rem;
}

.message-content :deep(.task-list-item > p) {
  transition: color 0.3s, opacity 0.3s;
}

.message-content :deep(.task-list-item.task-list-done > p) {
  color: #525252;
  text-decoration: line-through;
}

.message-content :deep(.task-list-item.task-list-done > p > .md-emoji) {
  opacity: 0.5;
}

.message-content :deep(.task-list-item.task-list-done > p > .md-link > a) {
  opacity: 0.6;
}

.message-content :deep(.task-list-item > input) {
  -webkit-appearance: initial;
  appearance: initial;
  display: block;
  position: absolute;
  border: 1px solid #bfbfbf;
  border-radius: 0.25rem;
  margin-left: -1.5rem;
  height: 1.2rem;
  width: 1.2rem;
  transition: border-color 0.3s;
  background-color: #f9f9f9;
}

.message-content :deep(.task-list-item > input:focus) {
  outline: none;
  box-shadow: none;
}

.message-content :deep(.task-list-item > input:hover) {
  border-color: #2478c5;
}

.message-content :deep(.task-list-item > input[checked]::before) {
  content: "";
  position: absolute;
  top: 20%;
  left: 50%;
  height: 60%;
  width: 2px;
  transform: rotate(40deg);
  background: #2478c5;
}

.message-content :deep(.task-list-item > input[checked]::after) {
  content: "";
  position: absolute;
  top: 46%;
  left: 25%;
  height: 30%;
  width: 2px;
  transform: rotate(-40deg);
  background: #2478c5;
}

.reply-content {
  font-size: 13px;
  line-height: 1.6;
  color: #606266;
}

.reply-content :deep(*) {
  box-sizing: border-box;
}

.reply-content :deep(> *:first-child) {
  margin-top: 0 !important;
}

.reply-content :deep(> *:last-child) {
  margin-bottom: 0 !important;
}

.reply-content :deep(h1),
.reply-content :deep(h2),
.reply-content :deep(h3),
.reply-content :deep(h4),
.reply-content :deep(h5),
.reply-content :deep(h6) {
  color: #262626;
  font-weight: 500;
  line-height: 1.4;
  margin-top: 0.8em;
  margin-bottom: 0.3em;
  font-size: 0.95em;
}

.reply-content :deep(p) {
  margin-top: 4px;
  margin-bottom: 4px;
}

.reply-content :deep(ul) {
  margin-left: 0;
  padding-left: 20px;
  list-style: none;
  margin-top: 4px;
  margin-bottom: 4px;
}

.reply-content :deep(ul > li:not([class*=task-list-item])) {
  word-wrap: break-all;
  padding-left: 0;
}

.reply-content :deep(ul > li:not([class*=task-list-item])::before) {
  position: absolute;
  top: 1px;
  content: "•";
  color: #2478c5;
  display: inline-block;
  margin-left: -18px;
  margin-right: 18px;
  width: 0;
  font-size: 0.75em;
  transform: scale(1.2);
  font-family: PingFangSC-Regular, PingFang SC;
}

.reply-content :deep(ul > li:not([class*=task-list-item]) li:not([class*=task-list-item])::before) {
  content: "◦";
  transform: scale(1);
  font-weight: 700;
}

.reply-content :deep(ul > li:not([class*=task-list-item]) li:not([class*=task-list-item]) li:not([class*=task-list-item])::before) {
  content: "▪";
  transform: scale(1.2);
  font-weight: normal;
}

.reply-content :deep(ol) {
  counter-reset: ol_counter;
  margin-left: 0;
  padding-left: 20px;
  list-style: none;
  margin-top: 4px;
  margin-bottom: 4px;
}

.reply-content :deep(ol > li:not([class*=task-list-item])) {
  word-wrap: break-all;
  padding-left: 0;
  position: relative;
}

.reply-content :deep(ol > li:not([class*=task-list-item])::before) {
  content: counter(ol_counter) ".";
  counter-increment: ol_counter;
  color: #2478c5;
  position: absolute;
  margin-left: -20px;
  margin-right: 4px;
  padding-left: 1px;
  padding-right: 1px;
  text-align: left;
  white-space: nowrap;
  overflow: visible;
  min-width: 16px;
  border-radius: 2px;
  transform: translateX(-2px);
  font-family: Helvetica Neue, Consolas;
  font-size: 0.9em;
}

.reply-content :deep(li) {
  word-wrap: break-all;
}

.reply-content :deep(li + li) {
  margin-top: 3px;
}

.reply-content :deep(ul ul),
.reply-content :deep(ol ul),
.reply-content :deep(ul ol),
.reply-content :deep(ol ol) {
  margin-top: 0;
  margin-bottom: 0;
}

.reply-content :deep(code) {
  border-radius: 3px;
  margin-left: 1px;
  margin-right: 1px;
  border: 1px solid #bfbfbf;
  background-color: white;
  word-spacing: normal;
  line-height: 1.5;
  padding: 0 2px;
  color: #424242;
  font-family: var(--monospace, 'Courier New', Courier, monospace);
  font-size: 0.85em;
}

.reply-content :deep(pre) {
  border-radius: 3px;
  border: 1px solid #bfbfbf;
  padding: 8px;
  background-color: white;
  overflow-x: auto;
  margin-top: 4px;
  margin-bottom: 4px;
  font-size: 0.85em;
}

.reply-content :deep(pre code) {
  background-color: transparent;
  padding: 0;
  border: none;
  margin-left: 0;
  margin-right: 0;
}

.reply-content :deep(a) {
  color: #2478c5;
  text-decoration: none;
  overflow-wrap: break-word;
  word-wrap: break-word;
  word-break: break-word;
}

.reply-content :deep(a:hover) {
  text-decoration: underline;
  color: #2478c5;
}

.reply-content :deep(blockquote) {
  display: block;
  margin-left: 0;
  padding-left: 12px;
  border-left: 2px solid #2478c5;
  color: inherit;
  margin-top: 4px;
  margin-bottom: 4px;
}

.reply-content :deep(blockquote > :first-child) {
  margin-top: 0;
}

.reply-content :deep(blockquote > :last-child) {
  margin-bottom: 0;
}

.reply-content :deep(hr) {
  margin: 10px 0 9px;
  border: 0;
  height: 1px;
  background-origin: content-box;
  background-image: linear-gradient(90deg, #bfbfbf, #bfbfbf);
  background-repeat: no-repeat;
}

.reply-content :deep(img) {
  max-width: 100%;
  height: auto;
}

.reply-content :deep(table) {
  color: #424242;
  border-collapse: collapse;
  background-color: white;
  border-spacing: 2px;
  font-size: 0.9em;
  margin-top: 4px;
  margin-bottom: 4px;
}

.reply-content :deep(th),
.reply-content :deep(td) {
  border-color: #bfbfbf;
  border-width: 1px;
  border-style: solid;
  padding: 6px 6px;
  font-size: 0.9em;
}

.reply-content :deep(th) {
  font-weight: 500;
}

.reply-content :deep(td) {
  font-weight: normal;
}

.reply-content :deep(b),
.reply-content :deep(strong) {
  font-weight: bold;
}

.reply-content :deep(i),
.reply-content :deep(cite),
.reply-content :deep(em),
.reply-content :deep(var),
.reply-content :deep(address),
.reply-content :deep(dfn) {
  font-style: italic;
}

.reply-content :deep(del),
.reply-content :deep(s) {
  color: #525252;
}

.reply-content :deep(mark) {
  color: #222;
  padding: 0.15em 0;
  background-color: #d3ffa4;
}

.reply-content :deep(.task-list-item) {
  list-style-type: none;
  padding-left: 0.3rem;
}

.reply-content :deep(.task-list-item > p) {
  transition: color 0.3s, opacity 0.3s;
}

.reply-content :deep(.task-list-item.task-list-done > p) {
  color: #525252;
  text-decoration: line-through;
}

.reply-content :deep(.task-list-item > input) {
  -webkit-appearance: initial;
  appearance: initial;
  display: block;
  position: absolute;
  border: 1px solid #bfbfbf;
  border-radius: 0.2rem;
  margin-left: -1.3rem;
  height: 1rem;
  width: 1rem;
  transition: border-color 0.3s;
  background-color: #f9f9f9;
}

.reply-content :deep(.task-list-item > input:focus) {
  outline: none;
  box-shadow: none;
}

.reply-content :deep(.task-list-item > input:hover) {
  border-color: #2478c5;
}

.reply-content :deep(.task-list-item > input[checked]::before) {
  content: "";
  position: absolute;
  top: 20%;
  left: 50%;
  height: 60%;
  width: 1.5px;
  transform: rotate(40deg);
  background: #2478c5;
}

.reply-content :deep(.task-list-item > input[checked]::after) {
  content: "";
  position: absolute;
  top: 46%;
  left: 25%;
  height: 30%;
  width: 1.5px;
  transform: rotate(-40deg);
  background: #2478c5;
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
  border-left: 3px solid #2478c5;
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
  color: #2478c5;
  text-decoration: none;
  font-size: 14px;
  cursor: pointer;
}

.reply-link:hover {
  text-decoration: underline;
  color: #2478c5;
}

.reply-toggle {
  color: #2478c5;
  text-decoration: none;
  font-size: 12px;
  cursor: pointer;
  margin-left: 10px;
}

.reply-toggle:hover {
  text-decoration: underline;
  color: #2478c5;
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
    font-size: 14px;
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
