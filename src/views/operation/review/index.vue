<template>
  <div class="review-container">
    <!-- 顶部酒店选择区域 -->
    <el-card shadow="never" class="header-card">
      <div class="header-row">
        <div class="hotel-selector">
          <span class="label">选择酒店：</span>
          <el-select
            v-model="selectedHotelId"
            filterable
            placeholder="请选择酒店"
            style="width: 300px"
            @change="onHotelChange"
          >
            <el-option
              v-for="h in hotels"
              :key="h.id"
              :label="`${h.hotel_name} (${h.hotel_code})`"
              :value="h.id"
            />
          </el-select>
          <el-button
            v-if="selectedHotelId"
            :icon="isCurrentDefault ? 'StarFilled' : 'Star'"
            :type="isCurrentDefault ? 'warning' : ''"
            circle
            size="small"
            :title="isCurrentDefault ? '当前默认酒店' : '设为默认酒店'"
            @click="handleSetDefault"
          />
        </div>
        <div v-if="selectedHotel" class="hotel-info">
          <el-tag type="info">{{ selectedHotel.hotel_code }}</el-tag>
          <span class="opening-label">
            开业时间：{{ selectedHotel.opening_date ? selectedHotel.opening_date.slice(0, 10) : '未设置' }}
          </span>
          <span v-if="daysSinceOpening !== null" class="opening-label">
            (距今 {{ daysSinceOpening }} 天)
          </span>
        </div>
        <el-button class="rule-btn" @click="ruleDialogVisible = true">
          <el-icon><InfoFilled /></el-icon>
          评分规则
        </el-button>
      </div>
    </el-card>

    <div class="main-content">
      <div v-if="selectedHotelId">
        <!-- 左右分栏 -->
        <div class="split-view">
          <!-- 左侧：分数仪表盘 -->
          <div class="left-panel">
            <!-- 模块 A2: 全渠道分数 -->
            <el-card shadow="never" class="channel-score-card">
              <template #header><span>全渠道实时推算</span></template>
              <div class="channel-score-content">
                <div class="channel-inputs">
                  <div class="channel-input-item">
                    <span class="channel-label">携程分数：</span>
                    <el-input-number
                      v-model="ctripScore"
                      :min="0"
                      :max="5"
                      :step="0.01"
                      :precision="2"
                      :controls="false"
                      size="small"
                      style="width: 100px"
                      @change="handleChannelScoreChange('ctrip')"
                    />
                  </div>
                  <div class="channel-input-item">
                    <span class="channel-label">美团分数：</span>
                    <el-input-number
                      v-model="meituanScore"
                      :min="0"
                      :max="5"
                      :step="0.01"
                      :precision="2"
                      :controls="false"
                      size="small"
                      style="width: 100px"
                      @change="handleChannelScoreChange('meituan')"
                    />
                  </div>
                </div>
                <div class="channel-formula">
                  <span class="formula-text">
                    计算公式：官网×0.8 + 携程×0.15 + 美团×0.05
                  </span>
                </div>
                <div class="channel-result" :class="channelScoreColorClass">
                  <span class="channel-score-value">{{ channelScore !== null ? channelScore.toFixed(4) : '--' }}</span>
                  <span class="channel-score-label">/ 5</span>
                </div>
                <div v-if="channelScore !== null" class="star-level">{{ getStarLevel(channelScore) }}</div>
              </div>
            </el-card>

            <!-- 模块 A: 分数卡片组 -->
            <div class="score-card-group">
              <!-- 今日官网分数 (日期往前推一天) -->
              <el-card shadow="never" class="score-card">
                <template #header><span>今日官网分数（测试版）</span></template>
                <div class="score-date-range">{{ todayScoreDateRange }}</div>
                <div class="live-score" :class="todayScoreColorClass">
                  <span class="score-value">{{ todayScore !== null ? todayScore.toFixed(4) : '--' }}</span>
                  <span class="score-label">/ 5</span>
                </div>
                <div v-if="todayScore !== null" class="star-level">{{ getStarLevel(todayScore) }}</div>
                <div v-if="todayScore === null" class="no-data">暂无评分数据</div>
                <div class="score-hint">（日期和权重均往前推一天）</div>
              </el-card>

              <!-- 实时得分 -->
              <el-card shadow="never" class="score-card">
                <template #header><span>官网实时推算</span></template>
                <div class="score-date-range">{{ currentScoreDateRange }}</div>
                <div class="live-score" :class="scoreColorClass">
                  <span class="score-value">{{ currentScore !== null ? currentScore.toFixed(4) : '--' }}</span>
                  <span class="score-label">/ 5</span>
                </div>
                <div v-if="currentScore !== null" class="star-level">{{ getStarLevel(currentScore) }}</div>
                <div v-if="currentScore === null" class="no-data">暂无评分数据</div>
                <div class="score-compare" v-if="scoreDiffInfo.trend">
                  <span class="compare-label">与今日官网分数相比：</span>
                  <span :class="['compare-value', scoreDiffInfo.class]">{{ scoreDiffInfo.trend }}{{ scoreDiffInfo.text }}</span>
                </div>
              </el-card>
            </div>

            <!-- 模块 B: 目标推算 -->
            <el-card shadow="never" class="goal-card">
              <template #header><span>官网目标推算工具</span></template>
              <div class="goal-form">
                <el-form inline>
                  <el-form-item label="目标分数">
                    <el-input-number
                      v-model="targetScore"
                      :min="0"
                      :max="5"
                      :step="0.001"
                      :precision="4"
                      style="width: 160px"
                      @change="handleTargetScoreChange"
                    />
                  </el-form-item>
                  <el-form-item label="目标日期">
                    <el-date-picker
                      v-model="targetDate"
                      type="date"
                      value-format="YYYY-MM-DD"
                      placeholder="留空表示当天"
                      clearable
                      :disabled-date="disablePastDate"
                      style="width: 160px"
                      @change="handleTargetDateChange"
                    />
                  </el-form-item>
                </el-form>
                <div v-if="targetDate" class="sim-hint">
                  模拟说明：将优评均匀分配到每天，每天的权重为该日在目标日期视角下的加权比例
                </div>
                <div v-if="goalResult !== null" class="goal-result">
                  <el-alert
                    :title="goalMessage.title"
                    :type="goalMessage.type"
                    :closable="false"
                    show-icon
                  />
                </div>
                <div v-if="goalDailyPlan.length > 0" class="goal-table">
                  <el-table
                    :data="goalDailyPlan"
                    border
                    size="small"
                    max-height="300"
                    show-summary
                    :summary-method="goalPlanSummary"
                    table-layout="auto"
                    style="width: 100%"
                  >
                    <el-table-column prop="date" label="日期" min-width="100" />
                    <el-table-column prop="count" label="每日优评数" min-width="100" align="center" />
                    <el-table-column label="权重" min-width="80" align="center">
                      <template #default="{ row }">{{ row.weight }}%</template>
                    </el-table-column>
                  </el-table>
                </div>
              </div>
            </el-card>

            <!-- 模块 C: 统计概览 -->
            <el-card shadow="never" class="stats-card">
              <template #header><span>统计概览</span></template>
              <div class="stats-grid">
                <div class="stat-item">
                  <div class="stat-value">{{ stats.totalRaw }}</div>
                  <div class="stat-label">总样本数</div>
                </div>
                <div class="stat-item">
                  <div class="stat-value">{{ stats.positiveRate }}%</div>
                  <div class="stat-label">加权优评率</div>
                </div>
                <div class="stat-item">
                  <div class="stat-value">{{ stats.currentWeight }}%</div>
                  <div class="stat-label">0-10天权重</div>
                </div>
                <div class="stat-item">
                  <div class="stat-value">{{ useExtended ? '360天' : '180天' }}</div>
                  <div class="stat-label">计算模式</div>
                </div>
              </div>
            </el-card>
          </div>

          <!-- 右侧：数据编辑表格 -->
          <div class="right-panel">
            <el-card shadow="never">
              <template #header>
                <div class="card-header">
                  <span>评分录入</span>
                  <div class="header-actions">
                    <el-tag v-if="saving" type="warning" size="small">保存中...</el-tag>
                    <el-tag v-else-if="lastSaved" type="success" size="small">已保存</el-tag>
                    <el-button size="small" icon="Download" @click="handleExport">导出</el-button>
                    <el-button size="small" icon="Upload" @click="triggerImport" v-permission="'operation:review:edit'">导入</el-button>
                    <input ref="fileInputRef" type="file" accept=".csv" style="display:none" @change="handleImportFile" />
                  </div>
                </div>
              </template>

              <div class="table-container">
                <el-table
                  :data="pagedData"
                  border
                  size="small"
                  :row-class-name="rowClassName"
                  :cell-style="cellStyle"
                  table-layout="auto"
                  style="width: 100%"
                >
                <el-table-column prop="date" label="日期" min-width="85">
                  <template #default="{ row }">
                    <span :class="{ 'today-row': row.isToday }">{{ row.date }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="优" min-width="60" align="center">
                  <template #header>
                    <span class="cell-excellent">优</span>
                  </template>
                  <template #default="{ row }">
                    <el-input-number
                      v-model="row.excellent"
                      :min="0"
                      :max="9999"
                      :controls="false"
                      size="small"
                      :class="['cell-input', { 'cell-excellent': row.excellent >= 1 }]"
                      @change="onCellChange(row)"
                      v-permission="'operation:review:edit'"
                    />
                    <span v-if="!hasEditPermission" :class="{ 'cell-excellent': row.excellent >= 1 }">{{ row.excellent }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="良" min-width="60" align="center">
                  <template #header>
                    <span class="cell-good">良</span>
                  </template>
                  <template #default="{ row }">
                    <el-input-number
                      v-model="row.good"
                      :min="0"
                      :max="9999"
                      :controls="false"
                      size="small"
                      :class="['cell-input', { 'cell-good': row.good >= 1 }]"
                      @change="onCellChange(row)"
                      v-permission="'operation:review:edit'"
                    />
                    <span v-if="!hasEditPermission" :class="{ 'cell-good': row.good >= 1 }">{{ row.good }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="中" min-width="60" align="center">
                  <template #header>
                    <span class="cell-fair">中</span>
                  </template>
                  <template #default="{ row }">
                    <el-input-number
                      v-model="row.fair"
                      :min="0"
                      :max="9999"
                      :controls="false"
                      size="small"
                      :class="['cell-input', { 'cell-fair': row.fair >= 1 }]"
                      @change="onCellChange(row)"
                      v-permission="'operation:review:edit'"
                    />
                    <span v-if="!hasEditPermission" :class="{ 'cell-fair': row.fair >= 1 }">{{ row.fair }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="差" min-width="60" align="center">
                  <template #header>
                    <span class="cell-poor">差</span>
                  </template>
                  <template #default="{ row }">
                    <el-input-number
                      v-model="row.poor"
                      :min="0"
                      :max="9999"
                      :controls="false"
                      size="small"
                      :class="['cell-input', { 'cell-poor': row.poor >= 1 }]"
                      @change="onCellChange(row)"
                      v-permission="'operation:review:edit'"
                    />
                    <span v-if="!hasEditPermission" :class="{ 'cell-poor': row.poor >= 1 }">{{ row.poor }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="小计" min-width="60" align="center">
                  <template #default="{ row }">
                    <span class="subtotal">{{ row.excellent + row.good + row.fair + row.poor }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="权重" min-width="60" align="center">
                  <template #default="{ row }">
                    <span class="weight-text">{{ getRowWeight(row) }}%</span>
                  </template>
                </el-table-column>
              </el-table>
              </div>

              <div class="pagination-wrap">
                <el-pagination
                  v-model:current-page="currentPage"
                  :page-size="pageSize"
                  :total="totalDays"
                  layout="total, prev, pager, next"
                  size="small"
                />
              </div>
            </el-card>
          </div>
        </div>
      </div>
    </div>

    <!-- 未选择酒店提示 -->
    <el-empty v-if="!selectedHotelId && hotels.length > 0" description="请选择一个酒店开始编辑评分数据" />
    <el-empty v-if="hotels.length === 0 && !hotelsLoading" description="暂无可访问的酒店，请先在酒店管理中创建或绑定酒店" />

    <!-- 评分规则弹窗 -->
    <el-dialog v-model="ruleDialogVisible" title="评分规则说明" width="680px" :style="{ maxHeight: '90vh' }" align-center>
      <div class="rule-content">
        <h4>一、评分公式</h4>
        <div class="rule-formula">
          得分 = 5 &times; (3a + b &minus; c &minus; 3d) &divide; [ 3 &times; (a + b + c + d) ]
        </div>
        <p>其中 a、b、c、d 分别为加权后的<span class="cell-excellent">优评</span>、<span class="cell-good">良评</span>、<span class="cell-fair">中评</span>、<span class="cell-poor">差评</span>数量，得分范围 0 ~ 5，保留4位小数。</p>

        <h4>二、时间衰减权重</h4>
        <p>评分数据按距今天数分为每 <b>10天</b> 一个周期，越近的评分权重越高：</p>
        <div class="rule-table-container">
          <el-table :data="ruleWeightExample" border size="small" class="rule-table" :fit="true">
            <el-table-column prop="period" label="周期" min-width="100" align="center" />
            <el-table-column prop="days" label="距今天数" min-width="120" align="center" />
            <el-table-column prop="weight" label="权重示例" min-width="150" />
          </el-table>
        </div>
        <p class="rule-note">实际权重由酒店开业天数决定，开业越久周期越多，权重分布越细。</p>

        <h4>三、计算模式</h4>
        <ul>
          <li><b>180天模式</b>：酒店开业 &le; 180天，或近180天点评总数 &ge; 50条时使用，最多18个权重周期。</li>
          <li><b>360天模式</b>：酒店开业 &gt; 180天，且近180天点评总数 &lt; 50条时自动切换，将统计范围扩展到360天，最多19个权重周期，以获取更充分的样本量。</li>
        </ul>

        <h4>四、加权计算过程</h4>
        <ol>
          <li>每条评分按其日期确定所属周期，获取该周期权重百分比。</li>
          <li>将每条评分的优/良/中/差数量分别乘以权重，累加得到 a、b、c、d。</li>
          <li>代入公式计算最终得分。</li>
        </ol>

        <h4>五、桃心星级对应标准</h4>
        <el-table :data="starLevelMapping" border size="small" class="rule-table" :fit="true">
          <el-table-column prop="star" label="桃心等级" min-width="80" align="center" />
          <el-table-column prop="range" label="官网评分区间" min-width="180" align="center" />
        </el-table>
        <p class="rule-note">平台会定期微调桃心对应分数区间，以保证各星级酒店数量占比均衡。</p>

        <h4>六、目标推算</h4>
        <p>目标推算工具根据当前加权数据，反向计算达到目标分数所需的额外优评数量。设定目标日期后，系统会模拟现有数据在目标日期的老化效果，并将所需优评均匀分配到每天。</p>
      </div>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { useUserStore } from '@/store/user'
import { getReviewHotels, getReviewData, upsertReviewData } from '@/api/review'
import { setDefaultHotel } from '@/api/user'
import { updateHotel } from '@/api/hotel'
import {
  getWeightRow,
  calculateWeightedSums,
  calculateCombinedScore,
  calculateNeededExcellent,
  getStarLevel
} from '@/utils/scoreEngine'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh, Top, InfoFilled } from '@element-plus/icons-vue'

const userStore = useUserStore()

const fileInputRef = ref(null)

// 评分规则弹窗
const ruleDialogVisible = ref(false)
const ruleWeightExample = [
  { period: '第1周期', days: '0 ~ 10天', weight: '最高（如 14.00%）' },
  { period: '第2周期', days: '11 ~ 20天', weight: '次高（如 9.90%）' },
  { period: '第3周期', days: '21 ~ 30天', weight: '递减（如 8.10%）' },
  { period: '...', days: '...', weight: '逐步降低' },
  { period: '最后周期', days: '171 ~ 180天', weight: '最低（如 3.30%）' },
]
const starLevelMapping = [
  { star: '5♥', range: '(4.6, 5.0]' },
  { star: '4.5♥', range: '(4.3, 4.6]' },
  { star: '4♥', range: '(4.0, 4.3]' },
  { star: '3.5♥', range: '(3.6, 4.0]' },
  { star: '3♥', range: '[0, 3.6]' },
]

// 权限判断
const isAdmin = computed(() => userStore.roles?.some(role => role.role_key === 'admin'))
const hasEditPermission = computed(() => userStore.permissions?.includes('operation:review:edit'))

// 酒店数据
const hotels = ref([])
const selectedHotelId = ref(null)
const hotelsLoading = ref(false)
const selectedHotel = computed(() => hotels.value.find(h => h.id === selectedHotelId.value) || null)

// 默认酒店
const isCurrentDefault = computed(() => selectedHotelId.value === userStore.userInfo.default_hotel_id)
const handleSetDefault = async () => {
  if (!selectedHotelId.value) return
  try {
    await setDefaultHotel(selectedHotelId.value)
    userStore.userInfo.default_hotel_id = selectedHotelId.value
    ElMessage.success('已设为默认酒店')
  } catch (e) {
    ElMessage.error('设置失败: ' + (e.message || '未知错误'))
  }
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

// 点评数据 (全部天数)
const allReviewData = ref([])
const currentPage = ref(1)
const pageSize = 60
const saving = ref(false)
const lastSaved = ref(false)
let saveTimer = null
const dirtyRows = new Set()

// 全渠道分数
const ctripScore = ref(null)
const meituanScore = ref(null)
const targetScore = ref(4.9000)
let channelScoreTimer = null
let targetScoreTimer = null

// 全渠道分数计算
const channelScore = computed(() => {
  const score = currentScore.value
  const ctrip = ctripScore.value
  const meituan = meituanScore.value
  if (score === null || score === undefined || ctrip === null || ctrip === undefined || meituan === null || meituan === undefined) {
    return null
  }
  return score * 0.8 + ctrip * 0.15 + meituan * 0.05
})

// 全渠道分数颜色
const channelScoreColorClass = computed(() => {
  const s = channelScore.value
  if (s === null) return ''
  if (s >= 4.8) return 'score-green'
  if (s >= 4.5) return 'score-orange'
  return 'score-red'
})

// 处理渠道分数变化
const handleChannelScoreChange = async (type) => {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(async () => {
    try {
      await updateHotel(selectedHotelId.value, {
        ctripScore: ctripScore.value,
        meituanScore: meituanScore.value
      })
      // 更新本地酒店数据中的渠道分数
      const hotelIndex = hotels.value.findIndex(h => h.id === selectedHotelId.value)
      if (hotelIndex !== -1) {
        hotels.value[hotelIndex].ctrip_score = ctripScore.value
        hotels.value[hotelIndex].meituan_score = meituanScore.value
      }
    } catch (e) {
      ElMessage.error('保存渠道分数失败')
    }
  }, 500)
}

// 处理目标分数变化
const handleTargetScoreChange = async () => {
  if (targetScoreTimer) clearTimeout(targetScoreTimer)
  targetScoreTimer = setTimeout(async () => {
    try {
      await updateHotel(selectedHotelId.value, {
        targetScore: targetScore.value
      })
      // 更新本地酒店数据中的目标分数
      const hotelIndex = hotels.value.findIndex(h => h.id === selectedHotelId.value)
      if (hotelIndex !== -1) {
        hotels.value[hotelIndex].target_score = targetScore.value
      }
    } catch (e) {
      ElMessage.error('保存目标分数失败')
    }
  }, 500)
  
  // 自动计算目标推算结果
  calcGoal()
}

// 处理目标日期变化
const handleTargetDateChange = () => {
  // 自动计算目标推算结果
  calcGoal()
}

// 加载酒店后初始化渠道分数和目标分数
const initChannelScores = () => {
  if (selectedHotel.value) {
    ctripScore.value = selectedHotel.value.ctrip_score ? parseFloat(selectedHotel.value.ctrip_score) : null
    meituanScore.value = selectedHotel.value.meituan_score ? parseFloat(selectedHotel.value.meituan_score) : null
    targetScore.value = selectedHotel.value.target_score ? parseFloat(selectedHotel.value.target_score) : 4.9000
  }
}

// 计算总天数 (根据模式)
const totalDays = computed(() => useExtended.value ? 360 : 180)

// 180天内点评总数
const totalReviews180 = computed(() => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const d180 = new Date(today)
  d180.setDate(d180.getDate() - 179)
  let sum = 0
  for (const r of allReviewData.value) {
    const rd = new Date(r.date)
    if (rd >= d180 && rd <= today) {
      sum += (r.excellent + r.good + r.fair + r.poor)
    }
  }
  return sum
})

// 是否使用扩展360天模式
const useExtended = computed(() => {
  const days = daysSinceOpening.value
  if (days === null) return false
  return days > 180 && totalReviews180.value < 50
})

// 权重行
const weightInfo = computed(() => {
  const days = daysSinceOpening.value
  if (days === null) return getWeightRow(180, totalReviews180.value)
  return getWeightRow(days, totalReviews180.value)
})

// 分页数据
const pagedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return allReviewData.value.slice(start, start + pageSize)
})

// 加权总和
const weightedSums = computed(() => {
  if (allReviewData.value.length === 0) return { a: 0, b: 0, c: 0, d: 0, totalRaw: 0 }
  const today = new Date()
  // 只取有效范围内的数据
  const maxDays = totalDays.value
  const data = allReviewData.value.slice(0, maxDays)
  return calculateWeightedSums(data, weightInfo.value.weights, today)
})

// 当前分数
const currentScore = computed(() => {
  if (allReviewData.value.length === 0) return null
  const today = new Date()
  const maxDays = totalDays.value
  const data = allReviewData.value.slice(0, maxDays)
  const result = calculateCombinedScore(data, weightInfo.value.weights, today)
  return result.score
})

// 分数颜色
const scoreColorClass = computed(() => {
  if (currentScore.value === null) return ''
  if (currentScore.value >= 4.8) return 'score-green'
  if (currentScore.value >= 4.5) return 'score-orange'
  return 'score-red'
})

// 今日分数（参考日期为昨天，即昨天计算出来的分数）
const todayWeightInfo = computed(() => {
  const days = daysSinceOpening.value
  if (days === null) return getWeightRow(180, totalReviews180.value)
  return getWeightRow(days, totalReviews180.value)
})

const todayWeightedSums = computed(() => {
  if (allReviewData.value.length === 0) return { a: 0, b: 0, c: 0, d: 0, totalRaw: 0 }
  const yesterday = new Date()
  yesterday.setHours(0, 0, 0, 0)
  yesterday.setDate(yesterday.getDate() - 1)
  const maxDays = totalDays.value
  // 从 index 1 开始（跳过今天），取 maxDays 天（昨天到 maxDays-1 天前）
  const data = allReviewData.value.slice(1, maxDays + 1)
  return calculateWeightedSums(data, todayWeightInfo.value.weights, yesterday)
})

const todayScore = computed(() => {
  if (allReviewData.value.length === 0) return null
  const yesterday = new Date()
  yesterday.setHours(0, 0, 0, 0)
  yesterday.setDate(yesterday.getDate() - 1)
  const maxDays = totalDays.value
  // 从 index 1 开始（跳过今天），取 maxDays 天（昨天到 maxDays-1 天前）
  const data = allReviewData.value.slice(1, maxDays + 1)
  const result = calculateCombinedScore(data, todayWeightInfo.value.weights, yesterday)
  return result.score
})

const todayScoreColorClass = computed(() => {
  if (todayScore.value === null) return ''
  if (todayScore.value >= 4.8) return 'score-green'
  if (todayScore.value >= 4.5) return 'score-orange'
  return 'score-red'
})

// 今日官网分数的日期范围
const todayScoreDateRange = computed(() => {
  const yesterday = new Date()
  yesterday.setHours(0, 0, 0, 0)
  yesterday.setDate(yesterday.getDate() - 1)
  
  const maxDays = totalDays.value
  const startDate = new Date(yesterday)
  startDate.setDate(startDate.getDate() - (maxDays - 1))
  
  const formatDate = (d) => {
    const year = d.getFullYear()
    const month = d.getMonth() + 1
    const day = d.getDate()
    return `${year}年${month}月${day}日`
  }
  
  return `${formatDate(startDate)} ~ ${formatDate(yesterday)}`
})

// 官网实时推算的日期范围
const currentScoreDateRange = computed(() => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const maxDays = totalDays.value
  const startDate = new Date(today)
  startDate.setDate(startDate.getDate() - (maxDays - 1))
  
  const formatDate = (d) => {
    const year = d.getFullYear()
    const month = d.getMonth() + 1
    const day = d.getDate()
    return `${year}年${month}月${day}日`
  }
  
  return `${formatDate(startDate)} ~ ${formatDate(today)}`
})

// 分数差距计算（今日官网分数 - 官网实时推算分数）
const scoreDiff = computed(() => {
  if (todayScore.value === null || currentScore.value === null) return null
  return todayScore.value - currentScore.value
})

// 分数差距状态（实时推算相对于今日官网分数的变化）
const scoreDiffInfo = computed(() => {
  const diff = scoreDiff.value
  if (diff === null) return { text: '--', class: '', trend: '' }
  
  const absDiff = Math.abs(diff)
  const formattedDiff = absDiff.toFixed(4)
  
  if (diff > 0) {
    return { text: `-${formattedDiff}`, class: 'score-down', trend: '下降' }
  } else if (diff < 0) {
    return { text: `+${formattedDiff}`, class: 'score-up', trend: '上涨' }
  } else {
    return { text: '0.0000', class: 'score-same', trend: '持平' }
  }
})

// 统计
const stats = computed(() => {
  const { a, b, c, d, totalRaw } = weightedSums.value
  const totalWeighted = a + b + c + d
  const positiveRate = totalWeighted > 0
    ? ((3 * a + b) / (3 * totalWeighted) * 100).toFixed(2)
    : '0.00'
  const currentWeight = weightInfo.value.weights[0] || 0
  return { totalRaw, positiveRate, currentWeight }
})

// 目标推算
const targetDate = ref(null)
const goalResult = ref(null)
const goalSimulated = ref(false)
const goalDailyPlan = ref([])
const goalPerDay = ref(0)

// 禁用过去日期
const disablePastDate = (date) => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return date < today
}

// 初始化目标推算
const initGoalDefaults = () => {
  if (currentScore.value !== null) {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() + 10)
    targetDate.value = formatLocalDate(d)
    calcGoal()
  }
}

