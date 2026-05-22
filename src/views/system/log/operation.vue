<template>
  <div class="app-container">
    <el-card shadow="never" class="search-form">
      <el-form :model="queryParams" inline>
        <el-form-item label="用户名">
          <el-input v-model="queryParams.username" placeholder="请输入用户名" clearable @keyup.enter="handleSearch" style="width: 150px" />
        </el-form-item>
        <el-form-item label="模块">
          <el-select v-model="queryParams.module" placeholder="全部模块" clearable filterable style="width: 140px">
            <el-option v-for="m in moduleOptions" :key="m" :label="m" :value="m" />
          </el-select>
        </el-form-item>
        <el-form-item label="操作">
          <el-select v-model="queryParams.action" placeholder="全部操作" clearable filterable style="width: 160px">
            <el-option v-for="a in actionOptions" :key="a" :label="a" :value="a" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="queryParams.status" placeholder="全部状态" clearable style="width: 100px">
            <el-option label="成功" :value="1" />
            <el-option label="失败" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item label="IP地址">
          <el-input v-model="queryParams.ip" placeholder="请输入IP地址" clearable @keyup.enter="handleSearch" style="width: 140px" />
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="dateRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
            @change="handleDateChange"
            style="width: 350px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" icon="Search">搜索</el-button>
          <el-button @click="resetQuery" icon="Refresh">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never">
      <div class="table-header">
        <div class="table-title">
          <span>操作日志</span>
          <el-tag type="info" size="small" style="margin-left: 8px">共 {{ total }} 条记录</el-tag>
        </div>
        <div class="table-actions">
          <el-button size="small" @click="getList" icon="Refresh">刷新</el-button>
          <el-button size="small" type="danger" icon="Delete" @click="handleDelete" v-permission="'system:log:delete'" :disabled="selectedIds.length === 0">清理</el-button>
        </div>
      </div>
      
      <el-table :data="tableData" v-loading="loading" border stripe @selection-change="(rows) => selectedIds = rows.map(r => r.id)">
        <el-table-column type="selection" width="50" />
        <el-table-column prop="username" label="操作人" width="120" show-overflow-tooltip />
        <el-table-column label="模块" width="100">
          <template #default="{ row }">
            <el-tag :type="getModuleTagType(row.module)" size="small">{{ getModuleName(row.module) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140">
          <template #default="{ row }">
            <el-tag :type="getActionTagType(row.action)" size="small">{{ getActionName(row.action) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="method" label="请求方式" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="getMethodTagType(row.method)" size="small">{{ row.method }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="url" label="请求地址" min-width="200" show-overflow-tooltip />
        <el-table-column prop="ip" label="IP地址" width="140" />
        <el-table-column label="状态" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'" size="small">
              {{ row.status === 1 ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="create_time" label="操作时间" width="180">
          <template #default="{ row }">{{ formatTime(row.create_time) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="100" align="center" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="showDetail(row)" size="small">查看详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <Pagination v-model:page="queryParams.page" v-model:pageSize="queryParams.pageSize" :total="total" @change="getList" />
    </el-card>

    <!-- 详情对话框 -->
    <el-dialog align-center title="操作详情" v-model="detailVisible" width="700px">
      <el-descriptions :column="2" border>
        <el-descriptions-item label="操作人">
          <el-tag type="info" size="small">{{ detail.username }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="模块">
          <el-tag :type="getModuleTagType(detail.module)" size="small">{{ getModuleName(detail.module) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="操作">
          <el-tag :type="getActionTagType(detail.action)" size="small">{{ getActionName(detail.action) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="请求方式">
          <el-tag :type="getMethodTagType(detail.method)" size="small">{{ detail.method }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="请求地址" :span="2">
          <div style="max-width: 100%; overflow-x: auto; background: #f5f5f5; padding: 4px 8px; border-radius: 4px; word-break: break-all;">
            {{ detail.url }}
          </div>
        </el-descriptions-item>
        <el-descriptions-item label="IP地址">{{ detail.ip }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="detail.status === 1 ? 'success' : 'danger'" size="small">
            {{ detail.status === 1 ? '成功' : '失败' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="操作时间" :span="2">{{ formatTime(detail.create_time) }}</el-descriptions-item>
        <el-descriptions-item label="请求耗时" v-if="detail.duration">
          <el-tag :type="detail.duration > 1000 ? 'danger' : detail.duration > 300 ? 'warning' : 'success'" size="small">
            {{ detail.duration }} ms
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="请求参数" :span="2">
          <div style="max-height: 300px; overflow-y: auto; background: #f8f9fa; padding: 12px; border-radius: 4px;">
            <pre style="white-space: pre-wrap; margin: 0; font-size: 12px; line-height: 1.4;">{{ formatParams(detail.params) }}</pre>
          </div>
        </el-descriptions-item>
        <el-descriptions-item label="错误信息" :span="2" v-if="detail.error_msg">
          <el-alert :title="detail.error_msg" type="error" :closable="false" />
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import Pagination from '@/components/Pagination.vue'
import { getOperationLogs, deleteOperationLogs } from '@/api/log'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const detailVisible = ref(false)
const detail = ref({})
const dateRange = ref([])
const selectedIds = ref([])

const queryParams = reactive({ 
  page: 1, 
  pageSize: 10, 
  username: '', 
  module: '', 
  action: '', 
  status: '', 
  ip: '',
  startTime: '',
  endTime: ''
})



const formatTime = (t) => t ? new Date(t).toLocaleString('zh-CN') : ''

// 动态收集模块和操作选项，供筛选下拉使用
const moduleSet = ref(new Set())
const actionSet = ref(new Set())
const moduleOptions = computed(() => [...moduleSet.value].sort())
const actionOptions = computed(() => [...actionSet.value].sort())

const formatParams = (params) => {
  if (!params) return '无参数'
  try {
    const parsed = JSON.parse(params)
    return JSON.stringify(parsed, null, 2)
  } catch {
    return params
  }
}

const getModuleName = (module) => module
const getActionName = (action) => action

const getModuleTagType = (module) => {
  const typeMap = {
    user: 'primary',
    role: 'success', 
    permission: 'warning',
    hotel: 'info',
    review: 'primary',
    ai: 'success',
    message: 'info',
    announcement: 'warning',
    setting: 'danger',
    company: 'info',
    finance: 'success',
    storage: 'warning',
    auth: 'primary',
    log: 'info'
  }
  return typeMap[module] || ''
}

const getActionTagType = (action) => {
  if (action.includes('create') || action.includes('add')) return 'success'
  if (action.includes('update') || action.includes('edit')) return 'warning'
  if (action.includes('delete') || action.includes('remove')) return 'danger'
  if (action.includes('view') || action.includes('get')) return 'info'
  return 'primary'
}

const getMethodTagType = (method) => {
  const typeMap = {
    GET: 'info',
    POST: 'success',
    PUT: 'warning',
    DELETE: 'danger',
    PATCH: 'primary'
  }
  return typeMap[method] || 'info'
}

const handleDateChange = (dates) => {
  if (dates && dates.length === 2) {
    queryParams.startTime = dates[0]
    queryParams.endTime = dates[1]
  } else {
    queryParams.startTime = ''
    queryParams.endTime = ''
  }
}

const getList = async () => {
  loading.value = true
  try {
    const res = await getOperationLogs(queryParams)
    tableData.value = res.data.list
    total.value = res.data.total
    // 从返回数据中收集模块和操作选项
    if (res.data.list && res.data.list.length) {
      for (const item of res.data.list) {
        if (item.module) moduleSet.value.add(item.module)
        if (item.action) actionSet.value.add(item.action)
      }
    }
  } catch (error) {
    ElMessage.error('获取操作日志失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => { 
  queryParams.page = 1
  getList() 
}

const resetQuery = () => { 
  Object.assign(queryParams, {
    username: '', 
    module: '', 
    action: '', 
    status: '', 
    ip: '',
    startTime: '',
    endTime: '',
    page: 1
  })
  dateRange.value = []
  getList() 
}



const showDetail = (row) => {
  detail.value = row
  detailVisible.value = true
}

const handleDelete = async () => {
  if (selectedIds.value.length === 0) return
  try {
    await ElMessageBox.confirm(`确定清理选中的 ${selectedIds.value.length} 条操作日志吗？此操作不可恢复。`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    const res = await deleteOperationLogs(selectedIds.value)
    ElMessage.success(res.message || `成功删除 ${selectedIds.value.length} 条日志`)
    selectedIds.value = []
    getList()
  } catch (e) {
    if (e !== 'cancel') {
      console.error('清理日志失败:', e)
    }
  }
}

onMounted(() => getList())
</script>
<style scoped>
.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.table-title {
  display: flex;
  align-items: center;
  font-size: 16px;
  font-weight: 500;
}

.table-actions {
  display: flex;
  gap: 8px;
}

/* 响应式样式 */
@media (max-width: 768px) {
  .search-form :deep(.el-form--inline .el-form-item) {
    display: block;
    width: 100%;
    margin-right: 0;
    margin-bottom: 12px;
  }
  
  .search-form :deep(.el-form-item__content) {
    width: 100%;
  }
  
  .search-form :deep(.el-input),
  .search-form :deep(.el-select),
  .search-form :deep(.el-date-editor) {
    width: 100% !important;
  }
  
  .table-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .table-actions {
    width: 100%;
    justify-content: flex-end;
  }
  
  :deep(.el-table) {
    font-size: 12px;
  }
  
  :deep(.el-table .cell) {
    padding: 0 4px;
  }
  
  :deep(.el-dialog) {
    width: 95% !important;
    margin: 10px auto !important;
  }
}
</style>