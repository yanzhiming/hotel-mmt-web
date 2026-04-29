<template>
  <div class="ai-reply-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>网评AI回复</span>
          <el-button type="info" @click="clearHistory" size="small">
            清空历史记录
          </el-button>
        </div>
      </template>
      
      <div class="chat-container">
        <!-- 聊天消息区域 -->
        <div class="message-list" ref="messageList">
          <div v-if="messages.length === 0" class="empty-message">
            <el-empty description="暂无消息" />
          </div>
          <div
            v-for="(message, index) in messages"
            :key="index"
            :class="['message-item', message.role === 'user' ? 'user-message' : 'ai-message']"
          >
            <div class="message-avatar">
              <el-avatar :size="40" :icon="message.role === 'user' ? User : ChatLineRound" />
            </div>
            <div class="message-content">
              <div v-if="message.loading" class="message-loading">
                <span class="loading-text">AI正在思考</span>
                <span class="three-dots"></span>
              </div>
              <div v-else 
                class="message-text" 
                @click="message.role === 'ai' && copyMessage(message.content)"
                :class="{ 'copyable': message.role === 'ai' }"
              >
                {{ message.content }}
              </div>
              <div v-if="message.prompt" class="message-prompt">
                <span class="prompt-label">使用提示词：</span>
                <span class="prompt-name">{{ message.prompt }}</span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 输入区域 -->
        <div class="input-container">
          <div class="hotel-selector">
            <el-select v-model="selectedHotelId" placeholder="选择酒店" style="width: 200px">
              <el-option
                v-for="hotel in hotels"
                :key="hotel.id"
                :label="hotel.hotel_name"
                :value="hotel.id"
              />
            </el-select>
          </div>
          <el-input
            v-model="inputContent"
            type="textarea"
            :rows="3"
            placeholder="请输入网评内容..."
            class="message-input"
            @keyup.enter.exact="handleSend"
          />
          <div class="input-actions">
            <div class="prompt-selector">
              <el-button
                v-if="selectedPrompt"
                :icon="isCurrentDefaultPrompt ? 'StarFilled' : 'Star'"
                :type="isCurrentDefaultPrompt ? 'warning' : ''"
                circle
                size="small"
                :title="isCurrentDefaultPrompt ? '当前默认提示词' : '设为默认提示词'"
                @click="handleSetDefaultPrompt"
              />
              <el-select v-model="selectedPrompt" placeholder="选择提示词" style="width: 150px; margin-right: 10px">
                <el-option
                  v-for="prompt in prompts"
                  :key="prompt.id"
                  :label="prompt.name"
                  :value="prompt.id"
                />
              </el-select>
            </div>
            <el-button
              type="primary"
              @click="handleSend"
              :loading="loading"
              :disabled="!inputContent.trim() || !selectedHotelId || !selectedPrompt || loading"
            >
              {{ loading ? '生成中...' : '发送' }}
            </el-button>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch, nextTick, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ChatLineRound, User, Loading, Star, StarFilled } from '@element-plus/icons-vue'
import { generateReply, getEnabledPrompts, setDefaultPrompt } from '@/api/ai'
import { getReviewHotels } from '@/api/review'
import { usePermissionStore } from '@/store/permission'
import { useUserStore } from '@/store/user'

// 权限检查
const permissionStore = usePermissionStore()
const userStore = useUserStore()

// 消息列表
const messages = ref([])
// 输入内容
const inputContent = ref('')
// 加载状态
const loading = ref(false)
// 消息列表引用
const messageList = ref(null)

// 提示词列表
const prompts = ref([])
// 选中的提示词
const selectedPrompt = ref(null)

// 酒店列表
const hotels = ref([])
// 选中的酒店ID
const selectedHotelId = ref(null)
// 当前选中的酒店对象
const selectedHotel = computed(() => {
  return hotels.value.find(hotel => hotel.id === selectedHotelId.value) || null
})

// 本地存储键名
const STORAGE_KEY = 'ai_reply_messages'
const DEFAULT_PROMPT_KEY = 'default_ai_prompt_id'

// 保存消息到本地存储
const saveMessagesToStorage = () => {
  const messagesWithTimestamp = messages.value.map(msg => ({
    ...msg,
    storedAt: Date.now()
  }))
  localStorage.setItem(STORAGE_KEY, JSON.stringify(messagesWithTimestamp))
}