const calcGoal = () => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  let refDate = today
  let simWeightInfo = weightInfo.value
  let daysOffset = 0

  // 判断是否需要模拟未来日期
  if (targetDate.value) {
    const td = new Date(targetDate.value)
    td.setHours(0, 0, 0, 0)
    daysOffset = Math.floor((td - today) / 86400000)
  }

  goalDailyPlan.value = []
  goalPerDay.value = 0

  if (daysOffset > 0) {
    // 模拟模式：以目标日期为参考点
    refDate = new Date(targetDate.value)
    refDate.setHours(0, 0, 0, 0)

    const futureDays = (daysSinceOpening.value ?? 180) + daysOffset

    // 计算目标日期视角下的180天点评数（仅含已有数据）
    const d180 = new Date(refDate)
    d180.setDate(d180.getDate() - 179)
    let futureTotal180 = 0
    for (const r of allReviewData.value) {
      const rd = new Date(r.date)
      if (rd >= d180 && rd <= today) {
        futureTotal180 += r.excellent + r.good + r.fair + r.poor
      }
    }

    simWeightInfo = getWeightRow(futureDays, futureTotal180)
    goalSimulated.value = true
  } else {
    goalSimulated.value = false
  }

  // 以参考日期重算加权和
  const simSums = calculateWeightedSums(allReviewData.value, simWeightInfo.weights, refDate)
  const { a, b, c, d } = simSums
  const totalWeighted = a + b + c + d

  // 边界：所有数据老化完毕，任意一条优评即得5分
  if (totalWeighted === 0) {
    goalResult.value = targetScore.value <= 5 ? 1 : -1
    return
  }

  if (daysOffset > 0) {
    // 按天均匀分配模式：计算每天在目标日期的权重，均匀分配优评
    const plan = []
    let sumW = 0

    for (let i = 0; i <= daysOffset; i++) {
      const dayDate = new Date(today)
      dayDate.setDate(dayDate.getDate() + i)
      const daysBeforeTarget = daysOffset - i
      const periodIdx = Math.floor(daysBeforeTarget / 10)
      const w = periodIdx < simWeightInfo.weights.length ? simWeightInfo.weights[periodIdx] : 0
      plan.push({
        date: formatLocalDate(dayDate),
        weight: w,
        count: 0
      })
      if (w > 0) sumW += w / 100
    }

    const S = targetScore.value
    const denom = sumW * (15 - 3 * S)
    if (denom <= 0) {
      goalResult.value = -1
      return
    }

    const numerator = 3 * S * totalWeighted - 5 * (3 * a + b - c - 3 * d)
    const perDay = numerator / denom

    if (perDay <= 0) {
      goalResult.value = 0
      return
    }

    const perDayCeil = Math.ceil(perDay)
    let totalCount = 0
    for (const item of plan) {
      if (item.weight > 0) {
        item.count = perDayCeil
        totalCount += perDayCeil
      }
    }

    goalPerDay.value = perDayCeil
    goalResult.value = totalCount
    goalDailyPlan.value = plan
  } else {
    // 无目标日期：按最高权重桶计算最少优评数
    const latestWeight = simWeightInfo.weights[0] || 100
    const needed = calculateNeededExcellent(a, b, c, d, targetScore.value, latestWeight)
    goalResult.value = needed === null ? -1 : needed
  }
}

