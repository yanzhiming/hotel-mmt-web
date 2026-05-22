<template>
  <div class="appeal-analysis-page">
    <div class="appeal-analysis-container">
      <el-card shadow="never">
        <template #header>
          <div class="card-header">
            <span class="card-title"><el-icon>
                <Document />
              </el-icon> 点评申诉 </span>
            <span class="card-subtitle">基于申诉标准，分析点评申诉可行性，请在规则范围内结合实际情况判断</span>
          </div>
        </template>

        <el-form :model="form" class="analysis-form">
          <el-form-item label="点评内容">
            <el-input v-model="form.reviewContent" type="textarea" :rows="5" placeholder="请粘贴客人点评内容..."
              :disabled="analyzing" />
          </el-form-item>

          <el-form-item label="点评背景">
            <el-input v-model="form.reviewContext" type="textarea" :rows="4" placeholder="可选，填写点评相关背景信息..."
              :disabled="analyzing" />
          </el-form-item>

          <el-form-item>
            <div class="btn-group">
              <el-button type="primary" :loading="analyzing" @click="handleAnalyze" :disabled="analyzing">
                <el-icon>
                  <MagicStick />
                </el-icon> 分析申诉可行性
              </el-button>
              <el-button @click="handleClear" :disabled="analyzing" class="clear-btn">清空</el-button>
              <el-button @click="handleShowHistory" :disabled="analyzing" class="history-btn">
                <el-icon>
                  <Clock />
                </el-icon> 历史分析记录
              </el-button>
            </div>
          </el-form-item>
        </el-form>
      </el-card>

      <!-- 分析结果 -->
      <template v-if="result">
        <!-- 综合建议 -->
        <el-card shadow="never" class="result-card" v-if="result.analysis.overallAssessment">
          <template #header>
            <div class="card-header">
              <span class="card-title"><el-icon>
                  <DataBoard />
                </el-icon> 综合评估</span>
              <span class="card-subtitle">评估结果不理想可以再次重新分析</span>
            </div>
          </template>
          <div class="overall-assessment">
            <el-row :gutter="20">
              <el-col :span="12">
                <div class="stat-item">
                  <div class="stat-value"
                    :class="result.analysis.overallAssessment.appealableFragments > 0 ? 'text-success' : 'text-danger'">
                    {{ result.analysis.overallAssessment.appealableFragments }}
                  </div>
                  <div class="stat-label">可申诉片段</div>
                </div>
              </el-col>
              <el-col :span="12">
                <div class="stat-item">
                  <div class="stat-value">{{ result.analysis.overallAssessment.totalFragments }}</div>
                  <div class="stat-label">总差评片段</div>
                </div>
              </el-col>
            </el-row>

            <el-divider />

            <div class="suggestion-box">
              <div class="suggestion-label">综合建议</div>
              <div class="suggestion-text">{{ result.analysis.overallAssessment.suggestion }}</div>
            </div>

            <div class="caution-box" v-if="result.analysis.overallAssessment.caution">
              <el-icon>
                <WarningFilled />
              </el-icon>
              {{ result.analysis.overallAssessment.caution }}
            </div>
          </div>
        </el-card>

        <!-- 逐条分析 -->
        <el-card shadow="never" class="result-card"
          v-if="result.analysis.fragments && result.analysis.fragments.length > 0">
          <template #header>
            <span class="card-title"><el-icon>
                <Search />
              </el-icon> 逐条分析 ({{ result.analysis.fragments.length }} 条)</span>
          </template>

          <div class="fragment-list">
            <div v-for="(frag, idx) in result.analysis.fragments" :key="idx" class="fragment-item"
              :class="frag.canAppeal ? 'fragment-appealable' : 'fragment-not-appealable'">
              <div class="fragment-header">
                <el-tag :type="frag.canAppeal ? 'success' : 'danger'" size="small">
                  {{ frag.canAppeal ? '可申诉' : '不可申诉' }}
                </el-tag>
                <el-tag :type="frag.confidence === '高' ? 'success' : frag.confidence === '中' ? 'warning' : 'info'"
                  size="small" effect="plain">
                  置信度: {{ frag.confidence }}
                </el-tag>
                <el-tag type="primary" size="small" effect="plain" v-if="frag.category && frag.category !== '无匹配分类'">
                  {{ frag.category }}
                </el-tag>
                <span class="fragment-polarity">{{ frag.polarity }}</span>
              </div>

              <div class="fragment-text">"{{ frag.text }}"</div>
              <div class="fragment-reason">
                <strong>分析：</strong>{{ frag.reason }}
              </div>
              <div class="fragment-evidence" v-if="frag.evidenceRequired">
                <strong>凭证要求：</strong>{{ frag.evidenceRequired }}
              </div>
              <div class="fragment-risk" v-if="frag.riskNote">
                <el-icon>
                  <WarningFilled />
                </el-icon>
                {{ frag.riskNote }}
              </div>
            </div>
          </div>
        </el-card>

        <!-- 无片段 -->
        <el-card shadow="never" class="result-card" v-else-if="result.analysis.overallAssessment">
          <el-empty description="未识别到明确的差评片段" :image-size="80" />
        </el-card>
      </template>
    </div>

    <!-- 分析中遮罩 -->
    <div v-if="analyzing" class="analyzing-overlay">
      <div class="analyzing-modal">
        <div class="analyzing-spinner"></div>
        <p class="analyzing-text">正在分析中，请勿切换页面，以免分析失败</p>
      </div>
    </div>

    <!-- 历史记录对话框 -->
    <el-dialog v-model="historyDialogVisible" title="历史分析记录" width="700px" top="5vh">
      <template v-if="historyList.length === 0">
        <el-empty description="暂无历史记录" :image-size="60" />
      </template>
      <template v-else>
        <div class="history-list">
          <div v-for="(record, idx) in historyList" :key="record.id" class="history-item"
            :class="{ 'history-item-active': currentHistoryId === record.id }">
            <div class="history-item-main" @click="handleViewHistory(record)">
              <div class="history-item-title">{{ record.title || record.reviewContent.slice(0, 60) +
                (record.reviewContent.length > 60 ? '...' : '') }}</div>
              <div class="history-item-meta">
                <span class="history-item-time">{{ record.timestamp }}</span>
                <span class="history-item-count">{{ record.result?.analysis?.fragments?.length || 0 }} 个片段</span>
              </div>
            </div>
            <el-button type="danger" size="small" text @click="handleDeleteHistory(record.id)"
              class="history-item-delete">
              删除
            </el-button>
          </div>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Document, Search, DataBoard, MagicStick, WarningFilled, Clock } from '@element-plus/icons-vue'
