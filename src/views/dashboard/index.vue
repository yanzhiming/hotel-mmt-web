<template>
  <div class="dashboard-container app-container">
    <div class="top-cards">
      <el-card shadow="never" class="welcome-card">
        <h2>欢迎回来，{{ userStore.userInfo.nickname || userStore.userInfo.username || 'Admin' }}</h2>
        <p style="color: #909399; margin-top: 8px;">MMT - 酒店经理管理工具</p>
      </el-card>

      <!-- 公告卡片 -->
      <el-card shadow="never" class="announcement-card">
        <template #header>
          <div class="announcement-header">
            <span>系统公告</span>
            <el-button
              v-if="hasEditPermission"
              type="primary"
              size="small"
              @click="toggleEdit"
            >
              {{ isEditing ? '取消' : '编辑' }}
            </el-button>
          </div>
        </template>
        <div v-if="!isEditing" class="announcement-content">
          {{ announcement.content || '暂无公告' }}
        </div>
        <div v-else class="announcement-edit">
          <el-input
            v-model="editContent"
            type="textarea"
            :rows="4"
            placeholder="请输入公告内容"
          />
          <div class="edit-actions">
            <el-button @click="toggleEdit">取消</el-button>
            <el-button type="primary" @click="saveAnnouncement">保存</el-button>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 财务统计卡片 -->
    <div class="finance-stats">
      <el-card shadow="never" class="finance-card">
        <div class="finance-card-body">
          <div class="finance-title">待报销金额</div>
          <div class="finance-value pending">¥{{ financeStats.pendingAmount }}</div>
          <div class="finance-desc">未提交报销的因公支出总额</div>
        </div>
      </el-card>
      <el-card shadow="never" class="finance-card">
        <div class="finance-card-body">
          <div class="finance-title">报销中金额</div>
          <div class="finance-value reimbursing">¥{{ financeStats.reimbursingAmount }}</div>
          <div class="finance-desc">已提交报销，尚未回款</div>
        </div>
      </el-card>
    </div>

    <!-- 酒店实时评分卡片 -->
    <el-card v-if="hotels.length > 0" shadow="never" class="score-card-wrap">
      <template #header>
        <div class="score-header">
          <span>酒店实时评分</span>
          <div class="score-controls">
            <el-select
              v-model="selectedHotelId"
              filterable
              placeholder="选择酒店"
              style="width: 260px; margin-right: 8px"
            >
              <el-option
                v-for="h in hotels"
                :key="h.id"
                :label="`${h.hotel_name} (${h.hotel_code})`"
                :value="h.id"
              />
            </el-select>
            <el-button
              :icon="RefreshIcon"
              :loading="scoreLoading"
              @click="refreshScore"
              title="刷新评分"
            />
          </div>
        </div>
      </template>
      <div v-loading="scoreLoading" class="score-body">
        <div class="score-display" :class="scoreColorClass">
          <span class="score-num">{{ scoreData.score !== null ? scoreData.score.toFixed(4) : '--' }}</span>
          <span class="score-max">/ 5</span>
        </div>
        <div class="score-meta">
          <span>点评总数：{{ scoreData.total_reviews ?? 0 }}</span>
        </div>
      </div>
    </el-card>

    <!-- 留言板 -->
    <MessageBoard />

  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { Refresh as RefreshIcon } from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import { getReviewHotels, getReviewData } from '@/api/review'
import { getAnnouncement, updateAnnouncement } from '@/api/announcement'
import { getWeightRow, calculateWeightedSums, calculateScore } from '@/utils/scoreEngine'
import MessageBoard from '@/components/MessageBoard.vue'
import { getIncomeExpenseStats } from '@/api/finance'

const userStore = useUserStore()

// 酒店列表
const hotels = ref([])
const selectedHotelId = ref(null)

// 选中酒店信息（含 opening_date）
const selectedHotel = computed(() => hotels.value.find(h => h.id === selectedHotelId.value) || null)

// 原始点评数据
const reviewRows = ref([])
const scoreLoading = ref(false)

// 本地日期格式化
const formatLocalDate = (date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

// 开业天数
const daysSinceOpening = computed(() => {
  if (!selectedHotel.value?.opening_date) return null
  const opening = new Date(selectedHotel.value.opening_date)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  opening.setHours(0, 0, 0, 0)
  return Math.floor((today - opening) / (1000 * 60 * 60 * 24))
})

// 180天内点评总数（用于判断计算模式）
const totalReviews180 = computed(() => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const d180 = new Date(today)
  d180.setDate(d180.getDate() - 179)
  let sum = 0
  for (const r of reviewRows.value) {
    const rd = new Date(r.review_date || r.date)
    if (rd >= d180 && rd <= today) {
      sum += (Number(r.excellent) + Number(r.good) + Number(r.fair) + Number(r.poor))
    }
  }
  return sum
})

// 前端计算评分（与评分管理页面逻辑一致）
const scoreData = computed(() => {
  const days = daysSinceOpening.value ?? 180
  const { weights } = getWeightRow(days, totalReviews180.value)
  const today = new Date()
  const { a, b, c, d, totalRaw } = calculateWeightedSums(reviewRows.value, weights, today)
  const score = calculateScore(a, b, c, d)
  return { score, total_reviews: totalRaw }
})