// 推算结果消息
const goalMessage = computed(() => {
  if (goalResult.value === 0) {
    return goalSimulated.value
      ? { title: `按现有数据，到 ${targetDate.value} 分数仍达到或超过 ${targetScore.value.toFixed(4)} 分`, type: 'success' }
      : { title: '当前分数已达到或超过目标分数', type: 'success' }
  }
  if (goalResult.value === -1) {
    return goalSimulated.value
      ? { title: `到 ${targetDate.value}，目标分数 ${targetScore.value.toFixed(4)} 无法达到`, type: 'warning' }
      : { title: '目标分数无法达到 (目标值过高)', type: 'warning' }
  }
  return goalSimulated.value
    ? { title: `到 ${targetDate.value}，需每天新增约 ${goalPerDay.value} 条优评（共约 ${goalResult.value} 条）达到 ${targetScore.value.toFixed(4)} 分`, type: 'info' }
    : { title: `需要新增约 ${goalResult.value} 条优评才能达到 ${targetScore.value.toFixed(4)} 分`, type: 'info' }
})

// 每日推算表格合计行
const goalPlanSummary = ({ columns, data }) => {
  const sums = []
  columns.forEach((col, idx) => {
    if (idx === 0) {
      sums[idx] = '合计'
    } else if (idx === 1) {
      sums[idx] = data.reduce((sum, row) => sum + row.count, 0)
    } else {
      sums[idx] = ''
    }
  })
  return sums
}