import { analyzeAppeal } from '@/api/appeal'
import { addRecord, getAllRecords, removeRecord, migrateFromLocalStorage } from '@/utils/idb'

const HISTORY_KEY = 'appeal_analysis_history' // 仅用于迁移
const MAX_HISTORY = 50

const form = ref({
  reviewContent: '',
  reviewContext: ''
})

const analyzing = ref(false)
const result = ref(null)
const historyList = ref([])
const historyDialogVisible = ref(false)
const currentHistoryId = ref(null)

// 加载历史记录（从 IndexedDB）
async function loadHistory() {
  try {
    historyList.value = await getAllRecords()
  } catch {
    historyList.value = []
  }
}

// 添加一条记录到 IndexedDB
async function addHistory(record) {
  const entry = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    createdAt: Date.now(),
    timestamp: new Date().toLocaleString('zh-CN', { hour12: false }),
    reviewContent: form.value.reviewContent,
    reviewContext: form.value.reviewContext,
    title: form.value.reviewContent.slice(0, 80),
    result: record
  }
  try {
    await addRecord(entry)
    // 添加到内存列表头部
    historyList.value.unshift(entry)
    // 限制数量
    if (historyList.value.length > MAX_HISTORY) {
      historyList.value = historyList.value.slice(0, MAX_HISTORY)
    }
  } catch (e) {
    console.error('保存历史记录失败:', e)
  }
}

const handleAnalyze = async () => {
  if (!form.value.reviewContent.trim()) {
    ElMessage.warning('请输入点评内容')
    return
  }

  analyzing.value = true
  result.value = null
  currentHistoryId.value = null

  try {
    const res = await analyzeAppeal({
      reviewContent: form.value.reviewContent,
      reviewContext: form.value.reviewContext
    })
    result.value = res.data
    // 自动保存到历史记录
    addHistory(res.data)
  } catch (error) {
    ElMessage.error('分析失败: ' + (error.message || '请重试'))
  } finally {
    analyzing.value = false
  }
}

const handleClear = () => {
  form.value.reviewContent = ''
  form.value.reviewContext = ''
  result.value = null
  currentHistoryId.value = null
}

const handleShowHistory = () => {
  loadHistory()
  historyDialogVisible.value = true
}

const handleViewHistory = (record) => {
  form.value.reviewContent = record.reviewContent
  form.value.reviewContext = record.reviewContext || ''
  result.value = record.result || null
  currentHistoryId.value = record.id
  historyDialogVisible.value = false
}

const handleDeleteHistory = async (id) => {
  try {
    await ElMessageBox.confirm('确定删除该条分析记录？', '确认删除', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
    await removeRecord(id)
    historyList.value = historyList.value.filter(r => r.id !== id)
    if (currentHistoryId.value === id) {
      currentHistoryId.value = null
    }
  } catch {
    // 用户取消删除
  }
}

onMounted(async () => {
  try {
    const migrated = await migrateFromLocalStorage(HISTORY_KEY)
    if (migrated > 0) {
      console.log(`已从 localStorage 迁移 ${migrated} 条记录到 IndexedDB`)
    }
  } catch {
    // 迁移失败不影响后续加载
  }
  loadHistory()
})
</script>

<style scoped>
.appeal-analysis-page {
  position: relative;
  min-height: 400px;
}

.appeal-analysis-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
}