// 从本地存储加载消息
const loadMessagesFromStorage = () => {
  const storedMessages = localStorage.getItem(STORAGE_KEY)
  if (storedMessages) {
    try {
      const parsedMessages = JSON.parse(storedMessages)
      // 过滤掉超过1天的消息
      const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000
      const recentMessages = parsedMessages.filter(msg => msg.storedAt > oneDayAgo)
      // 移除storedAt字段，只保留需要显示的字段
      messages.value = recentMessages.map(msg => {
        const { storedAt, ...message } = msg
        return message
      })
      // 如果有过滤掉的消息，更新本地存储
      if (recentMessages.length < parsedMessages.length) {
        saveMessagesToStorage()
      }
    } catch (error) {
      console.error('解析本地存储消息失败:', error)
      // 解析失败时清空本地存储
      localStorage.removeItem(STORAGE_KEY)
    }
  }
}

// 清空历史记录
const clearHistory = () => {
  ElMessageBox.confirm(
    '确定要清空所有历史记录吗？',
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    messages.value = []
    localStorage.removeItem(STORAGE_KEY)
    ElMessage.success('历史记录已清空')
  }).catch(() => {
    // 取消操作
  })
}

// 获取默认提示词ID
const getDefaultPromptId = () => {
  return localStorage.getItem(DEFAULT_PROMPT_KEY)
}

// 设置默认提示词ID
const setDefaultPromptId = (promptId) => {
  localStorage.setItem(DEFAULT_PROMPT_KEY, promptId)
}

// 是否当前选择的是默认提示词
const isCurrentDefaultPrompt = computed(() => {
  return String(selectedPrompt.value) === String(userStore.userInfo.default_prompt_id)
})

// 设为默认提示词
const handleSetDefaultPrompt = async () => {
  if (!selectedPrompt.value) return
  try {
    await setDefaultPrompt(selectedPrompt.value)
    // 确保类型一致
    userStore.userInfo.default_prompt_id = selectedPrompt.value
    console.log('Updated default_prompt_id:', userStore.userInfo.default_prompt_id)
    ElMessage.success('已设为默认提示词')
  } catch (error) {
    console.error('设置默认提示词失败:', error)
    ElMessage.error('设置失败: ' + (error.message || '未知错误'))
  }
}

// 获取提示词列表
const loadPrompts = async () => {
  try {
    // 先获取最新的用户信息，确保default_prompt_id是最新的
    await userStore.getUserInfo()
    console.log('Updated userInfo:', userStore.userInfo)
    console.log('Updated default_prompt_id:', userStore.userInfo.default_prompt_id)
    
    const res = await getEnabledPrompts()
    console.log('getEnabledPrompts response:', res)
    
    // 对提示词进行排序，从旧到新（按id或create_time）
    prompts.value = res.data.sort((a, b) => {
      // 优先按创建时间排序，如果没有则按ID排序
      if (a.create_time && b.create_time) {
        return new Date(a.create_time) - new Date(b.create_time)
      } else {
        return a.id - b.id
      }
    })
    
    console.log('prompts:', prompts.value)
    
    if (prompts.value.length > 0) {
      // 优先选择默认提示词
      const defaultPromptId = userStore.userInfo.default_prompt_id
      console.log('Trying to find default prompt with id:', defaultPromptId)
      // 进行类型转换，确保比较时类型一致
      const defaultPrompt = prompts.value.find(prompt => String(prompt.id) === String(defaultPromptId))
      if (defaultPrompt) {
        selectedPrompt.value = defaultPrompt.id
        console.log('Selected default prompt:', defaultPrompt)
      } else {
        // 否则选择第一个提示词（现在是最旧的）
        selectedPrompt.value = prompts.value[0].id
        console.log('Selected first prompt:', prompts.value[0])
      }
    }
  } catch (error) {
    console.error('获取提示词列表失败:', error)
    ElMessage.error('获取提示词列表失败')
  }
}