// 获取每行权重显示
const getRowWeight = (row) => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const rd = new Date(row.date)
  rd.setHours(0, 0, 0, 0)
  const daysAgo = Math.floor((today - rd) / (1000 * 60 * 60 * 24))
  const periodIdx = Math.floor(daysAgo / 10)
  const weights = weightInfo.value.weights
  if (periodIdx >= weights.length) return '-'
  return weights[periodIdx]
}

// 计算背景颜色透明度
const getBgOpacity = (value, type) => {
  if (!value || value <= 0) return 0
  
  if (type === 'excellent') {
    // 优: 1-20+ 越来越深,最大0.35
    const opacity = Math.min(value / 20, 1) * 0.35
    return opacity.toFixed(2)
  } else {
    // 良、中、差: 1-5 越来越深,最大0.45 (更深)
    const opacity = Math.min(value / 5, 1) * 0.45
    return opacity.toFixed(2)
  }
}

// 获取单元格背景样式
const getCellBgStyle = (value, type) => {
  const opacity = getBgOpacity(value, type)
  if (opacity <= 0) return {}
  
  const colors = {
    excellent: `rgba(103, 194, 58, ${opacity})`,
    good: `rgba(64, 158, 255, ${opacity})`,
    fair: `rgba(230, 162, 60, ${opacity})`,
    poor: `rgba(245, 108, 108, ${opacity})`
  }
  
  return { backgroundColor: colors[type] }
}