.card-subtitle {
  font-size: 13px;
  color: #909399;
}

.analysis-form {
  margin-top: 8px;
}

.analysis-form :deep(.el-form-item) {
  display: block;
}

.analysis-form :deep(.el-form-item__label) {
  display: block;
  float: none;
  text-align: left;
  padding-bottom: 6px;
  line-height: 1.4;
}

.analysis-form :deep(.el-form-item__content) {
  display: block;
  margin-left: 0 !important;
}

.btn-group {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.btn-group .el-button {
  flex: 0 0 auto;
}

.clear-btn {
  border-color: #dcdfe6;
  color: #606266;
}

.history-btn {
  border-color: #dcdfe6;
  color: #606266;
}

.result-card {
  margin-top: 16px;
}

.overall-assessment {
  padding: 8px 0;
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #303133;
}

.stat-value.text-success {
  color: #10b981;
}

.stat-value.text-danger {
  color: #ef4444;
}

.stat-value.text-warning {
  color: #f59e0b;
}

.stat-value.text-muted {
  color: #909399;
}

.stat-label {
  font-size: 13px;
  color: #909399;
  margin-top: 4px;
}

.suggestion-box {
  background: #f0f9ff;
  border: 1px solid #bae6fd;
  border-radius: 8px;
  padding: 16px;
  margin-top: 8px;
}

.suggestion-label {
  font-size: 13px;
  font-weight: 600;
  color: #0369a1;
  margin-bottom: 8px;
}

.suggestion-text {
  font-size: 14px;
  line-height: 1.8;
  color: #0c4a6e;
}

.caution-box {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 8px;
  padding: 12px 16px;
  margin-top: 12px;
  font-size: 13px;
  color: #92400e;
}

.fragment-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.fragment-item {
  border-radius: 8px;
  padding: 16px;
}

.fragment-appealable {
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
}

.fragment-not-appealable {
  background: #fef2f2;
  border: 1px solid #fecaca;
}

.fragment-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.fragment-polarity {
  font-size: 12px;
  color: #909399;
  margin-left: auto;
}

.fragment-text {
  font-size: 15px;
  color: #374151;
  line-height: 1.7;
  padding: 10px 14px;
  background: rgba(255, 255, 255, 0.7);
  border-radius: 6px;
  margin-bottom: 10px;
  font-style: italic;
}

.fragment-reason {
  font-size: 13px;
  color: #4b5563;
  line-height: 1.6;
  margin-bottom: 6px;
}

.fragment-evidence {
  font-size: 13px;
  color: #6b7280;
  line-height: 1.6;
  margin-bottom: 6px;
}

.fragment-risk {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  font-size: 12px;
  color: #dc2626;
  background: #fef2f2;
  padding: 8px 10px;
  border-radius: 6px;
}

/* 分析中遮罩 */
.analyzing-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.analyzing-modal {
  background: #fff;
  border-radius: 16px;
  padding: 40px 48px;
  text-align: center;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
  animation: modalIn 0.3s ease;
}

.analyzing-spinner {
  width: 48px;
  height: 48px;
  margin: 0 auto 20px;
  border: 4px solid #e5e7eb;
  border-top-color: #409eff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.analyzing-text {
  font-size: 15px;
  color: #303133;
  margin: 0;
  line-height: 1.6;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes modalIn {
  from {
    opacity: 0;
    transform: scale(0.9);
  }

  to {
    opacity: 1;
    transform: scale(1);
  }
}

/* 历史记录列表 */
.history-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 60vh;
  overflow-y: auto;
}

.history-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  transition: all 0.2s;
  cursor: pointer;
}

.history-item:hover {
  background: #f5f7fa;
  border-color: #c0c4cc;
}

.history-item-active {
  background: #ecf5ff;
  border-color: #409eff;
}

.history-item-main {
  flex: 1;
  min-width: 0;
}

.history-item-title {
  font-size: 14px;
  color: #303133;
  line-height: 1.6;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.history-item-meta {
  display: flex;
  gap: 16px;
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
}

.history-item-delete {
  flex-shrink: 0;
  margin-left: 12px;
}

@media (max-width: 768px) {
  .appeal-analysis-container {
    padding: 8px;
  }

  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }

  .card-subtitle {
    font-size: 12px;
  }

  .stat-value {
    font-size: 22px;
  }

  .stat-label {
    font-size: 12px;
  }

  .fragment-header {
    flex-wrap: wrap;
  }

  .fragment-polarity {
    margin-left: 0;
  }

  .fragment-text {
    font-size: 14px;
  }

  .analysis-form :deep(.el-form-item__label) {
    font-size: 13px;
    padding-bottom: 4px;
  }

  .btn-group {
    flex-direction: column;
  }

  .btn-group .el-button {
    width: 100%;
    margin-left: 0;
  }
}
</style>