const scoreColorClass = computed(() => {
  const s = scoreData.value.score
  if (s === null) return ''
  if (s >= 4.8) return 'score-green'
  if (s >= 4.5) return 'score-orange'
  return 'score-red'
})

// 公告
const announcement = ref({ content: '' })
const isEditing = ref(false)
const editContent = ref('')

const hasEditPermission = computed(() => {
  return userStore.permissions.includes('operation:announcement:edit')
})

const loadAnnouncement = async () => {
  try {
    const res = await getAnnouncement()
    announcement.value = res.data
  } catch (e) {
    console.error('加载公告失败:', e)
  }
}

const toggleEdit = () => {
  isEditing.value = !isEditing.value
  if (isEditing.value) {
    editContent.value = announcement.value.content
  }
}

const saveAnnouncement = async () => {
  try {
    const res = await updateAnnouncement({ content: editContent.value })
    announcement.value = res.data
    isEditing.value = false
  } catch (e) {
    console.error('保存公告失败:', e)
  }
}

const financeStats = ref({ pendingAmount: 0, reimbursingAmount: 0 })

const loadFinanceStats = async () => {
  try {
    const res = await getIncomeExpenseStats()
    financeStats.value.pendingAmount = res.data.pending_amount || 0
    financeStats.value.reimbursingAmount = res.data.reimbursing_amount || 0
  } catch (e) {
    console.error('加载财务统计失败:', e)
  }
}

// 加载指定酒店的点评原始数据，前端计算评分
const loadScore = async (hotelId) => {
  const id = hotelId || selectedHotelId.value
  if (!id) return
  scoreLoading.value = true
  try {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const start = new Date(today)
    start.setDate(start.getDate() - 359)

    const res = await getReviewData(id, {
      startDate: formatLocalDate(start),
      endDate: formatLocalDate(today)
    })
    reviewRows.value = res.data || []
  } catch (e) {
    reviewRows.value = []
  } finally {
    scoreLoading.value = false
  }
}

// 手动刷新
const refreshScore = () => {
  loadScore(selectedHotelId.value)
}

watch(selectedHotelId, (newId) => {
  if (newId) loadScore(newId)
})

onMounted(async () => {
  await loadAnnouncement()
  loadFinanceStats()

  try {
    const res = await getReviewHotels()
    hotels.value = res.data || []
    if (hotels.value.length > 0) {
      const defaultId = userStore.userInfo.default_hotel_id
      const numDefaultId = defaultId ? Number(defaultId) : null
      if (numDefaultId && hotels.value.some(h => h.id === numDefaultId)) {
        selectedHotelId.value = numDefaultId
      } else {
        selectedHotelId.value = hotels.value[0].id
      }
    }
  } catch (e) { /* ignore */ }
})
</script>

<style scoped>
/* 顶部卡片容器 */
.top-cards {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
}

.welcome-card {
  flex: 1;
  margin-top: 0;
}

.announcement-card {
  flex: 1;
  min-width: 300px;
}

/* 公告卡片 */
.announcement-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.announcement-content {
  line-height: 1.6;
  color: #606266;
  white-space: pre-wrap;
}

.announcement-edit {
  margin-top: 8px;
}

.edit-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}

.finance-stats {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
}

.finance-card {
  flex: 1;
}

.finance-card-body {
  text-align: center;
  padding: 12px 0;
}

.finance-title {
  font-size: 14px;
  color: #909399;
  margin-bottom: 8px;
}

.finance-value {
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 4px;
}

.finance-value.pending {
  color: #909399;
}

.finance-value.reimbursing {
  color: #409EFF;
}

.finance-desc {
  font-size: 12px;
  color: #c0c4cc;
}

/* 酒店评分卡片 */
.score-card-wrap {
  margin-bottom: 16px;
}

.score-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.score-controls {
  display: flex;
  align-items: center;
}

.score-body {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 32px;
  padding: 16px 0;
}

.score-display {
  text-align: center;
}

.score-num {
  font-size: 42px;
  font-weight: 700;
  font-family: 'Courier New', Courier, monospace;
}

.score-max {
  font-size: 16px;
  color: #909399;
  margin-left: 4px;
}

.score-meta {
  font-size: 14px;
  color: #606266;
}

.score-green, .score-green .score-num { color: #67c23a; }
.score-orange, .score-orange .score-num { color: #e6a23c; }
.score-red, .score-red .score-num { color: #f56c6c; }

@media (max-width: 768px) {
  .top-cards {
    flex-direction: column;
  }

  .finance-stats {
    flex-direction: column;
  }
  
  .announcement-card {
    min-width: unset;
  }
  
  .score-header {
    flex-wrap: wrap;
    gap: 8px;
  }
  
  .score-controls {
    width: 100%;
    justify-content: space-between;
  }
  
  .score-controls .el-select {
    width: calc(100% - 40px) !important;
  }
  
  .score-num {
    font-size: 32px;
  }
  
  .score-body {
    flex-direction: column;
    gap: 12px;
  }
}
</style>