// 获取酒店列表
const loadHotels = async () => {
  try {
    // 先获取最新的用户信息，确保default_hotel_id是最新的
    await userStore.getUserInfo()
    
    const res = await getReviewHotels()
    hotels.value = res.data
    if (hotels.value.length > 0) {
      // 优先选择默认酒店
      const defaultHotelId = userStore.userInfo.default_hotel_id
      const defaultHotel = hotels.value.find(hotel => hotel.id === defaultHotelId)
      if (defaultHotel) {
        selectedHotelId.value = defaultHotel.id
      } else {
        // 否则选择第一个酒店
        selectedHotelId.value = hotels.value[0].id
      }
    }
  } catch (error) {
    ElMessage.error('获取酒店列表失败')
  }
}

// 发送消息
const handleSend = async () => {
  if (!inputContent.value.trim()) {
    ElMessage.warning('请输入网评内容')
    return
  }
  
  if (!selectedHotelId.value) {
    ElMessage.warning('请选择酒店')
    return
  }
  
  if (!selectedPrompt.value) {
    ElMessage.warning('请选择提示词')
    return
  }
  
  // 获取选中的提示词对象
  const selectedPromptObj = prompts.value.find(prompt => prompt.id === selectedPrompt.value)
  if (!selectedPromptObj) {
    ElMessage.error('提示词不存在')
    return
  }
  
  // 添加用户消息
  const userMessage = {
    role: 'user',
    content: inputContent.value,
    timestamp: new Date().toLocaleString()
  }
  messages.value.push(userMessage)
  
  // 保存到本地存储
  saveMessagesToStorage()
  
  // 清空输入框
  const content = inputContent.value
  inputContent.value = ''
  
  // 滚动到底部
  await nextTick()
  scrollToBottom()
  
  // 添加AI加载消息
  const loadingMessageId = messages.value.length
  const loadingMessage = {
    role: 'ai',
    content: '',
    loading: true,
    timestamp: new Date().toLocaleString()
  }
  messages.value.push(loadingMessage)
  
  // 滚动到底部
  await nextTick()
  scrollToBottom()
  
  // 生成AI回复
  loading.value = true
  try {
    const res = await generateReply({
      promptId: selectedPrompt.value,
      reviewContent: content,
      hotelName: selectedHotel.value.hotel_name
    })
    
    // 替换加载消息为实际AI回复
    messages.value[loadingMessageId] = {
      role: 'ai',
      content: res.data.reply,
      prompt: selectedPromptObj.name,
      timestamp: new Date().toLocaleString()
    }
    
    // 保存到本地存储
    saveMessagesToStorage()
    
    // 滚动到底部
    await nextTick()
    scrollToBottom()
  } catch (error) {
    // 替换加载消息为错误信息
    messages.value[loadingMessageId] = {
      role: 'ai',
      content: '生成回复失败，请稍后重试',
      timestamp: new Date().toLocaleString()
    }
    ElMessage.error('生成回复失败')
  } finally {
    loading.value = false
  }
}

// 滚动到底部
const scrollToBottom = () => {
  if (messageList.value) {
    messageList.value.scrollTop = messageList.value.scrollHeight
  }
}

// 复制消息内容
const copyMessage = async (content) => {
  try {
    await navigator.clipboard.writeText(content)
    ElMessage.success('复制成功')
  } catch (error) {
    console.error('复制失败:', error)
    ElMessage.error('复制失败')
  }
}

// 页面挂载时加载数据
onMounted(async () => {
  // 加载历史消息
  loadMessagesFromStorage()
  
  await Promise.all([
    loadPrompts(),
    loadHotels()
  ])
  
  // 页面加载完成后滚动到底部
  await nextTick()
  scrollToBottom()
})
</script>

<style scoped>
.ai-reply-container {
  padding: 16px 0 0 0;
  height: calc(100vh - 50px - 32px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.ai-reply-container :deep(.el-card) {
  height: 100%;
  display: flex;
  flex-direction: column;
  border-radius: 0;
  overflow: hidden;
  margin: 0 16px 16px 16px;
  box-shadow: none;
}

/* 移动端样式 */
@media (max-width: 768px) {
  .ai-reply-container :deep(.el-card) {
    margin: 0 0 0 0;
  }
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0;
}

:deep(.el-card__body) {
  padding: 0;
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.chat-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 0;
}

.message-list {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  background-color: #f9f9f9;
}

/* 优化滚动条样式 */
.message-list::-webkit-scrollbar {
  width: 6px;
}

.message-list::-webkit-scrollbar-track {
  background: transparent;
}

.message-list::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 3px;
  transition: background 0.3s ease;
}

.message-list::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.3);
}