// 表格单元格样式
const cellStyle = ({ row, column }) => {
  // 第2列: 优
  if (column.label === '优') {
    return getCellBgStyle(row.excellent, 'excellent')
  }
  // 第3列: 良
  if (column.label === '良') {
    return getCellBgStyle(row.good, 'good')
  }
  // 第4列: 中
  if (column.label === '中') {
    return getCellBgStyle(row.fair, 'fair')
  }
  // 第5列: 差
  if (column.label === '差') {
    return getCellBgStyle(row.poor, 'poor')
  }
  return {}
}

// 行样式：每10行加底部边框
const rowClassName = ({ rowIndex }) => {
  const globalIdx = (currentPage.value - 1) * pageSize + rowIndex
  if ((globalIdx + 1) % 10 === 0) return 'period-boundary'
  return ''
}

// 分数颜色 class
const getScoreClass = (score) => {
  if (!score) return ''
  if (score >= 4.8) return 'score-green'
  if (score >= 4.5) return 'score-orange'
  return 'score-red'
}

// 跳转到指定酒店
const switchToHotel = (hotelId) => {
  selectedHotelId.value = hotelId
}

// 本地日期格式化 YYYY-MM-DD（避免 toISOString 的 UTC 时区偏移）
function formatLocalDate(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// 生成日期数组
function generateDateArray(days) {
  const arr = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  for (let i = 0; i < days; i++) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const dateStr = formatLocalDate(d)
    arr.push({
      date: dateStr,
      excellent: 0,
      good: 0,
      fair: 0,
      poor: 0,
      isToday: i === 0,
    })
  }
  return arr
}

// 加载酒店列表
const loadHotels = async () => {
  hotelsLoading.value = true
  try {
    const res = await getReviewHotels()
    hotels.value = res.data
    if (res.data.length > 0 && !selectedHotelId.value) {
      const defaultId = userStore.userInfo.default_hotel_id
      if (defaultId && res.data.some(h => h.id === defaultId)) {
        selectedHotelId.value = defaultId
      } else {
        selectedHotelId.value = res.data[0].id
      }
    }
  } catch (e) { /* ignore */ }
  finally {
    hotelsLoading.value = false
    initChannelScores()
  }
}

// 加载点评数据
const loadReviewData = async () => {
  if (!selectedHotelId.value) return

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const start = new Date(today)
  start.setDate(start.getDate() - 359)

  const endDateStr = formatLocalDate(today)
  const startDateStr = formatLocalDate(start)

  // 先生成360天的空数据
  const dateArr = generateDateArray(360)

  try {
    const res = await getReviewData(selectedHotelId.value, {
      startDate: startDateStr,
      endDate: endDateStr
    })

    // 合并 API 数据
    const dataMap = {}
    for (const r of res.data) {
      const d = r.review_date.slice(0, 10)
      dataMap[d] = r
    }

    for (const row of dateArr) {
      const apiRow = dataMap[row.date]
      if (apiRow) {
        row.excellent = Number(apiRow.excellent) || 0
        row.good = Number(apiRow.good) || 0
        row.fair = Number(apiRow.fair) || 0
        row.poor = Number(apiRow.poor) || 0
      }
    }
  } catch (e) { /* 使用空数据 */ }

  allReviewData.value = dateArr
  currentPage.value = 1
  dirtyRows.clear()
  goalResult.value = null
  goalSimulated.value = false
  goalDailyPlan.value = []
  goalPerDay.value = 0

  // 自动设置目标推算默认值并计算
  initGoalDefaults()
}

// 单元格变更处理
const onCellChange = (row) => {
  dirtyRows.add(row.date)
  lastSaved.value = false
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(saveDirtyRows, 800)
}

// 保存修改的行
const saveDirtyRows = async () => {
  if (dirtyRows.size === 0 || !selectedHotelId.value) return

  const data = []
  for (const dateStr of dirtyRows) {
    const row = allReviewData.value.find(r => r.date === dateStr)
    if (row) {
      data.push({
        date: row.date,
        excellent: row.excellent,
        good: row.good,
        fair: row.fair,
        poor: row.poor,
      })
    }
  }

  saving.value = true
  try {
    await upsertReviewData(selectedHotelId.value, data)
    dirtyRows.clear()
    lastSaved.value = true
  } catch (e) {
    ElMessage.error('保存失败: ' + (e.message || '未知错误'))
  } finally {
    saving.value = false
  }
}

// 导出数据为 CSV
const handleExport = () => {
  if (allReviewData.value.length === 0) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  const header = '日期,优,良,中,差'
  const maxDays = totalDays.value
  const rows = allReviewData.value.slice(0, maxDays).map(r =>
    `${r.date},${r.excellent},${r.good},${r.fair},${r.poor}`
  )
  const content = [header, ...rows].join('\n')
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const hotelName = selectedHotel.value?.hotel_name || 'hotel'
  const today = formatLocalDate(new Date())
  a.download = `评分数据_${hotelName}_${today}.csv`
  a.click()
  URL.revokeObjectURL(url)
  ElMessage.success('导出成功')
}

// 触发文件选择
const triggerImport = () => {
  fileInputRef.value?.click()
}