/* Firefox 滚动条 */
.message-list {
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 0, 0, 0.2) transparent;
}

.empty-message {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  color: #909399;
}

.message-item {
  display: flex;
  margin-bottom: 20px;
  animation: fadeIn 0.3s ease-in-out;
}

.user-message {
  flex-direction: row-reverse;
}

.message-avatar {
  margin: 0 10px;
}

.message-content {
  max-width: 70%;
  padding: 12px 16px;
  border-radius: 18px;
  position: relative;
}

.user-message .message-content {
  background-color: #409eff;
  color: white;
  border-bottom-right-radius: 4px;
}

.ai-message .message-content {
  background-color: white;
  border: 1px solid #e4e7ed;
  border-bottom-left-radius: 4px;
}

.message-text {
  line-height: 1.5;
  word-break: break-word;
}

.message-text.copyable {
  cursor: pointer;
  transition: all 0.2s ease;
}

.message-text.copyable:hover {
  background-color: rgba(0, 0, 0, 0.05);
  border-radius: 4px;
  padding: 4px 8px;
  margin: -4px -8px;
}

.message-prompt {
  margin-top: 8px;
  font-size: 12px;
  opacity: 0.7;
  display: flex;
  align-items: center;
}

.prompt-label {
  margin-right: 4px;
}

.prompt-name {
  font-weight: 500;
  color: inherit;
}

.input-container {
  padding: 20px;
  border-top: 1px solid #e4e7ed;
  background-color: white;
  flex-shrink: 0;
}

.hotel-selector {
  margin-bottom: 10px;
}

.message-input {
  margin-bottom: 10px;
  resize: none;
}

.input-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.prompt-selector {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 响应式样式 */
@media (max-width: 768px) {
  .message-list {
    padding: 12px;
  }

  .message-item {
    margin-bottom: 12px;
  }

  .message-avatar {
    margin: 0 6px;
  }

  .message-avatar :deep(.el-avatar) {
    width: 32px !important;
    height: 32px !important;
  }

  .message-content {
    max-width: 85%;
    padding: 8px 12px;
    border-radius: 14px;
  }

  .user-message .message-content {
    border-bottom-right-radius: 4px;
  }

  .ai-message .message-content {
    border-bottom-left-radius: 4px;
  }

  .message-text {
    font-size: 14px;
    line-height: 1.4;
  }

  .message-prompt {
    margin-top: 4px;
    font-size: 11px;
  }

  .input-container {
    padding: 12px;
  }

  .hotel-selector {
    margin-bottom: 8px;
  }

  .message-input {
    margin-bottom: 8px;
  }

  .message-input :deep(.el-textarea__inner) {
    font-size: 14px;
  }

  .input-actions {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  
  .prompt-selector {
    width: 100%;
    display: flex;
    align-items: center;
  }
  
  .prompt-selector .el-select {
    flex: 1;
    margin-right: 0 !important;
  }
  
  .prompt-selector > .el-button {
    flex-shrink: 0;
  }
  
  .input-actions > .el-button {
    width: 100%;
  }
  
  .hotel-selector .el-select {
    width: 100% !important;
  }
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 滚动条样式 */
.message-list::-webkit-scrollbar {
  width: 6px;
}

.message-list::-webkit-scrollbar-track {
  background: #f1f1f1;
}

.message-list::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.message-list::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

/* 加载动画样式 */
.message-loading {
  display: flex;
  align-items: center;
  padding: 12px 0;
}

.loading-text {
  margin-right: 8px;
  color: #666;
}

.three-dots {
  --size: 16px;
  display: inline-block;
  font-size: var(--size);
  height: var(--size);
  line-height: var(--size);
  overflow: hidden;
  vertical-align: bottom;
}

.three-dots::after {
  display: inline-block;
  white-space: pre;
  content: '\A.\A..\A...';
  animation: loop 2s steps(4) infinite;
}

@keyframes loop {
  to {
    transform: translateY(calc(0px - var(--size) * 4));
  }
}
</style>