// 处理导入文件
const handleImportFile = async (event) => {
  const file = event.target.files?.[0]
  if (!file) return
  // 重置 input 以允许再次选择同名文件
  event.target.value = ''

  try {
    const text = await file.text()
    const lines = text.trim().split(/\r?\n/)
    if (lines.length < 2) {
      ElMessage.error('文件内容为空或格式不正确')
      return
    }

    // 解析表头，支持 Tab 或逗号分隔
    const headerLine = lines[0].trim()
    const sep = headerLine.includes('\t') ? '\t' : ','
    const headers = headerLine.split(sep).map(h => h.trim())

    // 识别列索引
    const dateIdx = headers.findIndex(h => h === '日期')
    const excIdx = headers.findIndex(h => h === '优')
    const goodIdx = headers.findIndex(h => h === '良')
    const fairIdx = headers.findIndex(h => h === '中')
    const poorIdx = headers.findIndex(h => h === '差')

    if (dateIdx === -1 || excIdx === -1 || goodIdx === -1 || fairIdx === -1 || poorIdx === -1) {
      ElMessage.error('表头格式不正确，需包含: 日期、优、良、中、差')
      return
    }

    // 解析数据行
    const datePattern = /^\d{4}-\d{2}-\d{2}$/
    const importData = []
    const errors = []

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim()
      if (!line) continue
      const cols = line.split(sep).map(c => c.trim())

      const date = cols[dateIdx]
      if (!datePattern.test(date)) {
        errors.push(`第${i + 1}行: 日期格式不正确 "${date}"`)
        continue
      }

      const excellent = parseInt(cols[excIdx]) || 0
      const good = parseInt(cols[goodIdx]) || 0
      const fair = parseInt(cols[fairIdx]) || 0
      const poor = parseInt(cols[poorIdx]) || 0

      if (excellent < 0 || good < 0 || fair < 0 || poor < 0) {
        errors.push(`第${i + 1}行: 数值不能为负数`)
        continue
      }

      importData.push({ date, excellent, good, fair, poor })
    }

    if (importData.length === 0) {
      ElMessage.error('未解析到有效数据' + (errors.length ? `，${errors.length}行有误` : ''))
      return
    }

    // 确认导入
    let confirmMsg = `解析到 ${importData.length} 条有效数据`
    if (errors.length > 0) {
      confirmMsg += `，${errors.length} 条被跳过`
    }
    confirmMsg += '。导入将覆盖已有同日期数据，是否继续？'

    await ElMessageBox.confirm(confirmMsg, '确认导入', { type: 'warning' })

    // 合并到表格
    const dataMap = {}
    for (const item of importData) {
      dataMap[item.date] = item
    }

    for (const row of allReviewData.value) {
      const imported = dataMap[row.date]
      if (imported) {
        row.excellent = imported.excellent
        row.good = imported.good
        row.fair = imported.fair
        row.poor = imported.poor
        dirtyRows.add(row.date)
      }
    }

    // 保存到后端
    saving.value = true
    lastSaved.value = false
    try {
      await upsertReviewData(selectedHotelId.value, importData)
      dirtyRows.clear()
      lastSaved.value = true
      ElMessage.success(`成功导入 ${importData.length} 条数据`)
    } catch (e) {
      ElMessage.error('保存到服务器失败: ' + (e.message || '未知错误'))
    } finally {
      saving.value = false
    }
  } catch (e) {
    // 用户取消确认框不需要报错
    if (e === 'cancel' || e?.toString?.() === 'cancel') return
    ElMessage.error('读取文件失败: ' + (e.message || '未知错误'))
  }
}

// 酒店切换
const onHotelChange = () => {
  initChannelScores()
  loadReviewData()
}

onMounted(async () => {
  await loadHotels()
  if (selectedHotelId.value) {
    await loadReviewData()
  }
})

onUnmounted(() => {
  if (saveTimer) clearTimeout(saveTimer)
  if (targetScoreTimer) clearTimeout(targetScoreTimer)
})
</script>

<style scoped>
.review-container {
  padding: 16px;
}

.header-card {
  margin-bottom: 16px;
}

.header-row {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
}

.rule-btn {
  margin-left: auto;
}

.hotel-selector {
  display: flex;
  align-items: center;
  gap: 8px;
}

.hotel-selector .label {
  font-weight: 600;
  white-space: nowrap;
}

.hotel-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.opening-label {
  color: #606266;
  font-size: 13px;
}

.main-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.split-view {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.left-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 300px;
  max-width: 42%;
}

.right-panel {
  flex: 1;
  min-width: 0;
  overflow: hidden;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pagination-wrap {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
}

/* 实时得分 */
.score-card .live-score {
  text-align: center;
  padding: 20px 0;
}

.score-value {
  font-size: 48px;
  font-weight: 700;
  font-family: 'Courier New', Courier, monospace;
}

.score-label {
  font-size: 18px;
  color: #909399;
  margin-left: 4px;
}

.score-green, .score-green .score-value { color: #67c23a; }
.score-orange, .score-orange .score-value { color: #e6a23c; }
.score-red, .score-red .score-value { color: #f56c6c; }

.no-data {
  text-align: center;
  color: #c0c4cc;
  padding: 10px 0;
}

.score-hint {
  text-align: center;
  color: #909399;
  font-size: 12px;
  padding-top: 8px;
}

.star-level {
  text-align: center;
  font-size: 24px;
  color: #e6a23c;
  font-weight: 700;
  padding: 4px 0 8px;
}

.score-date-range {
  text-align: center;
  color: #606266;
  font-size: 13px;
  padding: 8px 0 4px;
}

.score-compare {
  text-align: center;
  padding-top: 8px;
  font-size: 13px;
  color: #606266;
}

.compare-label {
  margin-right: 4px;
}

.compare-value {
  font-weight: 600;
}

.score-up {
  color: #67c23a;
}

.score-down {
  color: #f56c6c;
}

.score-same {
  color: #909399;
}

/* 分数卡片组 - PC端并排显示 */
.score-card-group {
  display: flex;
  gap: 16px;
}

.score-card-group .score-card {
  flex: 1;
  min-width: 0;
}

/* 全渠道分数卡片 */
.channel-score-card .channel-score-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.channel-inputs {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.channel-input-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.channel-label {
  font-size: 14px;
  color: #606266;
  white-space: nowrap;
}

.channel-formula {
  background: #f5f7fa;
  padding: 8px 12px;
  border-radius: 4px;
}

.formula-text {
  font-size: 12px;
  color: #909399;
}

.channel-result {
  text-align: center;
  padding: 8px 0;
}

.channel-score-value {
  font-size: 48px;
  font-weight: 700;
  font-family: 'Courier New', Courier, monospace;
}

.channel-score-label {
  font-size: 14px;
  color: #909399;
  margin-left: 4px;
}

/* 统计 */
.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.stat-item {
  text-align: center;
  padding: 12px 0;
  background: #f5f7fa;
  border-radius: 6px;
}

.stat-value {
  font-size: 22px;
  font-weight: 700;
  color: #303133;
}

.stat-label {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

/* 目标推算 */
.goal-form {
  padding: 4px 0;
}

.goal-result {
  margin-top: 12px;
}

.goal-table {
  margin-top: 12px;
  overflow-x: auto;
  max-width: 100%;
}

.sim-hint {
  font-size: 12px;
  color: #909399;
  margin-bottom: 8px;
}

/* 表格样式 */
.subtotal {
  font-weight: 600;
  color: #409eff;
}

.weight-text {
  font-size: 12px;
  color: #909399;
}

.today-row {
  font-weight: 600;
  color: #409eff;
}

/* 每10行分组边框 */
:deep(.period-boundary td) {
  border-bottom: 2px solid #409eff !important;
}

/* 输入框自适应 */
.cell-input {
  width: 100%;
  min-width: 60px;
}

:deep(.cell-input .el-input__inner) {
  text-align: center;
  font-size: 12px;
  padding: 2px 4px;
}

/* 表格容器，添加水平滚动 */
.table-container {
  overflow-x: auto;
  max-width: 100%;
}

/* 点评类型着色 */
:deep(.cell-excellent .el-input__inner) { color: #67c23a; font-weight: 600; background-color: transparent !important; }
:deep(.cell-good .el-input__inner) { color: #409eff; font-weight: 600; background-color: transparent !important; }
:deep(.cell-fair .el-input__inner) { color: #e6a23c; font-weight: 600; background-color: transparent !important; }
:deep(.cell-poor .el-input__inner) { color: #f56c6c; font-weight: 600; background-color: transparent !important; }


span.cell-excellent { color: #67c23a; font-weight: 600; }
span.cell-good { color: #409eff; font-weight: 600; }
span.cell-fair { color: #e6a23c; font-weight: 600; }
span.cell-poor { color: #f56c6c; font-weight: 600; }

/* 响应式 */
@media (max-width: 1200px) {
  .split-view {
    flex-direction: column;
  }
  .left-panel {
    flex: 1;
    max-width: 100%;
  }
  .score-card-group {
    flex-direction: column;
  }
}

/* 评分规则弹窗 */
.rule-content h4 {
  margin: 16px 0 8px;
  color: #303133;
  font-size: 15px;
}
.rule-content h4:first-child {
  margin-top: 0;
}
.rule-content p {
  margin: 6px 0;
  color: #606266;
  font-size: 14px;
  line-height: 1.7;
}
.rule-content ul, .rule-content ol {
  margin: 6px 0;
  padding-left: 20px;
  color: #606266;
  font-size: 14px;
  line-height: 1.8;
}
.rule-formula {
  background: #f5f7fa;
  border-left: 3px solid #409eff;
  padding: 10px 16px;
  margin: 8px 0;
  font-family: 'Courier New', Courier, monospace;
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.rule-table-container {
  overflow-x: auto;
  max-width: 100%;
  margin: 8px 0;
}

.rule-table {
  width: 100%;
}
.rule-note {
  font-size: 12px;
  color: #909399;
}

/* 目标推算表格样式 */
.goal-table {
  margin-top: 12px;
}

.goal-table .el-table {
  width: 100%;
}

/* 评分规则弹窗内容可滚动 */
.rule-content {
  max-height: calc(90vh - 120px);
  overflow-y: auto;
  padding-right: 8px;
}

.rule-content::-webkit-scrollbar {
  width: 6px;
}

.rule-content::-webkit-scrollbar-track {
  background: transparent;
}

.rule-content::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 3px;
}

.rule-content::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.3);
}

@media (max-width: 768px) {
  .review-container {
    padding: 12px;
  }
  .header-row {
    gap: 12px;
  }
  .hotel-selector {
    width: 100%;
  }
  .hotel-selector .el-select {
    width: 0 !important;
    flex: 1;
  }
  .rule-btn {
    margin-left: 0;
    width: 100%;
  }
  .channel-inputs {
    flex-direction: column;
    gap: 8px;
  }
  .channel-score-value {
    font-size: 32px;
  }
  .score-value {
    font-size: 32px;
  }
  .goal-form .el-form {
    display: block;
  }
  .goal-form .el-form .el-form-item {
    display: block;
    width: 100%;
    margin-right: 0;
  }
  .goal-form .el-input-number,
  .goal-form .el-date-editor {
    width: 100% !important;
  }
  .stats-grid {
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  /* 表格容器在移动端的样式 */
  .table-container {
    overflow-x: auto;
    max-width: 100%;
    -webkit-overflow-scrolling: touch;
  }
  
  /* 目标推算表格在移动端优化 */
  .goal-table {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }
  
  /* 表格列在移动端的最小宽度 */
  :deep(.el-table th),
  :deep(.el-table td) {
    padding: 6px 2px;
    font-size: 12px;
  }
  
  :deep(.el-table .cell) {
    padding: 0 2px;
  }
  
  /* 表头字体 */
  :deep(.el-table th .cell) {
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
  }
  
  /* 日期列在移动端优化 */
  :deep(.el-table td .cell) {
    white-space: nowrap;
  }
  
  /* 输入框在移动端的样式 */
  .cell-input {
    width: 100%;
  }
  
  :deep(.cell-input) {
    width: 45px !important;
    min-width: 45px !important;
  }
  
  :deep(.cell-input .el-input__wrapper) {
    padding: 0 4px;
  }
  
  :deep(.cell-input .el-input__inner) {
    text-align: center;
    font-size: 13px;
    padding: 0;
    height: 28px;
    line-height: 28px;
  }
  
  /* 确保右侧面板在移动端正确显示 */
  .right-panel {
    width: 100%;
    overflow-x: auto;
  }
  
  /* 评分录入表格在移动端优化 */
  .table-container :deep(.el-table) {
    font-size: 12px;
  }
  
  /* 小计和权重文字 */
  .subtotal,
  .weight-text {
    font-size: 12px;
  }
  
  /* 今日行高亮 */
  .today-row {
    font-weight: 600;
    color: #409eff;
  }
  /* 排行榜弹窗响应式 */
  .el-dialog {
    width: 95% !important;
    margin: 10px auto !important;
  }
}
</style>
